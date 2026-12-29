import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { prefetchCustomerCheck, submitOrder } from '@/lib/orderFunction';
import { useShippingRates, useCheckoutOtpConfig } from '@/hooks/useSettings';
import type { ShippingZone } from '@/types/database';
import { trackAddToCart, trackInitiateCheckout, trackPurchaseClient } from '@/lib/tracking';
import { captureAttribution, getAttributionSessionId } from '@/lib/attribution';
import { getDeviceId, getDeviceFingerprint } from '@/lib/deviceId';
import type { LandingProduct } from '@/hooks/useLandingPage';
import { checkDuplicateOrders, type DuplicateOrder } from '@/hooks/useDuplicateOrderCheck';
import { createAdvancePayment } from '@/lib/fraudCheck';
import { resolveShippingCost } from '@/lib/shipping';
import { usePhoneRatingCheck } from '@/hooks/usePhoneRatingCheck';
import { normalizeBdPhone } from '@/lib/customerRating';
import { readEdgeFnErrorBody } from '@/lib/edgeFnError';
import { checkoutBusinessMessage } from '@/lib/checkoutErrorMessage';

/**
 * Landing-page checkout logic shared by every storefront order form
 * (InlineCheckoutSection and the two-column offer page): secure order
 * function, OTP for new customers, courier-rating / advance payment, order
 * limits, duplicate warning, abandoned-checkout capture and the
 * AddToCart / InitiateCheckout / Purchase events. Moved here verbatim from
 * InlineCheckoutSection so both pages place orders exactly the same way.
 */

export const checkoutPhoneRegex = /^(?:\+?880|0)?1[3-9]\d{8}$/;
const phoneRegex = checkoutPhoneRegex;

export const checkoutSchema = z.object({
  name: z.string().min(2, 'নাম লিখুন'),
  phone: z.string().regex(phoneRegex, 'সঠিক ফোন নম্বর দিন (01XXXXXXXXX)'),
  address: z.string().min(10, 'সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন (বাসা/রোড/এরিয়া/গ্রাম, থানা ও জেলা সহ)'),
  notes: z.string().optional(),
});

export type CheckoutFormData = z.infer<typeof checkoutSchema>;
type FormData = CheckoutFormData;
const schema = checkoutSchema;

export interface LandingCheckoutOptions {
  /** Sent with the order for attribution when the page is not /p/<product-slug>. */
  landingPageSlug?: string;
}

export function useLandingCheckout(product: LandingProduct, options: LandingCheckoutOptions = {}) {
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [duplicateOrders, setDuplicateOrders] = useState<DuplicateOrder[]>([]);
  const [limitModal, setLimitModal] = useState<{
    open: boolean;
    type: 'ORDER_COOLDOWN' | 'CUSTOMER_BLOCKED';
    message?: string;
    retrySeconds?: number;
  }>({ open: false, type: 'ORDER_COOLDOWN' });
  // Inline cooldown banner persists on the form even after the modal is
  // dismissed, so the user always sees how long until they can retry.
  const [cooldownExpiresAt, setCooldownExpiresAt] = useState<number | null>(null);
  const [cooldownMessage, setCooldownMessage] = useState<string | undefined>(undefined);
  // Track the exact normalized phone the user has OTP-verified for in this
  // session and the single-use token issued by customer-auth. Resets if the
  // user edits the phone to a different normalized value.
  const [otpVerifiedFor, setOtpVerifiedFor] = useState<string | null>(null);
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState<FormData | null>(null);
  const { data: shippingRates } = useShippingRates();
  const { data: otpEnabled = true } = useCheckoutOtpConfig();
  const navigate = useNavigate();
  const abandonedSentRef = useRef<string>('');
  const initiateCheckoutFiredRef = useRef(false);

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', phone: '', address: '', notes: '' },
  });

  const watched = form.watch();
  // District/Thana removed from form — default to outside_dhaka rate from
  // Shipping Settings unless the product has free shipping. Admin can adjust
  // the rate via Shipping Settings; full address is parsed by Pathao.
  const shippingZone: ShippingZone = 'outside_dhaka';

  const freeShipping = product.free_shipping;
  const shippingCost = resolveShippingCost(shippingRates, shippingZone, freeShipping);
  const subtotal = product.price * quantity;
  const total = subtotal + shippingCost;
  const heroImg = product.landing_hero_image || product.images?.[0]?.image_url;

  // Proactive courier/customer rating check (debounced, cached, normalized)
  const ratingState = usePhoneRatingCheck(watched.phone || '', total, shippingCost);
  const normalizedPhone = normalizeBdPhone(watched.phone || '');
  const otpRequired =
    otpEnabled && ratingState.status === 'new' && !!normalizedPhone;
  const otpSatisfied = !otpRequired || otpVerifiedFor === normalizedPhone;

  // Reset OTP verification + token if user edits the phone to a different number.
  useEffect(() => {
    if (otpVerifiedFor && otpVerifiedFor !== normalizedPhone) {
      setOtpVerifiedFor(null);
      setOtpToken(null);
    }
  }, [normalizedPhone, otpVerifiedFor]);

  // Duplicate order check
  useEffect(() => {
    if (!watched.phone || !phoneRegex.test(watched.phone)) {
      setDuplicateOrders([]);
      return;
    }
    const t = setTimeout(() => {
      checkDuplicateOrders(watched.phone, [product.id]).then(setDuplicateOrders).catch(() => {});
    }, 500);
    return () => clearTimeout(t);
  }, [watched.phone, product.id]);

  // Fire AddToCart on mount — inline checkout is the page's primary CTA.
  // The trackAddToCart helper de-duplicates per product per session.
  useEffect(() => {
    trackAddToCart({
      product_id: product.id,
      product_name: product.name_en || '',
      price: product.price,
      quantity,
      value: subtotal,
    });
  }, [product.id, product.name_en, product.price, quantity, subtotal]);

  // Fire InitiateCheckout (Meta + GA4 + TikTok) once when the phone field
  // first becomes valid. Subsequent edits do not refire (one-shot per mount).
  useEffect(() => {
    if (initiateCheckoutFiredRef.current) return;
    if (!watched.phone || !phoneRegex.test(watched.phone)) return;
    initiateCheckoutFiredRef.current = true;
    trackInitiateCheckout({
      product_id: product.id,
      product_name: product.name_en || '',
      price: product.price,
      quantity,
      value: subtotal,
    });
  }, [watched.phone, product.id, product.name_en, product.price, quantity, subtotal]);

  // Abandoned checkout tracking
  useEffect(() => {
    const name = watched.name?.trim() || '';
    const phone = watched.phone?.trim() || '';
    const address = watched.address?.trim() || '';
    if (name.length < 2 || !phoneRegex.test(phone) || address.length < 5) return;

    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.startsWith('880')) {/* ok */}
    else if (formattedPhone.startsWith('0')) formattedPhone = '880' + formattedPhone.substring(1);
    else formattedPhone = '880' + formattedPhone;

    const dataKey = `${formattedPhone}|${name}|${address}|${quantity}`;
    if (abandonedSentRef.current === dataKey) return;

    const t = setTimeout(() => {
      abandonedSentRef.current = dataKey;
      prefetchCustomerCheck(formattedPhone);
      supabase.functions.invoke('mc-abandoned-checkout', {
        body: {
          action: 'save',
          phone: formattedPhone,
          name,
          address,
          device_id: getDeviceId(),
          cart_data: [{ product_id: product.id, name: product.name_en, price: product.price, quantity }],
          shipping_zone: freeShipping ? 'inside_dhaka' : shippingZone,
          attribution: captureAttribution(),
        },
      }).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [watched.name, watched.phone, watched.address, quantity, shippingZone, product, freeShipping]);

  const onSubmit = async (data: FormData, otpTokenOverride?: string | null) => {
    // Prefer freshly-issued token from OTP modal over (possibly stale) state.
    const tokenToSend = otpTokenOverride ?? otpToken;
    if (ratingState.status === 'checking') {
      toast.error('রেটিং চেক চলছে, একটু অপেক্ষা করুন।');
      return;
    }
    // New customer must complete OTP. Skip the gate when we already have a
    // token in this submission — that means we just verified and are
    // resuming; reopening the modal would create an OTP loop.
    if (otpRequired && !otpSatisfied && !tokenToSend) {
      setPendingSubmit(data);
      setOtpModalOpen(true);
      return;
    }
    // Pre-submit safeguard: if we already know the customer has low rating
    // AND the payment gateway isn't configured, don't even create the order.
    if (ratingState.status === 'low' && !ratingState.gatewayConfigured) {
      toast.error('আপনার ডেলিভারি রেটিং কম। অর্ডার কনফার্ম করতে আমাদের হটলাইনে কল করুন।');
      return;
    }
    setIsSubmitting(true);
    try {
      let formattedPhone = data.phone.replace(/\D/g, '');
      if (formattedPhone.startsWith('880')) {/* ok */}
      else if (formattedPhone.startsWith('0')) formattedPhone = '880' + formattedPhone.substring(1);
      else formattedPhone = '880' + formattedPhone;

      // ── Phase 1: try secure server-side order creation first.
      // Falls back to the legacy direct-insert path on transport failure so
      // a deploy hiccup never bricks checkout. Business errors (OTP, advance,
      // block, rate-limit) from the secure function are surfaced as toasts
      // and stop the flow — they are NOT silently retried via legacy.
      try {
        const attribution = captureAttribution();
        const deviceFingerprint = await getDeviceFingerprint().catch(() => '');
        const { data: secRes, error: secErr } = await submitOrder({
            name: data.name,
            phone: formattedPhone,
            address: data.address,
            district: null,
            area: null,
            notes: data.notes || null,
            subtotal,
            shipping_cost: shippingCost,
            total,
            shipping_zone: freeShipping ? 'inside_dhaka' : shippingZone,
            free_shipping: freeShipping,
            items: [{
              product_id: product.id,
              product_name: product.name_en,
              product_price: product.price,
              quantity,
              cost_price: (product as any).cost_price || 0,
            }],
            otp_token: tokenToSend,
            device_id: getDeviceId(),
            device_fingerprint: deviceFingerprint || null,
            attribution,
            session_id: getAttributionSessionId(),
            source: 'landing_inline',
            // Only pages that opt in (e.g. the two-column offer page) send their
            // own slug; the classic inline checkout body is unchanged.
            ...(options.landingPageSlug
              ? { landing_page_slug: options.landingPageSlug, product_slug: product.slug }
              : {}),
        });
        if (!secErr && secRes && (secRes as any).success) {
          const r = secRes as any;
          // Advance payment branch
          if (r.requires_advance_payment && r.advance_amount > 0) {
            const result = await createAdvancePayment({
              orderId: r.order_id,
              orderNumber: r.order_number,
              amount: r.advance_amount,
              customerName: data.name,
              customerPhone: formattedPhone,
            });
            if (result.paymentUrl) {
              toast.info(`আপনার ডেলিভারি রেটিং কম থাকায় ৳${r.advance_amount} অগ্রিম পেমেন্ট করতে হবে।`);
              window.location.href = result.paymentUrl;
              return;
            }
            toast.error('পেমেন্ট লিংক তৈরি করা যায়নি। আমাদের টিম শীঘ্রই যোগাযোগ করবে।');
          }
          trackPurchaseClient({
            order_number: r.order_number,
            value: total,
            shipping: shippingCost,
            items: [{ product_id: product.id, product_name: product.name_en || '', price: product.price, quantity }],
            user_data: { name: data.name, phone: data.phone },
          });
          const successData = {
            orderNumber: r.order_number,
            customerName: data.name,
            customerPhone: data.phone,
            customerAddress: data.address,
            items: [{ productName: product.name_en, quantity, price: product.price, image: heroImg || undefined }],
            subtotal, shippingCost, total,
            shippingZone: freeShipping ? 'inside_dhaka' : shippingZone!,
          };
          sessionStorage.setItem(`order_success_${r.order_number}`, JSON.stringify(successData));
          supabase.functions.invoke('mc-abandoned-checkout', { body: { action: 'cleanup', phone: formattedPhone, device_id: getDeviceId() } }).catch(() => {});
          supabase.functions.invoke('order-status-notification', { body: { order_number: r.order_number, new_status: 'pending' } }).catch(() => {});
          navigate(`/order-success?order=${encodeURIComponent(r.order_number)}`);
          return;
        }
        // Business error from secure function. Edge function returns 200
        // with success:false for expected rejections (OTP/limit/advance/
        // blocked/validation), so we read both the success body and the
        // legacy FunctionsHttpError context for older deploys. We never
        // re-throw here — that would trigger the Lovable runtime overlay.
        const errBody = secErr ? await readEdgeFnErrorBody(secErr) : null;
        const merged: any = { ...(errBody ?? {}), ...((secRes as any) ?? {}) };
        const code = merged?.code as string | undefined;
        // Special-case the rate-limit + blocked codes: show the dedicated
        // countdown modal seeded with retry_after_seconds from the server.
        if (code === 'ORDER_LIMIT_EXCEEDED') {
          const secs = Number(merged.retry_after_seconds) || 0;
          setLimitModal({
            open: true,
            type: 'ORDER_COOLDOWN',
            message: merged.error,
            retrySeconds: secs || undefined,
          });
          if (secs > 0) setCooldownExpiresAt(Date.now() + secs * 1000);
          setCooldownMessage(merged.error);
          setIsSubmitting(false);
          return;
        }
        if (code === 'BLOCKED' || merged?.error === 'BLOCKED_USER') {
          const msg = merged?.message || merged?.error || 'আপনার ডিভাইস বা IP ব্লক করা হয়েছে';
          setLimitModal({ open: true, type: 'CUSTOMER_BLOCKED', message: msg });
          setIsSubmitting(false);
          return;
        }
        if (merged?.error === 'SERVICE_UNAVAILABLE') {
          toast.error(merged?.message || 'কিছুক্ষণ পর আবার চেষ্টা করুন।');
          setIsSubmitting(false);
          return;
        }
        const friendly = checkoutBusinessMessage(merged);
        if (friendly) {
          toast.error(friendly);
          setIsSubmitting(false);
          return;
        }
        console.warn('create-order-secure returned no success', { secErr, secRes, errBody });
        toast.error('অর্ডার সাবমিট করতে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন বা সাপোর্টে যোগাযোগ করুন।');
        setIsSubmitting(false);
        return;
      } catch (secInvokeErr) {
        // Network/transport failure (or legacy non-2xx FunctionsHttpError).
        // Use console.warn — console.error trips the Lovable runtime overlay
        // and would crash the UI on an expected business rejection.
        const errBody = await readEdgeFnErrorBody(secInvokeErr);
        const code = errBody?.code as string | undefined;
        if (code === 'ORDER_LIMIT_EXCEEDED') {
          const secs = Number(errBody?.retry_after_seconds) || 0;
          setLimitModal({
            open: true,
            type: 'ORDER_COOLDOWN',
            message: errBody?.error,
            retrySeconds: secs || undefined,
          });
          if (secs > 0) setCooldownExpiresAt(Date.now() + secs * 1000);
          setCooldownMessage(errBody?.error as string | undefined);
          setIsSubmitting(false);
          return;
        }
        if (code === 'BLOCKED' || errBody?.error === 'BLOCKED_USER') {
          const msg = (errBody as any)?.message || (errBody as any)?.error || 'আপনার ডিভাইস বা IP ব্লক করা হয়েছে';
          setLimitModal({ open: true, type: 'CUSTOMER_BLOCKED', message: msg });
          setIsSubmitting(false);
          return;
        }
        if (errBody?.error === 'SERVICE_UNAVAILABLE') {
          toast.error((errBody as any)?.message || 'কিছুক্ষণ পর আবার চেষ্টা করুন।');
          setIsSubmitting(false);
          return;
        }
        const friendly = checkoutBusinessMessage(errBody);
        if (friendly) {
          toast.error(friendly);
          setIsSubmitting(false);
          return;
        }
        console.warn('create-order-secure transport failed', secInvokeErr);
        toast.error('সার্ভারের সাথে সংযোগ সমস্যা হচ্ছে। আবার চেষ্টা করুন।');
        setIsSubmitting(false);
        return;
      }
    } catch (err: any) {
      toast.error(err?.message || 'অর্ডার করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    form,
    quantity,
    setQuantity,
    isSubmitting,
    duplicateOrders,
    limitModal,
    setLimitModal,
    cooldownExpiresAt,
    setCooldownExpiresAt,
    cooldownMessage,
    otpModalOpen,
    setOtpModalOpen,
    pendingSubmit,
    setPendingSubmit,
    setOtpVerifiedFor,
    setOtpToken,
    normalizedPhone,
    ratingState,
    freeShipping,
    shippingCost,
    subtotal,
    total,
    heroImg,
    onSubmit,
  };
}

export type LandingCheckout = ReturnType<typeof useLandingCheckout>;
