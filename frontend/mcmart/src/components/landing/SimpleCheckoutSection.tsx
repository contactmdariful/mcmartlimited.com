import { warmOrderFunction } from '@/lib/orderFunction';
import { Loader2, Minus, Plus } from 'lucide-react';
import type { LandingProduct } from '@/hooks/useLandingPage';
import DuplicateOrderWarning from '@/components/common/DuplicateOrderWarning';
import PhoneRatingNotice from '@/components/landing/PhoneRatingNotice';
import OtpVerificationModal from '@/components/checkout/OtpVerificationModal';
import OrderLimitModal from '@/components/common/OrderLimitModal';
import OrderLimitInlineBanner from '@/components/checkout/OrderLimitInlineBanner';
import { useLandingCheckout } from '@/hooks/useLandingCheckout';
import './SimpleCheckout.css';

/**
 * One-column checkout card used by the classic PROSTA landing page.
 * Same order logic as InlineCheckoutSection (useLandingCheckout): OTP, rating,
 * duplicate warning, limits, abandoned checkout and tracking. Only the look differs.
 */
interface Props {
  product: LandingProduct;
}

const fmt = (n: number) => `৳${Number(n || 0).toLocaleString('en-US')}`;

const inputCls =
  'w-full rounded-xl border-2 border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 placeholder:text-neutral-400 outline-none transition focus:border-[#0b7a35] focus:ring-4 focus:ring-[#0b7a35]/10';
const labelCls = 'block text-[15px] font-bold text-neutral-900 mb-1.5';
const errCls = 'text-xs text-[#d92027] mt-1';

const SimpleCheckoutSection = ({ product }: Props) => {
  const {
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
    total,
    heroImg,
    onSubmit,
  } = useLandingCheckout(product);

  const errors = form.formState.errors;
  const disabled =
    isSubmitting ||
    ratingState.status === 'checking' ||
    (cooldownExpiresAt !== null && cooldownExpiresAt > Date.now());

  return (
    <>
      <section id="checkout" className="px-4 pt-10 pb-28 lg:pb-16 scroll-mt-16 bg-white">
        <div className="mx-auto w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-[0_12px_40px_rgba(0,0,0,.10)] border border-neutral-100">
          <h2 className="bg-gradient-to-b from-[#0b8a3a] to-[#076b2b] px-5 py-4 sm:py-5 text-center text-xl sm:text-2xl font-bold text-white">
            অর্ডার করতে আপনার তথ্য দিন
          </h2>

          <form
            onFocus={warmOrderFunction}
            onSubmit={form.handleSubmit((d) => onSubmit(d))}
            className="space-y-4 p-5 sm:p-7"
            noValidate
          >
            <div>
              <label htmlFor="co-name" className={labelCls}>আপনার নাম <span className="text-[#d92027]">*</span></label>
              <input id="co-name" {...form.register('name')} placeholder="আপনার নাম লিখুন" autoComplete="name" className={inputCls} />
              {errors.name && <p className={errCls}>{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="co-phone" className={labelCls}>মোবাইল নম্বর <span className="text-[#d92027]">*</span></label>
              <input
                id="co-phone"
                {...form.register('phone')}
                placeholder="আপনার মোবাইল নম্বর লিখুন"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                className={inputCls}
              />
              {errors.phone && <p className={errCls}>{errors.phone.message}</p>}
              {duplicateOrders.length > 0 && !errors.phone && (
                <div className="mt-2"><DuplicateOrderWarning duplicates={duplicateOrders} /></div>
              )}
              <PhoneRatingNotice state={ratingState} />
            </div>

            <div>
              <label htmlFor="co-address" className={labelCls}>সম্পূর্ণ ঠিকানা <span className="text-[#d92027]">*</span></label>
              <textarea
                id="co-address"
                {...form.register('address')}
                placeholder="আপনার সম্পূর্ণ ঠিকানা লিখুন"
                rows={3}
                autoComplete="street-address"
                className={`${inputCls} resize-y`}
              />
              {errors.address && <p className={errCls}>{errors.address.message}</p>}
            </div>

            <hr className="border-neutral-200" />

            {/* Product + quantity */}
            <div className="flex items-center gap-3 sm:gap-4 rounded-2xl bg-[#eef6f0] p-3 sm:p-4">
              {heroImg ? (
                <img src={heroImg} alt={product.name_en} className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-xl object-cover bg-white" loading="lazy" decoding="async" />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm sm:text-base font-bold text-neutral-900">{product.name_en}</p>
                <p className="text-xl sm:text-2xl font-extrabold text-[#0b7a35]">{fmt(product.price)}</p>
              </div>
              <div className="flex shrink-0 items-center overflow-hidden rounded-xl border-2 border-neutral-200 bg-white">
                <button
                  type="button"
                  aria-label="কমান"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center text-neutral-500 hover:bg-neutral-50 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-bold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  aria-label="বাড়ান"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center text-[#0b7a35] hover:bg-neutral-50"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Total */}
            <div className="rounded-2xl border-2 border-neutral-100 px-4 py-3 sm:px-5">
              {!freeShipping && (
                <div className="flex justify-between text-sm text-neutral-600 pb-2 mb-2 border-b border-neutral-100">
                  <span>ডেলিভারি চার্জ</span>
                  <span>{fmt(shippingCost)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-lg sm:text-xl font-bold text-neutral-900">সর্বমোট</span>
                <span className="text-2xl sm:text-3xl font-extrabold text-[#0b7a35]">{fmt(total)}</span>
              </div>
            </div>

            <OrderLimitInlineBanner
              expiresAt={cooldownExpiresAt}
              message={cooldownMessage}
              onExpire={() => setCooldownExpiresAt(null)}
            />

            <button
              type="submit"
              disabled={disabled}
              className="co-submit flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#0b8a3a] to-[#076b2b] py-4 text-lg sm:text-xl font-bold text-white shadow-[0_8px_20px_rgba(7,107,43,.30)] hover:brightness-110 disabled:opacity-60"
            >
              {isSubmitting ? (<><Loader2 className="h-5 w-5 animate-spin" /> অর্ডার হচ্ছে...</>) : 'এখানে অর্ডারটি কনফার্ম করতে ক্লিক করুন'}
            </button>
          </form>
        </div>
      </section>

      <OrderLimitModal
        open={limitModal.open}
        onOpenChange={(o) => setLimitModal((s) => ({ ...s, open: o }))}
        type={limitModal.type}
        message={limitModal.message}
        retrySeconds={limitModal.retrySeconds}
      />
      <OtpVerificationModal
        open={otpModalOpen}
        autoSend
        phone={normalizedPhone}
        onOpenChange={(o) => {
          setOtpModalOpen(o);
          if (!o) setPendingSubmit(null);
        }}
        onVerified={(token) => {
          setOtpVerifiedFor(normalizedPhone);
          setOtpToken(token || null);
          setOtpModalOpen(false);
          const p = pendingSubmit;
          setPendingSubmit(null);
          if (p) onSubmit(p, token || null);
        }}
      />
    </>
  );
};

export default SimpleCheckoutSection;
