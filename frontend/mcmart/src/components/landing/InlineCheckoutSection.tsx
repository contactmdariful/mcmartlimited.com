import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { warmOrderFunction } from '@/lib/orderFunction';
import { Loader2, CheckCircle, User, Phone, MapPin, Truck, Minus, Plus, ShieldCheck, Banknote, Lock, BadgeCheck } from 'lucide-react';
import type { LandingProduct } from '@/hooks/useLandingPage';
import DuplicateOrderWarning from '@/components/common/DuplicateOrderWarning';
import PhoneRatingNotice from '@/components/landing/PhoneRatingNotice';
import OtpVerificationModal from '@/components/checkout/OtpVerificationModal';
import CallHelpInline from '@/components/checkout/CallHelpInline';
import OrderLimitModal from '@/components/common/OrderLimitModal';
import OrderLimitInlineBanner from '@/components/checkout/OrderLimitInlineBanner';
import { useLandingCheckout } from '@/hooks/useLandingCheckout';

interface Props {
  product: LandingProduct;
}

const InlineCheckoutSection = ({ product }: Props) => {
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
    subtotal,
    total,
    heroImg,
    onSubmit,
  } = useLandingCheckout(product);

  return (
    <>
    <section id="checkout" className="py-8 md:py-16 lg:py-20 pb-28 lg:pb-20 bg-gradient-to-b from-primary/5 via-background to-background scroll-mt-16">
      <div className="landing-container px-3 sm:px-4">
        <div className="text-center mb-6 md:mb-10 space-y-2 md:space-y-3">
          <span className="inline-block px-3 py-1 md:px-4 md:py-1.5 rounded-full bg-destructive/10 text-destructive text-xs md:text-sm font-bold">
            শেষ ধাপ — অর্ডার কনফার্ম করুন
          </span>
          <h2 className="text-2xl md:text-4xl font-bold text-foreground">দেরি না করে এখনই অর্ডার করুন</h2>
          <p className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto px-2">
            আপনার নাম, মোবাইল নাম্বার ও ঠিকানা লিখে অর্ডার কনফার্ম করুন। আমাদের টিম অর্ডার কনফার্ম করার জন্য আপনাকে ফোন করবে।
          </p>
        </div>

        <div className="grid lg:grid-cols-5 gap-4 md:gap-6 lg:gap-8">
          {/* Order summary — first on mobile, right on desktop */}
          <aside className="lg:col-span-2 lg:order-2">
            <div className="lg:sticky lg:top-20 bg-card rounded-2xl shadow-lg border border-border overflow-hidden">
              <div className="bg-primary text-primary-foreground px-5 py-3 font-bold">আপনার অর্ডার</div>
              <div className="p-5 space-y-4">
                <div className="flex gap-3">
                  {heroImg ? (
                    <img src={heroImg} alt={product.name_en} className="w-20 h-20 rounded-xl object-cover border border-border" />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-muted flex items-center justify-center text-2xl">🌿</div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground line-clamp-2">{product.name_en}</p>
                    <p className="text-sm text-destructive font-bold mt-1">৳{product.price}</p>
                  </div>
                </div>

                {/* Quantity (পরিমাণ) — large tap targets for mobile */}
                <div className="flex items-center justify-between border-2 border-border rounded-xl p-2.5">
                  <span className="text-sm md:text-base font-semibold pl-2">পরিমাণ</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="কমান"
                      onClick={() => setQuantity(q => Math.max(1, q - 1))}
                      className="h-11 w-11 rounded-lg border-2 border-border flex items-center justify-center hover:bg-muted active:scale-95 transition disabled:opacity-40"
                      disabled={quantity <= 1}
                    >
                      <Minus className="h-5 w-5" />
                    </button>
                    <span className="font-bold text-lg w-8 text-center tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      aria-label="বাড়ান"
                      onClick={() => setQuantity(q => q + 1)}
                      className="h-11 w-11 rounded-lg border-2 border-primary/40 bg-primary/5 text-primary flex items-center justify-center hover:bg-primary/10 active:scale-95 transition"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-sm pt-2 border-t border-border">
                  <div className="flex justify-between text-muted-foreground">
                    <span>সাবটোটাল</span>
                    <span>৳{subtotal}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>ডেলিভারি চার্জ</span>
                    <span>{freeShipping ? 'ফ্রি' : `৳${shippingCost}`}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-foreground pt-2 border-t border-border">
                    <span>মোট</span>
                    <span className="text-destructive text-xl">৳{total}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 p-3 rounded-xl bg-accent/10 border border-accent/30">
                  <Banknote className="h-5 w-5 text-accent shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-foreground">ক্যাশ অন ডেলিভারি</p>
                    <p className="text-xs text-muted-foreground">প্রোডাক্ট হাতে পেয়ে পেমেন্ট করুন</p>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* Form — second on mobile, left on desktop */}
          <div className="lg:col-span-3 lg:order-1">
            <form onFocus={warmOrderFunction} onSubmit={form.handleSubmit((d) => onSubmit(d))} className="bg-card rounded-2xl shadow-lg border border-border p-4 sm:p-5 md:p-7 space-y-4 md:space-y-5">
              <CallHelpInline />
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-sm font-semibold">
                  <User className="h-3.5 w-3.5 text-primary" /> পুরো নাম *
                </Label>
                <Input {...form.register('name')} placeholder="আপনার নাম লিখুন" className="h-12" />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-sm font-semibold">
                  <Phone className="h-3.5 w-3.5 text-primary" /> মোবাইল নাম্বার *
                </Label>
                <Input {...form.register('phone')} placeholder="01XXXXXXXXX" type="tel" inputMode="numeric" className="h-12 text-base" />
                {form.formState.errors.phone && (
                  <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>
                )}
                {duplicateOrders.length > 0 && !form.formState.errors.phone && (
                  <DuplicateOrderWarning duplicates={duplicateOrders} />
                )}
                <PhoneRatingNotice state={ratingState} />
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-sm font-semibold">
                  <MapPin className="h-3.5 w-3.5 text-primary" /> সম্পূর্ণ ডেলিভারি ঠিকানা *
                </Label>
                <Textarea
                  {...form.register('address')}
                  placeholder="সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন"
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  বাসা/রোড/এরিয়া/গ্রাম, থানা ও জেলা সহ সম্পূর্ণ ঠিকানা লিখুন
                </p>
                {form.formState.errors.address && (
                  <p className="text-xs text-destructive">{form.formState.errors.address.message}</p>
                )}
              </div>

              {!freeShipping && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-primary/5 border border-primary/20 text-sm">
                  <Truck className="h-4 w-4 text-primary" />
                  <span className="text-foreground">
                    ডেলিভারি চার্জ: <strong>৳{shippingCost}</strong>
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-sm font-semibold">নোট (ঐচ্ছিক)</Label>
                <Textarea {...form.register('notes')} placeholder="বিশেষ কোনো নির্দেশনা..." rows={2} />
              </div>

              <OrderLimitInlineBanner
                expiresAt={cooldownExpiresAt}
                message={cooldownMessage}
                onExpire={() => setCooldownExpiresAt(null)}
              />

              <Button
                type="submit"
                disabled={
                  isSubmitting ||
                  ratingState.status === 'checking' ||
                  (cooldownExpiresAt !== null && cooldownExpiresAt > Date.now())
                }
                className="w-full h-14 text-base md:text-lg font-bold rounded-full bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-lg"
              >
                {isSubmitting ? (
                  <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> অর্ডার হচ্ছে...</>
                ) : (
                  <><CheckCircle className="mr-2 h-5 w-5" /> অর্ডার কনফার্ম করুন — ৳{total}</>
                )}
              </Button>

              <div className="grid grid-cols-3 gap-2 pt-2 text-xs text-muted-foreground">
                <div className="flex flex-col items-center gap-1 text-center">
                  <Lock className="h-4 w-4 text-primary" />
                  <span>প্রাইভেট প্যাকেজিং</span>
                </div>
                <div className="flex flex-col items-center gap-1 text-center">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span>অরিজিনাল প্রোডাক্ট</span>
                </div>
                <div className="flex flex-col items-center gap-1 text-center">
                  <BadgeCheck className="h-4 w-4 text-primary" />
                  <span>ফোন কনফার্মেশন</span>
                </div>
              </div>
            </form>
          </div>
        </div>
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
        // Pass token directly — do NOT rely on setOtpToken having committed.
        if (p) onSubmit(p, token || null);
      }}
    />
    </>
  );
};

export default InlineCheckoutSection;
