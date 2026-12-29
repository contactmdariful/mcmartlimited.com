import { readLandingCache } from '@/lib/landingCache';
import { Suspense, lazy, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLandingProductBySlug } from '@/hooks/useLandingPage';
import { useSiteInfo } from '@/hooks/useSettings';
import { useCallCenterConfig } from '@/hooks/useCallCenterConfig';
import { telHrefForCall, normalizeCallNumber } from '@/lib/callPhone';
import { handleTrackedCallClick, type CallButtonLocation } from '@/lib/callTracking';
import { trackViewContent } from '@/lib/tracking';
import { trackVisit } from '@/lib/visitorSession';
import SEOHead from '@/components/common/SEOHead';
import LandingCTA from '@/components/landing/LandingCTA';
import LandingOutageCard from '@/components/landing/LandingOutageCard';
import {
  ShieldCheck,
  Truck,
  Lock,
  PhoneCall,
  BadgeCheck,
  HeartPulse,
  Battery,
  Moon,
  Droplet,
  Activity,
  ShoppingCart,
  Timer,
  Check,
  Clock,
  Sparkles,
} from 'lucide-react';

// Page images are WebP (hero 36KB instead of 875KB, promo 78KB instead of
// 1.7MB). The PNG is kept only as the link-preview / structured-data image.
// Hero is served from /public at a fixed, versioned URL so index.html can
// start downloading it before any JavaScript runs (see the preload script).
const heroImg = '/lcp/prosta-hero-v2.webp';
// The offer box further down keeps the previous product photo.
import heroShareImg from '@/assets/prosta/hero.png';
import './ProstaGenixHero.css';

const loadInlineCheckout = () => import('@/components/landing/SimpleCheckoutSection');
const InlineCheckoutSection = lazy(loadInlineCheckout);
if (typeof window !== 'undefined') {
  const idle = (window as any).requestIdleCallback || ((cb: () => void) => setTimeout(cb, 300));
  idle(() => { loadInlineCheckout().catch(() => {}); });
}

// Built-in copy so the page paints instantly; live data replaces it silently.
const DEFAULT_PRODUCT: any = {
  id: '66eb96a5-7952-4b52-a9d2-0c307b7d8f33',
  name_en: 'PROSTA GENIX PLUS',
  slug: 'prosta-genix-plus',
  price: 2000,
  compare_price: 4000,
  free_shipping: true,
  is_active: true,
  is_landing_product: true,
  images: [],
};

const SLUG = 'prosta-genix-plus';
const PRODUCT_NAME = 'PROSTA GENIX PLUS';

// ------ Design tokens (Tailwind arbitrary values kept centralised) ------
const GREEN = '#0f5132';
const GREEN_SOFT = '#e8f3ec';
const GOLD = '#c9a44c';
const RED = '#d92027';

const ctaBtn =
  'inline-flex items-center justify-center rounded-full font-bold text-base sm:text-lg px-8 py-4 bg-[#d92027] text-white shadow-[0_10px_30px_-8px_rgba(217,32,39,0.55)] hover:shadow-[0_14px_40px_-6px_rgba(217,32,39,0.7)] hover:-translate-y-0.5 transition-all duration-300';

const card =
  'bg-white border border-neutral-200/80 rounded-2xl shadow-[0_8px_24px_-14px_rgba(15,81,50,0.25)]';

const sectionTitle =
  'text-2xl sm:text-3xl md:text-4xl font-extrabold text-neutral-900 text-center leading-tight';

const scrollToCheckout = () => {
  const el = document.getElementById('checkout');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const problems = [
  { icon: Battery, text: 'শারীরিক দুর্বলতা ও আত্মবিশ্বাসের অভাব' },
  { icon: Droplet, text: 'ঘন ঘন প্রস্রাবের সমস্যা' },
  { icon: Activity, text: 'প্রস্রাবে অস্বস্তি' },
  { icon: Moon, text: 'রাতের ঘুমের সমস্যা' },
  { icon: HeartPulse, text: 'কর্মক্ষমতা কমে যাওয়া' },
];



const highlights = [
  '৩০টি ক্যাপসুল (প্রতিটি ৫০০ মিগ্রা)',
  '১০০% ভেষজ উপাদান',
  'প্রিমিয়াম ফর্মুলা',
  'নিরাপদ ও মানসম্মত উৎপাদন',
];



const ProstaGenixLandingPage = () => {
  const { data: liveProduct } = useLandingProductBySlug(SLUG);
  const product: any = liveProduct ?? readLandingCache<any>(SLUG)?.data ?? DEFAULT_PRODUCT;
  const { data: siteInfo } = useSiteInfo();
  const { data: callCfg } = useCallCenterConfig();

  const fallbackNumber = '09644-840035';
  const callNorm = callCfg?.number ? normalizeCallNumber(callCfg.number) : normalizeCallNumber(fallbackNumber);
  const callTel = callCfg?.number ? telHrefForCall(callCfg.number) : telHrefForCall(fallbackNumber);
  const showHeroCall = !!(callNorm?.valid && callTel);

  const siteName = siteInfo?.name_en || 'MC Mart Limited';
  const price = product ? Number(product.price) : 2000;
  const comparePrice = product?.compare_price ? Number(product.compare_price) : 4000;

  // Fire Meta ViewContent (browser Pixel + server CAPI, shared event_id) and
  // record the visitor-attribution snapshot once per product load. Guarded so
  // React StrictMode / re-renders don't emit duplicates.
  const viewContentFiredRef = useRef<string>('');
  useEffect(() => {
    if (!product?.id) return;
    if (viewContentFiredRef.current === product.id) return;
    viewContentFiredRef.current = product.id;
    trackViewContent({
      product_id: product.id,
      product_name: product.name_en || PRODUCT_NAME,
      price: Number(product.price) || 0,
      category: (product as any).category_name || undefined,
      brand: (product as any).brand_name || undefined,
    });
    trackVisit({
      product_id: product.id,
      product_slug: product.slug,
      product_name: product.name_en || PRODUCT_NAME,
      landing_page_slug: product.slug,
    });
  }, [product?.id, product?.name_en, product?.price, product?.slug]);

  if (!product) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-neutral-900 mb-2">পণ্যটি পাওয়া যায়নি</h1>
        <p className="text-neutral-500 mb-6">এই পণ্যটি বর্তমানে পাওয়া যাচ্ছে না।</p>
        <Link to="/" className="text-[#0f5132] font-medium hover:underline">হোমে যান →</Link>
      </div>
    );
  }

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: PRODUCT_NAME,
    description:
      'Prosta Genix Plus — প্রাকৃতিক উপাদানে তৈরি পুরুষদের প্রস্টেট, প্রস্রাব ও শক্তি সাপোর্ট সাপ্লিমেন্ট। ৩০টি ক্যাপসুল (৫০০ মিগ্রা)।',
    image: [`${window.location.origin}${heroShareImg}`],
    brand: { '@type': 'Brand', name: siteName },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: price.toString(),
      availability: 'https://schema.org/InStock',
      url: `${window.location.origin}/p/${SLUG}`,
    },
  };


  // Order + call buttons and the offer price card, shared by the hero and the
  // trust section (same look, call clicks tracked per location).
  const renderActions = (location: CallButtonLocation) => (
    <div className="pg-hero-actions w-full">
      <button onClick={scrollToCheckout} className="pg-hero-cta">
        <ShoppingCart aria-hidden="true" />
        <span className="pg-label">অর্ডার করতে এখানে ক্লিক করুন</span>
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
                productName: PRODUCT_NAME,
                buttonLocation: location,
              });
            } catch { /* ignore */ }
          }}
          className="pg-hero-call"
          aria-label={`কল করুন ${callNorm!.clean}`}
        >
          <span className="pg-ring"><PhoneCall aria-hidden="true" /></span>
          <b>{callNorm!.clean}</b>
        </a>
      )}
    </div>
  );
  const renderOffer = () => {

      const off = comparePrice > price ? Math.round(((comparePrice - price) / comparePrice) * 100) : 0;
      return (
        <div className="pg-offer" role="group" aria-label="সীমিত সময়ের বিশেষ অফার">
          <div className="pg-offer-tab">
            <i className="pg-spark pg-spark-l" aria-hidden="true" />
            <Timer aria-hidden="true" />
            <span>সীমিত সময়ের বিশেষ অফার</span>
            <i className="pg-spark pg-spark-r" aria-hidden="true" />
          </div>
          <div className="pg-offer-body">
            {comparePrice > price && (
              <div className="pg-offer-old">
                <span>রেগুলার প্রাইস</span>
                <s>৳{comparePrice.toLocaleString('en-US')}</s>
              </div>
            )}
            <div className="pg-offer-now">
              <span className="pg-offer-now-tag">এখন মাত্র</span>
              <b>৳{price.toLocaleString('en-US')}</b>
            </div>
            {off > 0 && (
              <div className="pg-offer-badge" aria-label={`${off}% ছাড়`}>
                <i className="pg-spark pg-spark-badge" aria-hidden="true" />
                <span>{off}%<br />OFF</span>
              </div>
            )}
          </div>
        </div>
      );
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <SEOHead
        title={`${PRODUCT_NAME} — পুরুষদের প্রস্টেট ও শক্তি সাপোর্ট | ${siteName}`}
        description="Prosta Genix Plus — প্রাকৃতিক উপাদানে তৈরি পুরুষদের প্রস্টেট, প্রস্রাব ও শক্তি সাপোর্ট ক্যাপসুল। ৩০টি ক্যাপসুল, প্রিমিয়াম ফর্মুলা। বিশেষ অফার ৳2,000। ক্যাশ অন ডেলিভারি।"
        canonicalPath={`/p/${SLUG}`}
        ogImage={`https://mcmartlimited.com${heroShareImg}`}
        jsonLd={productJsonLd}
      />

      {/* 0. Top offer bar */}
      <div className="bg-[#0f5132] text-white text-center text-xs sm:text-sm font-bold py-2 px-3 tracking-wide">
        ৫০% অফার চলছে · স্টক সীমিত · ক্যাশ অন ডেলিভারি
      </div>

      {/* 1. HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#f7faf7] to-white">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,_rgba(15,81,50,0.08),_transparent_60%)]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 grid md:grid-cols-2 gap-8 md:gap-12 items-center relative">
          {/* Right image on desktop, first on mobile */}
          <div className="order-1 md:order-2 relative">
            <div className="absolute -top-4 left-4 z-10">
              <span className="inline-block bg-[#d92027] text-white text-xs font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-full shadow-md">
                50% OFF
              </span>
            </div>
            <div className="absolute -top-4 right-4 z-10">
              <span className="inline-flex items-center gap-1 bg-[#c9a44c] text-white text-[11px] font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-full shadow-md">
                <Sparkles className="h-3 w-3" /> Premium
              </span>
            </div>
            <div className={`${card} relative overflow-hidden p-4 sm:p-6`}>
              <img
                src={heroImg}
                alt={PRODUCT_NAME}
                width={800}
                height={800}
                className="w-full h-auto max-w-md mx-auto rounded-xl"
                fetchPriority="high"
                decoding="async"
              />
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] sm:text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1"><BadgeCheck className="h-3.5 w-3.5 text-[#0f5132]" /> অরিজিনাল</span>
                <span className="text-neutral-300">•</span>
                <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5 text-[#0f5132]" /> Cash on Delivery</span>
                <span className="text-neutral-300">•</span>
                <span className="inline-flex items-center gap-1"><Lock className="h-3.5 w-3.5 text-[#0f5132]" /> Private Packaging</span>
              </div>
            </div>
          </div>

          <div className="order-2 md:order-1 space-y-5 flex flex-col items-center text-center md:items-start md:text-left">
            <h1 className="text-3xl sm:text-4xl md:text-[2.75rem] font-extrabold leading-[1.15] text-neutral-900">
              <span className="text-[#0f5132]">শারীরিক দুর্বলতা</span> ও প্রস্রাবের সমস্যার প্রাকৃতিক সমাধান!
            </h1>
            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-xl">
              ভেষজ উপাদানে তৈরি <b className="text-neutral-900">Prosta Genix Plus</b> — শক্তি, স্ট্যামিনা ও প্রস্টেট স্বাস্থ্যের যত্নে।
            </p>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm sm:text-[15px] text-neutral-800 w-full max-w-xl">
              {highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="h-5 w-5 text-[#0f5132] shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>

            {renderActions('hero_phone_button')}

            {renderOffer()}

          </div>
        </div>
      </section>

      {/* 2. PROBLEMS */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <h2 className={sectionTitle}>আপনি কি নিচের সমস্যাগুলোতে <span className="text-[#0f5132]">ভুগছেন?</span></h2>
        {/* Phones: one compact row per problem (icon left, text right). md+: unchanged cards. */}
        <div className="mt-8 md:mt-10 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-2.5 md:gap-4">
          {problems.map((p, i) => (
            <div key={i} className={`${card} px-4 py-3 flex flex-row items-center text-left gap-3.5 md:p-5 md:flex-col md:text-center md:gap-3`}>
              <div className="h-10 w-10 md:h-12 md:w-12 shrink-0 rounded-full bg-[#e8f3ec] flex items-center justify-center">
                <p.icon className="h-5 w-5 md:h-6 md:w-6 text-[#0f5132]" />
              </div>
              <p className="text-[15px] font-semibold text-neutral-800 leading-snug">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. HOW TO USE — one highlighted instruction card */}
      <section className="bg-[#f7faf7]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <h2 className={`${sectionTitle} text-center`}>সেবনের <span className="text-[#0f5132]">নিয়ম</span></h2>
          <div className="pg-usage mt-7 sm:mt-9">
            <div className="pg-usage-icon" aria-hidden="true"><Clock /></div>
            <p className="pg-usage-text">
              প্রতিরাতে <mark>খাবারের ১৫-২০ মিনিট পর</mark> <mark>একটি ক্যাপসুল</mark> গ্রহণ করুন।
              <span>নিয়মিত ব্যবহারে ভালো ফলাফল পাওয়ার জন্য <b>ধারাবাহিকতা বজায় রাখুন।</b></span>
            </p>
          </div>
        </div>
      </section>

      {/* 6. TRUST */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <h2 className={sectionTitle}>কেন গ্রাহকরা আমাদের <span className="text-[#0f5132]">বিশ্বাস করেন?</span></h2>
        <div className="mt-10 grid md:grid-cols-2 gap-8 items-center">
          <div className={`${card} overflow-hidden`}>
            <img
              src={heroImg}
              alt={PRODUCT_NAME}
              width={800}
              height={800}
              className="w-full h-auto object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="flex flex-col items-center md:items-start gap-5">
            {renderOffer()}
            {renderActions('trust_phone_button')}
          </div>
        </div>
      </section>

      {/* 9. Same-page checkout (reuses existing secure flow + tracking) */}
      <Suspense
        fallback={<div className="min-h-[600px] bg-white" />}
      >
        <InlineCheckoutSection product={product} />
      </Suspense>

      {/* 10. Final CTA */}
      <section className="bg-[#0f5132] text-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center space-y-5">
          <ShieldCheck className="h-10 w-10 text-[#c9a44c] mx-auto" />
          <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
            আপনার সুস্থ জীবন শুরু হোক <span className="text-[#c9a44c]">আজ থেকেই</span>
          </h2>
          <p className="text-white/85 text-sm sm:text-base">
            {PRODUCT_NAME} অর্ডার করুন এবং প্রস্টেট স্বাস্থ্য ও শক্তি সাপোর্টে প্রাকৃতিক সহায়তা নিন।
          </p>
          <button onClick={scrollToCheckout} className={ctaBtn}>এখনই অর্ডার করুন — ৳{price.toLocaleString('en-US')}</button>
          <div className="flex flex-wrap justify-center items-center gap-3 sm:gap-5 text-xs sm:text-sm text-white/80 pt-2">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#c9a44c]" /> অরিজিনাল প্রোডাক্ট</span>
            <span className="inline-flex items-center gap-1.5"><Truck className="h-4 w-4 text-[#c9a44c]" /> Cash on Delivery</span>
            <span className="inline-flex items-center gap-1.5"><Lock className="h-4 w-4 text-[#c9a44c]" /> Private Packaging</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-6 text-center bg-neutral-50 border-t border-neutral-200">
        <p className="text-xs text-neutral-500">© {new Date().getFullYear()} {siteName}. সর্বস্বত্ব সংরক্ষিত।</p>
      </footer>

      {/* Sticky mobile CTA */}
      <LandingCTA price={price} comparePrice={comparePrice} onOrder={scrollToCheckout} />
    </div>
  );
};

export default ProstaGenixLandingPage;
