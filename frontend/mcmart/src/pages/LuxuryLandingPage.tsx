import { Suspense, lazy, useEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { trackViewContent } from '@/lib/tracking';
import { trackVisit } from '@/lib/visitorSession';
import { useLandingProductBySlug } from '@/hooks/useLandingPage';
import { useSiteInfo } from '@/hooks/useSettings';
import { useCallCenterConfig } from '@/hooks/useCallCenterConfig';
import { telHrefForCall, normalizeCallNumber } from '@/lib/callPhone';
import { handleTrackedCallClick } from '@/lib/callTracking';
import SEOHead from '@/components/common/SEOHead';
import LandingCTA from '@/components/landing/LandingCTA';
// Note: WhatsAppFloatingButton is rendered globally from App.tsx — no per-page import
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import {
  Sparkles,
  ShieldCheck,
  Truck,
  Lock,
  PhoneCall,
  Headset,
  BadgeCheck,
  HeartPulse,
  Battery,
  Brain,
  Frown,
  ShieldAlert,
  Activity,
  Award,
  Star,
} from 'lucide-react';

// Fixed, versioned URL so index.html can preload it before JS runs.
const heroBottle = '/lcp/ultra-hero-v1.webp';
import offerCouple from '@/assets/luxury/offer-couple.webp';
import bottleClean from '@/assets/luxury/bottle-clean.webp';
import certificate from '@/assets/luxury/certificate.webp';
import anatomy from '@/assets/luxury/anatomy.webp';
import doctorCouple from '@/assets/luxury/doctor-couple.webp';

const InlineCheckoutSection = lazy(() => import('@/components/landing/InlineCheckoutSection'));
import LandingOutageCard from '@/components/landing/LandingOutageCard';

const SLUG = 'ultra-hot-premium-capsules';

const goldBtn =
  'inline-flex items-center justify-center rounded-full font-bold text-base sm:text-lg px-8 py-4 bg-gradient-to-r from-[#d4af37] via-[#f5d271] to-[#d4af37] text-black shadow-[0_10px_30px_-5px_rgba(212,175,55,0.5)] hover:shadow-[0_14px_40px_-5px_rgba(212,175,55,0.7)] hover:scale-[1.02] transition-all duration-300';

const glassCard =
  'bg-white/[0.04] backdrop-blur-md border border-white/10 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)]';

const sectionTitle = 'text-2xl sm:text-3xl md:text-4xl font-extrabold text-white text-center';
const goldText = 'bg-gradient-to-r from-[#d4af37] to-[#f5d271] bg-clip-text text-transparent';

const scrollToCheckout = () => {
  const el = document.getElementById('checkout');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const problems = [
  { icon: Battery, text: 'এনার্জি কমে যাওয়া' },
  { icon: Frown, text: 'আত্মবিশ্বাস কমে যাওয়া' },
  { icon: Activity, text: 'দ্রুত ক্লান্ত অনুভব করা' },
  { icon: Brain, text: 'মানসিক চাপের প্রভাব' },
  { icon: HeartPulse, text: 'দাম্পত্য জীবনে অস্বস্তি' },
  { icon: ShieldAlert, text: 'নিজের পারফরম্যান্স নিয়ে দুশ্চিন্তা' },
];

const benefits = [
  'এনার্জি ও স্ট্যামিনা সাপোর্ট করে',
  'আত্মবিশ্বাস বাড়াতে সহায়ক হতে পারে',
  'দাম্পত্য জীবনে স্বাচ্ছন্দ্য আনতে সহায়ক',
  'দৈনন্দিন দুর্বলতা কমাতে সহায়ক',
  'সহজে ব্যবহারযোগ্য ক্যাপসুল ফরম',
  'প্রাইভেসি বজায় রেখে ডেলিভারি',
];

const trustPoints = [
  { icon: BadgeCheck, text: 'অরিজিনাল প্রোডাক্ট' },
  { icon: Truck, text: 'ক্যাশ অন ডেলিভারি' },
  { icon: Lock, text: 'প্রাইভেট প্যাকেজিং' },
  { icon: PhoneCall, text: 'ফোন কনফার্মেশন' },
  { icon: Sparkles, text: 'দ্রুত ডেলিভারি' },
  { icon: Headset, text: 'সাপোর্ট টিম' },
];

const faqs = [
  { q: 'এটা কি ওষুধ?', a: 'না, এটি একটি মেনস সাপোর্ট সাপ্লিমেন্ট।' },
  { q: 'পেমেন্ট কীভাবে করব?', a: 'প্রোডাক্ট হাতে পেয়ে ক্যাশ অন ডেলিভারিতে পেমেন্ট করতে পারবেন।' },
  { q: 'ডেলিভারি কি গোপনীয়ভাবে হবে?', a: 'হ্যাঁ, প্রাইভেসি বজায় রেখে প্যাকেজিং করা হবে।' },
  {
    q: 'সবার জন্য কি উপযুক্ত?',
    a: 'যাদের হার্ট, প্রেসার, ডায়াবেটিস বা অন্য কোনো স্বাস্থ্য সমস্যা আছে, তারা ব্যবহারের আগে ডাক্তারের পরামর্শ নেবেন।',
  },
];

const LuxuryLandingPage = () => {
  const { data: product, isLoading, error, refetch } = useLandingProductBySlug(SLUG);
  const { data: siteInfo } = useSiteInfo();
  const { data: callCfg } = useCallCenterConfig();
  const callNorm = callCfg?.number ? normalizeCallNumber(callCfg.number) : null;
  const callTel = callCfg?.number ? telHrefForCall(callCfg.number) : null;
  const showHeroCall = !!(callCfg?.enabled && callNorm?.valid && callTel);
  const siteName = siteInfo?.name_en || 'MC Mart Limited';

  // Meta ViewContent (pixel + CAPI) and visitor attribution, once per product,
  // same as the other landing pages.
  const viewFired = useRef('');
  useEffect(() => {
    if (!product?.id || viewFired.current === product.id) return;
    viewFired.current = product.id;
    trackViewContent({ product_id: product.id, product_name: product.name_en || 'Ultra Hot Premium Capsules', price: Number(product.price) || 0 });
    trackVisit({ product_id: product.id, product_slug: product.slug, product_name: product.name_en || '', landing_page_slug: product.slug });
  }, [product]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#d4af37] border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return <LandingOutageCard onRetry={() => refetch()} variant="dark" error={error} />;
  }

  // Landing page switched off in admin → main funnel (keeps ad params).
  if (!product) {
    return <Navigate to={{ pathname: '/p/prosta-genix-plus', search: window.location.search }} replace />;
  }

  return (
    <div className="min-h-screen text-white bg-gradient-to-b from-black via-[hsl(280_60%_8%)] to-[hsl(150_50%_6%)]">
      <SEOHead
        title={`Ultra Hot Premium Capsules — ${siteName}`}
        description="Premium Men's Support Capsules — এনার্জি, স্ট্যামিনা ও আত্মবিশ্বাস সাপোর্টের জন্য। আজকের বিশেষ অফার ৳1,999। ক্যাশ অন ডেলিভারি।"
        canonicalPath={`/p/${SLUG}`}
        ogImage="https://mcmartlimited.com/og-image-ultra-hot-v2.jpg"
      />

      {/* 1. Top offer bar */}
      <div className="bg-gradient-to-r from-[#7a0019] via-[#a30024] to-[#7a0019] text-white text-center text-xs sm:text-sm font-bold py-2 px-3 tracking-wide">
        ৫০% অফার চলছে | স্টক সীমিত | ক্যাশ অন ডেলিভারি
      </div>

      {/* 2. Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(212,175,55,0.15),_transparent_60%)] pointer-events-none" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14 grid md:grid-cols-2 gap-6 md:gap-10 items-center">
          {/* Mobile: image first */}
          <div className="order-1 md:order-2 relative">
            <div className="absolute -inset-6 bg-[radial-gradient(ellipse_at_center,_rgba(212,175,55,0.25),_transparent_70%)] blur-2xl" />
            <img
              src={heroBottle}
              alt="Ultra Hot Premium Capsules"
              className="relative w-full max-w-md mx-auto rounded-3xl shadow-[0_20px_60px_-10px_rgba(0,0,0,0.8)]"
              fetchPriority="high"
              decoding="async"
            />
          </div>

          <div className="order-2 md:order-1 space-y-5 flex flex-col items-center text-center md:items-start md:text-left">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-[#d4af37] bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-full px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" /> Premium Edition
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight">
              দাম্পত্য আত্মবিশ্বাসের <span className={goldText}>নতুন শুরু</span>
            </h1>
            <p className="text-base sm:text-lg text-white/75 leading-relaxed">
              পুরুষদের এনার্জি, স্ট্যামিনা ও আত্মবিশ্বাস সাপোর্টের জন্য Premium Men's Support Capsules
            </p>

            <div className={`${glassCard} p-4 sm:p-5 flex items-center gap-4 mx-auto md:mx-0 text-left`}>
              <div>
                <p className="text-[10px] sm:text-xs uppercase tracking-wider text-white/50">আজকের বিশেষ অফার</p>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="text-3xl sm:text-4xl font-extrabold text-[#ff4757]">৳{Number(product.price).toLocaleString('en-US')}</span>
                  {product.compare_price && (
                    <span className="text-base sm:text-lg text-white/40 line-through">
                      ৳{Number(product.compare_price).toLocaleString('en-US')}
                    </span>
                  )}
                </div>
              </div>
              <div className="bg-[#ff4757] text-white text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap">50% OFF</div>
            </div>

            <div className="w-full flex flex-col sm:flex-row gap-3 items-center justify-center md:justify-start">
              <button onClick={scrollToCheckout} className={goldBtn}>
                এখনই অর্ডার করুন
              </button>
              {showHeroCall && (
                <a
                  href={callTel!}
                  onClick={() => {
                    try {
                      handleTrackedCallClick({
                        phoneNumber: callNorm!.clean,
                        landingPageSlug: SLUG,
                        productSlug: SLUG,
                        productId: product.id,
                        productName: 'Ultra Hot Premium Capsules',
                        buttonLocation: 'hero_phone_button',
                      });
                    } catch { /* ignore */ }
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full font-bold text-base sm:text-lg px-6 py-4 bg-black/40 text-[#d4af37] border-2 border-[#d4af37]/60 backdrop-blur-md hover:bg-[#d4af37]/10 hover:border-[#d4af37] transition-all duration-300 shadow-[0_8px_24px_-8px_rgba(212,175,55,0.4)]"
                  aria-label={`কল করুন ${callNorm!.clean}`}
                >
                  <PhoneCall className="h-5 w-5" />
                  <span>কল করুন {callNorm!.clean}</span>
                </a>
              )}
            </div>

            <div className="flex flex-wrap justify-center md:justify-start items-center gap-2 sm:gap-4 text-[11px] sm:text-xs text-white/60">
              <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5 text-[#d4af37]" /> Cash on Delivery</span>
              <span className="inline-flex items-center gap-1"><Lock className="h-3.5 w-3.5 text-[#d4af37]" /> Private Packaging</span>
              <span className="inline-flex items-center gap-1"><PhoneCall className="h-3.5 w-3.5 text-[#d4af37]" /> Phone Confirmation</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Problem section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h2 className={sectionTitle}>আপনি কি এই সমস্যাগুলো <span className={goldText}>অনুভব করছেন?</span></h2>
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {problems.map((p, i) => (
            <div key={i} className={`${glassCard} p-4 sm:p-5 flex flex-col items-center text-center gap-2`}>
              <p.icon className="h-7 w-7 text-[#d4af37]" />
              <p className="text-sm sm:text-base font-semibold text-white/90 leading-snug">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Premium solution */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
        <h2 className={sectionTitle}>
          <span className={goldText}>Ultra Hot Premium Capsules</span> কেন ব্যবহার করবেন?
        </h2>
        <div className={`${glassCard} mt-8 p-6 sm:p-8`}>
          <p className="text-base sm:text-lg text-white/80 leading-relaxed">
            Ultra Hot Premium Capsules একটি মেনস সাপোর্ট সাপ্লিমেন্ট, যা পুরুষদের দৈনন্দিন এনার্জি, স্ট্যামিনা ও আত্মবিশ্বাস সাপোর্টে সহায়ক হিসেবে ব্যবহার করা যায়।
          </p>
        </div>
      </section>

      {/* 5. Benefits */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h2 className={sectionTitle}>সম্ভাব্য <span className={goldText}>সুবিধা</span></h2>
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {benefits.map((b, i) => (
            <div key={i} className={`${glassCard} p-4 sm:p-5 flex items-start gap-3`}>
              <div className="shrink-0 h-8 w-8 rounded-full bg-gradient-to-br from-[#d4af37] to-[#a07a1f] flex items-center justify-center">
                <Star className="h-4 w-4 text-black" />
              </div>
              <p className="text-sm sm:text-base font-semibold text-white/90 leading-snug">{b}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-xs sm:text-sm text-white/50 italic">
          ফলাফল ব্যক্তি ভেদে ভিন্ন হতে পারে।
        </p>
        <div className="text-center mt-8">
          <button onClick={scrollToCheckout} className={goldBtn}>এখনই অর্ডার করুন</button>
        </div>
      </section>

      {/* 6. Educational */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h2 className={sectionTitle}>শরীরের স্বাভাবিক সাপোর্ট <span className={goldText}>কীভাবে কাজ করে</span></h2>
        <div className={`${glassCard} mt-8 p-4 sm:p-6 grid md:grid-cols-2 gap-6 items-center`}>
          <img
            src={anatomy}
            alt="Body support concept"
            className="w-full rounded-xl bg-white/90 p-2"
            loading="lazy"
            decoding="async"
          />
          <p className="text-sm sm:text-base text-white/80 leading-relaxed">
            এটি শরীরের স্বাভাবিক রক্ত সঞ্চালন, এনার্জি এবং আত্মবিশ্বাস সাপোর্টের ধারণামূলক উপস্থাপনা। ফলাফল ব্যক্তিভেদে ভিন্ন হতে পারে।
          </p>
        </div>
      </section>

      {/* 7. Trust / certificate */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h2 className={sectionTitle}>বিশ্বাসযোগ্য প্রতিষ্ঠানের মাধ্যমে <span className={goldText}>সরবরাহ</span></h2>
        <div className="mt-8 grid md:grid-cols-2 gap-6 items-center">
          <div className={`${glassCard} p-3 sm:p-4`}>
            <img
              src={certificate}
              alt="Registered company certificate"
              className="w-full rounded-xl bg-white"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {trustPoints.map((t, i) => (
              <div key={i} className={`${glassCard} p-3 sm:p-4 flex flex-col items-center text-center gap-2`}>
                <t.icon className="h-6 w-6 text-[#d4af37]" />
                <p className="text-xs sm:text-sm font-semibold text-white/90">{t.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Confidence lifestyle */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h2 className={sectionTitle}>আত্মবিশ্বাস <span className={goldText}>ফিরিয়ে আনুন</span></h2>
        <div className={`${glassCard} mt-8 overflow-hidden`}>
          <img
            src={doctorCouple}
            alt="Confidence lifestyle"
            className="w-full"
            loading="lazy"
            decoding="async"
          />
        </div>
        <p className="mt-4 text-center text-xs sm:text-sm text-white/50 italic">
          লাইফস্টাইল রেফারেন্স ইমেজ। ফলাফল ব্যক্তি ভেদে ভিন্ন হতে পারে।
        </p>
      </section>

      {/* 9. Offer / pricing */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h2 className={sectionTitle}>আজকের <span className={goldText}>Premium Offer</span></h2>
        <div className={`${glassCard} mt-8 p-6 sm:p-8 grid md:grid-cols-2 gap-6 items-center`}>
          <div className="relative">
            <div className="absolute -inset-4 bg-[radial-gradient(ellipse_at_center,_rgba(212,175,55,0.25),_transparent_70%)] blur-2xl" />
            <img
              src={offerCouple}
              alt="Special offer"
              className="relative w-full rounded-2xl"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="space-y-4 text-center md:text-left">
            <p className="text-lg sm:text-xl font-bold text-white">Ultra Hot Premium Capsules</p>
            <div className="flex items-baseline justify-center md:justify-start gap-3">
              <span className="text-4xl sm:text-5xl font-extrabold text-[#ff4757]">৳{Number(product.price).toLocaleString('en-US')}</span>
              {product.compare_price && (
                <span className="text-lg sm:text-xl text-white/40 line-through">
                  ৳{Number(product.compare_price).toLocaleString('en-US')}
                </span>
              )}
            </div>
            <p className="text-sm text-white/70">অর্ডার করতে নিচের ফর্ম পূরণ করুন</p>
            <button onClick={scrollToCheckout} className={goldBtn}>এখনই অর্ডার করুন</button>
          </div>
        </div>
      </section>

      {/* Visual transition into checkout */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        <div className="text-center">
          <h2 className={sectionTitle}>অর্ডার <span className={goldText}>কনফার্ম করুন</span></h2>
          <p className="text-sm text-white/60 mt-2">নিচের ফর্মে তথ্য দিন — ফোনে কনফার্ম করে পণ্য ডেলিভারি করা হবে</p>
        </div>
      </div>

      {/* 10. Same-page checkout (reuses existing logic) */}
      <Suspense
        fallback={
          <div className="py-16 flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#d4af37] border-t-transparent" />
          </div>
        }
      >
        <div className="bg-white text-foreground rounded-t-[2rem] mt-6 shadow-[0_-20px_60px_-10px_rgba(0,0,0,0.5)]">
          <InlineCheckoutSection product={product} />
        </div>
      </Suspense>

      {/* 11. FAQ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h2 className={sectionTitle}>সাধারণ <span className={goldText}>জিজ্ঞাসা</span></h2>
        <div className="mt-8">
          <Accordion type="single" collapsible className="space-y-3">
            {faqs.map((f, i) => (
              <AccordionItem
                key={i}
                value={`f-${i}`}
                className={`${glassCard} px-4 sm:px-5 border-white/10`}
              >
                <AccordionTrigger className="text-left text-sm sm:text-base font-bold text-white hover:no-underline">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-white/75 leading-relaxed">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* 12. Final CTA */}
      <section className="relative overflow-hidden mt-8">
        <img
          src={offerCouple}
          alt=""
          aria-hidden
          className="absolute inset-0 w-full h-full object-cover opacity-30"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/90" />
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center space-y-5">
          <Award className="h-10 w-10 text-[#d4af37] mx-auto" />
          <h2 className="text-2xl sm:text-4xl font-extrabold">
            আত্মবিশ্বাসের শুরু হোক <span className={goldText}>আজ থেকেই</span>
          </h2>
          <p className="text-white/80 text-sm sm:text-base">
            Ultra Hot Premium Capsules অর্ডার করুন এবং নিজের এনার্জি ও আত্মবিশ্বাসকে সাপোর্ট করুন।
          </p>
          <button onClick={scrollToCheckout} className={goldBtn}>এখনই অর্ডার করুন</button>
          <div className="flex flex-wrap justify-center items-center gap-3 sm:gap-4 text-xs text-white/60 pt-2">
            <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-[#d4af37]" /> অরিজিনাল প্রোডাক্ট</span>
            <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5 text-[#d4af37]" /> Cash on Delivery</span>
            <span className="inline-flex items-center gap-1"><Lock className="h-3.5 w-3.5 text-[#d4af37]" /> Private Packaging</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-6 text-center bg-black/50 border-t border-white/10">
        <p className="text-xs text-white/50">© {new Date().getFullYear()} {siteName}. সর্বস্বত্ব সংরক্ষিত।</p>
      </footer>

      {/* Sticky mobile CTA — auto-hides on checkout per existing logic */}
      <LandingCTA price={product.price} comparePrice={product.compare_price} onOrder={scrollToCheckout} />

      {/* WhatsAppFloatingButton rendered globally from App.tsx */}
    </div>
  );
};

export default LuxuryLandingPage;
