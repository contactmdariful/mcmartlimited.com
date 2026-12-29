import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Phone, Truck, CheckCircle2, Leaf, ShieldCheck, Award, User, MapPin, Send, AlertTriangle, Gift } from 'lucide-react';
import SEOHead from '@/components/common/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { prefetchCustomerCheck, submitOrder, warmOrderFunction } from '@/lib/orderFunction';
import { useCallCenterConfig } from '@/hooks/useCallCenterConfig';
import { useLandingSections } from '@/hooks/useLandingPage';
import { getPreviewSections, PREVIEW_RELOAD_MESSAGE } from '@/lib/landingPreview';
import { captureAttribution, getAttributionSessionId } from '@/lib/attribution';
import { getDeviceId, getDeviceFingerprint } from '@/lib/deviceId';
import { readEdgeFnErrorBody } from '@/lib/edgeFnError';
import { checkoutBusinessMessage } from '@/lib/checkoutErrorMessage';
import { trackViewContent, trackAddToCart, trackInitiateCheckout, trackPurchaseClient } from '@/lib/tracking';
import { trackVisit, linkPhoneToSession } from '@/lib/visitorSession';
import { handleTrackedCallClick, type CallButtonLocation } from '@/lib/callTracking';
import { SAMPLE_PRODUCT_ID, SAMPLE_SLUG, SAMPLE_NAME, sampleQuote } from '../../supabase/functions/_shared/sample-offer';
import photo from '@/assets/prosta-sample-original.png.asset.json';

import './ProstaFreeSample.css';

const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700;800&display=swap';
// Scalloped "free sample" seal from the reference design.
const SEAL_PATH = Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 43 : 48;
  return `${i ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`;
}).join(' ') + 'Z';

const schema = z.object({
  name: z.string().trim().min(2, 'আপনার নাম লিখুন।').max(100),
  phone: z.string().trim().regex(/^01[3-9]\d{8}$/, 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)।'),
  address: z.string().trim().min(10, 'বাসা, রাস্তা, থানা ও জেলা সহ সম্পূর্ণ ঠিকানা লিখুন।').max(1000),
});
type Fields = z.infer<typeof schema>;

export default function FreeSampleLandingPage() {
  const [, refreshPreview] = useState(0);
  useEffect(() => {
    const reload = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.data === PREVIEW_RELOAD_MESSAGE) refreshPreview(t => t + 1);
    };
    window.addEventListener('message', reload);
    return () => window.removeEventListener('message', reload);
  }, []);
  const { data: callConfig } = useCallCenterConfig();
  const { data: sections } = useLandingSections(SAMPLE_PRODUCT_ID);
  const { data: offer, error: offerError } = useQuery({
    queryKey: ['free-sample-offer'], retry: false, staleTime: 60_000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data: row, error } = await supabase.rpc('get_landing_product_by_slug', { _slug: SAMPLE_SLUG })
        .abortSignal(AbortSignal.timeout(6000));
      if (error || !row) throw new Error('স্যাম্পল অফারের তথ্য পাওয়া যাচ্ছে না। কল সেন্টারে যোগাযোগ করুন।');
      const data = row as unknown as { id: string; slug: string; price: number; is_active: boolean; is_landing_product: boolean; metadata: unknown; landing_hero_image: string | null };
      const quote = sampleQuote(data);
      try { localStorage.setItem('sample-offer-content', JSON.stringify(data)); } catch { /* optional cache */ }
      return { ...data, ...quote };
    },
  });
  const [saved, setSaved] = useState<{ order_number: string; total: number } | null>(null);
  const [submitError, setSubmitError] = useState('');
  const submitLock = useRef(false);
  const form = useForm<Fields>({ resolver: zodResolver(schema), defaultValues: { name: '', phone: '', address: '' } });
  const [cachedImage] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sample-offer-content') || '{}').landing_hero_image as string | undefined; } catch { return undefined; }
  });
  const imageUrl = offer?.landing_hero_image || cachedImage || photo.url;
  const preview = new URLSearchParams(window.location.search).get('preview') === '1' ? getPreviewSections(SAMPLE_PRODUCT_ID) : null;
  const hero = [...(sections || []), ...(preview || [])].filter(s => s.section_type === 'hero' && s.is_active).slice(-1)[0]?.content;
  const headline = hero?.headline || 'প্রতারণার দিন শেষ! সম্পূর্ণ ফ্রিতে নিন ‘প্রোস্টা জেনিক্স প্লাস’-এর স্যাম্পল!';
  const supporting = String(hero?.sub_headline || 'আগে ব্যবহার করুন, গুণগতমান যাচাই করুন—কথা ও কাজে মিল পেলে তবেই ফুল কোর্স গ্রহণ করুন।').replace(/<[^>]*>/g, '');
  const phone = callConfig?.number || '09644-840035';
  const fee = `৳${offer?.shipping_cost ?? 150}`;
  useEffect(() => () => { delete document.body.dataset.sampleTyping; }, []);
  useEffect(() => {
    if (document.querySelector(`link[href="${FONT_HREF}"]`)) return;
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FONT_HREF });
    document.head.appendChild(link);
  }, []);
  useEffect(() => { if (saved) document.getElementById('sample-order')?.scrollIntoView({ behavior: 'auto', block: 'start' }); }, [saved]);

  // Facebook/GA4/TikTok funnel: ViewContent on load, AddToCart when the
  // visitor engages the offer, InitiateCheckout on first valid phone, and the
  // client Purchase (GA4/TikTok) after the order is saved. Meta Purchase is
  // sent server-side on admin confirmation, like every other order.
  const product = offer ? { product_id: offer.id, product_name: SAMPLE_NAME, price: 0, quantity: 1, value: offer.total } : null;
  const viewFired = useRef('');
  useEffect(() => {
    if (!offer || viewFired.current === offer.id) return;
    viewFired.current = offer.id;
    trackViewContent({ product_id: offer.id, product_name: SAMPLE_NAME, price: offer.total });
    trackVisit({ product_id: offer.id, product_slug: SAMPLE_SLUG, product_name: SAMPLE_NAME, landing_page_slug: SAMPLE_SLUG });
  }, [offer]);
  const fireAddToCart = () => { if (product) trackAddToCart(product); };
  const watchedPhone = form.watch('phone');
  const checkoutFired = useRef(false);
  useEffect(() => {
    if (checkoutFired.current || !product || !/^01[3-9]\d{8}$/.test(watchedPhone || '')) return;
    checkoutFired.current = true;
    fireAddToCart();
    trackInitiateCheckout(product);
    linkPhoneToSession(watchedPhone);
    prefetchCustomerCheck(watchedPhone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedPhone, offer]);
  const trackCall = (location: CallButtonLocation) => {
    try {
      handleTrackedCallClick({ phoneNumber: phone.replace(/[^+\d]/g, ''), landingPageSlug: SAMPLE_SLUG, productSlug: SAMPLE_SLUG, productId: offer?.id, productName: SAMPLE_NAME, buttonLocation: location });
    } catch { /* never block the dialer */ }
  };

  // Hero CTA: jump straight to the order form.
  const goForm = () => {
    fireAddToCart();
    const panel = document.getElementById('sample-order');
    if (!panel) return;
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.matchMedia('(pointer: fine)').matches) {
      window.setTimeout(() => document.getElementById('sample-name')?.focus({ preventScroll: true }), 650);
    }
  };

  const submit = async (fields: Fields) => {
    if (!offer || submitLock.current) return;
    submitLock.current = true;
    setSubmitError('');
    try {
      const { data, error } = await submitOrder({
        ...fields, offer_type: 'FREE_SAMPLE', subtotal: 0,
        total: offer.total, shipping_cost: offer.shipping_cost, shipping_zone: 'outside_dhaka', free_shipping: false,
        items: [{ product_id: offer.id, product_name: SAMPLE_NAME, product_price: 0, quantity: 1 }],
        device_id: getDeviceId(), device_fingerprint: await getDeviceFingerprint(),
        attribution: captureAttribution(), session_id: getAttributionSessionId(),
        product_slug: SAMPLE_SLUG, landing_page_slug: SAMPLE_SLUG, source: 'free_sample',
      });
      if (error || !data?.success) {
        const body = error ? await readEdgeFnErrorBody(error) : data;
        throw new Error(checkoutBusinessMessage(body) || 'অর্ডার নেওয়া যায়নি। কল সেন্টারে যোগাযোগ করুন।');
      }
      trackPurchaseClient({
        order_number: data.order_number, value: offer.total, shipping: offer.shipping_cost,
        items: [{ product_id: offer.id, product_name: SAMPLE_NAME, price: 0, quantity: 1 }],
        user_data: { name: fields.name, phone: fields.phone },
      });
      setSaved({ order_number: data.order_number, total: offer.total });
    } catch (err) { setSubmitError(err instanceof Error ? err.message : 'আবার চেষ্টা করুন।'); }
    finally { submitLock.current = false; }
  };

  const tel = `tel:${phone.replace(/[^+\d]/g, '')}`;
  const badgeMatch = headline.match(/^(.{4,30}?!)\s+(.+)$/);
  const badge = badgeMatch?.[1];
  const title = badgeMatch?.[2] || headline;
  const titleMatch = title.match(/^(.*?)(‘[^’]+’)(\S*)(.*)$/);
  const err = form.formState.errors;
  const fieldErr = (m?: string) => m ? <p className="pgs-error">{m}</p> : null;

  return <main lang="bn" className="pgs-page">
    <SEOHead title="PROSTA GENIX PLUS – Free Sample Offer | MC Mart Limited" description="প্রোস্টা জেনিক্স প্লাস স্যাম্পল সম্পূর্ণ ফ্রি। সারা বাংলাদেশে ডেলিভারি চার্জ মাত্র ৳150।" canonicalPath={`/p/${SAMPLE_SLUG}`} />
    <header className="pgs-header">
      <a className="pgs-brand" href="/" aria-label="MC Mart Limited"><Leaf className="pgs-ico" strokeWidth={1.2} />MC Mart Limited</a>
      <a className="pgs-phone" href={tel} onClick={() => trackCall('hero_phone_button')}><Phone className="pgs-ico" />{phone}</a>
    </header>

    <section className="pgs-hero">
      <div className="pgs-hero-inner">
        <div className="pgs-copy">
          {badge && <div className="pgs-ribbon"><span>{badge}</span></div>}
          <h1>{titleMatch ? <>
            {titleMatch[1].trim()}{titleMatch[1].trim() && <br />}
            {/* Keep the quoted name with its suffix ("’-এর") on one line, as in the reference. */}
            <span className="pgs-nowrap"><em>{titleMatch[2]}</em>{titleMatch[3]}</span>{titleMatch[4]}
          </> : title}</h1>
          <p className="pgs-subtitle">{supporting.split(/(?<=—)/).map((line, i) => <span key={i}>{i > 0 && <br className="pgs-br-desktop" />}{line}</span>)}</p>
          <p className="pgs-fee-chip"><Truck className="pgs-ico" /><span>স্যাম্পল ফ্রি, তবে ডেলিভারি চার্জ <b>{fee}</b> দিতে হবে</span></p>
          <button type="button" className="pgs-cta" onClick={goForm}>
            <Gift className="pgs-ico" />ফ্রি স্যাম্পল অর্ডার করুন
          </button>
          <div className="pgs-features">
            <div><Leaf className="pgs-ico pgs-leaf" /><b>ভেষজ<br />ফর্মুলা</b></div>
            <div><ShieldCheck className="pgs-ico" strokeWidth={1.8} /><b>নিরাপদ<br />ব্যবহার</b></div>
            <div><Award className="pgs-ico" strokeWidth={1.8} /><b>গুণগত মান<br />নিশ্চিত</b></div>
          </div>
        </div>
        <div className="pgs-product-wrap">
          <div className="pgs-free-badge" aria-label="ফ্রি স্যাম্পল">
            <svg viewBox="0 0 100 100" aria-hidden="true"><path d={SEAL_PATH} fill="#08752e" stroke="#08752e" strokeWidth="5" strokeLinejoin="round" /></svg>
            ফ্রি<small>স্যাম্পল</small>
          </div>
          <img className="pgs-product" src={imageUrl} alt="PROSTA GENIX PLUS — আসল প্যাকেজিং ও লেবেল" width={800} height={1307} fetchPriority="high" />
        </div>
      </div>
    </section>

    <section className="pgs-order" id="sample-order">
      {saved ? <div role="status" className="pgs-success">
        <CheckCircle2 className="pgs-ico" />
        <h2>স্যাম্পল অর্ডার গ্রহণ করা হয়েছে</h2>
        <p>অর্ডার নম্বর: <strong>{saved.order_number}</strong></p>
        <p>স্যাম্পল: ৳0 · ডেলিভারি: ৳{saved.total}</p>
        <p>মোট পরিশোধযোগ্য: <strong>৳{saved.total}</strong></p>
        <p className="pgs-success-fee">স্যাম্পল হাতে পাওয়ার সময় ডেলিভারি ম্যানকে <b>৳{saved.total}</b> ডেলিভারি চার্জ পরিশোধ করবেন।</p>
      </div> : <>
        <div className="pgs-order-prompt"><Truck className="pgs-ico pgs-truck" /><strong>{['এখনই আপনার', 'ফ্রি স্যাম্পল', 'অর্ডার করুন'].map(line => <span key={line}>{line} </span>)}</strong></div>
        <form className="pgs-form" onSubmit={form.handleSubmit(submit)} noValidate onFocus={() => { document.body.dataset.sampleTyping = '1'; fireAddToCart(); warmOrderFunction(); }} onBlur={() => { delete document.body.dataset.sampleTyping; }}>
          <div className="pgs-fields">
            <div className="pgs-row">
              <div className="pgs-field-wrap">
                <label className="pgs-field" data-invalid={err.name ? '' : undefined}><User className="pgs-ico" /><span className="sr-only">আপনার নাম</span><input id="sample-name" autoComplete="name" maxLength={100} placeholder="আপনার নাম" {...form.register('name')} /></label>
                {fieldErr(err.name?.message)}
              </div>
              <div className="pgs-field-wrap">
                <label className="pgs-field" data-invalid={err.phone ? '' : undefined}><Phone className="pgs-ico" /><span className="sr-only">মোবাইল নম্বর</span><input id="sample-phone" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={11} placeholder="মোবাইল নম্বর" {...form.register('phone')} /></label>
                {fieldErr(err.phone?.message)}
              </div>
            </div>
            <div className="pgs-field-wrap">
              <label className="pgs-field" data-invalid={err.address ? '' : undefined}><MapPin className="pgs-ico" /><span className="sr-only">সম্পূর্ণ ঠিকানা</span><input id="sample-address" autoComplete="street-address" maxLength={1000} placeholder="সম্পূর্ণ ঠিকানা (বাসা, রাস্তা/গ্রাম, থানা, জেলা)" {...form.register('address')} /></label>
              {fieldErr(err.address?.message)}
            </div>
          </div>
          <div className="pgs-fee-box" role="note">
            <AlertTriangle className="pgs-ico" />
            <strong>ডেলিভারি চার্জ {fee} দিতে হবে</strong>
          </div>
          {(submitError || offerError) && <p role="alert" className="pgs-alert">{submitError || offerError?.message}</p>}
          <button className="pgs-submit" type="submit" disabled={!offer || form.formState.isSubmitting}>
            <Send className="pgs-ico" />{form.formState.isSubmitting ? 'অর্ডার প্রসেস হচ্ছে…' : 'স্যাম্পল অর্ডার কনফার্ম করুন'}
          </button>
        </form>
      </>}
      <div className="pgs-price-note">
        <span><Truck className="pgs-ico" />পণ্যের মূল্য: <b>৳0 (ফ্রি)</b></span><i />
        <span>ডেলিভারি চার্জ: <b className="pgs-fee-amt">{fee}</b></span><i />
        <span>মোট পরিশোধ: <b className="pgs-fee-amt">{fee}</b></span>
      </div>
    </section>
    <footer className="pgs-footer">যোগাযোগ: <a href={tel} onClick={() => trackCall('footer_call_button')}>{phone}</a> · MC Mart Limited · PROSTA GENIX PLUS Free Sample</footer>
  </main>;
}
