import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useParams, useSearchParams, Navigate } from 'react-router-dom';
import { useLandingProductBySlug, useLandingSections } from '@/hooks/useLandingPage';
import { useSiteInfo } from '@/hooks/useSettings';
import SEOHead from '@/components/common/SEOHead';
import HeroSection from '@/components/landing/HeroSection';
import LandingCTA from '@/components/landing/LandingCTA';
import { Loader2 } from 'lucide-react';

import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { getPreviewSections, PREVIEW_RELOAD_MESSAGE } from '@/lib/landingPreview';
import { trackViewContent } from '@/lib/tracking';
import { trackVisit } from '@/lib/visitorSession';

const BenefitsSection = lazy(() => import('@/components/landing/BenefitsSection'));
const FeaturesSection = lazy(() => import('@/components/landing/FeaturesSection'));
const FAQSection = lazy(() => import('@/components/landing/FAQSection'));
const PricingSection = lazy(() => import('@/components/landing/PricingSection'));
const ReviewsSection = lazy(() => import('@/components/landing/ReviewsSection'));
const ProblemsSection = lazy(() => import('@/components/landing/ProblemsSection'));
const SolutionSection = lazy(() => import('@/components/landing/SolutionSection'));
const TrustSection = lazy(() => import('@/components/landing/TrustSection'));
const OfferSection = lazy(() => import('@/components/landing/OfferSection'));
const UsageSection = lazy(() => import('@/components/landing/UsageSection'));
const WarningSection = lazy(() => import('@/components/landing/WarningSection'));
const EducationalSection = lazy(() => import('@/components/landing/EducationalSection'));
const CertificatesSection = lazy(() => import('@/components/landing/CertificatesSection'));
const InlineCheckoutSection = lazy(() => import('@/components/landing/InlineCheckoutSection'));
import NoticeBar from '@/components/landing/NoticeBar';
import LandingOutageCard from '@/components/landing/LandingOutageCard';
import LuxuryLandingPage from './LuxuryLandingPage';
import FreeSampleLandingPage from './FreeSampleLandingPage';
import { usesSplitOfferDesign } from '@/lib/splitOfferContent';
import ProstaGenixLandingPage from './ProstaGenixLandingPage';


// Offer design: own chunk, so the classic / luxury pages don't download it.
const SplitOfferLandingPage = lazy(() => import('./SplitOfferLandingPage'));

const LUXURY_SLUGS = new Set(['ultra-hot-premium-capsules']);

// Main funnel. A /p/<slug> link whose product is missing or has
// "Landing Page Enabled" switched off in admin redirects here, so old ad
// links and Meta cached URLs never land on a dead page.
const CANONICAL_SLUG = 'prosta-genix-plus';

const LandingPage = ({ slug: slugProp }: { slug?: string } = {}) => {
  const { slug: slugParam } = useParams<{ slug: string }>();
  const slug = slugProp || slugParam;
  if (slug === 'prosta-genix-plus-free-sample') return <FreeSampleLandingPage />;
  // Classic PROSTA GENIX PLUS page (main funnel).
  if (slug === CANONICAL_SLUG) return <ProstaGenixLandingPage />;
  // Separate landing products built on the new offer design.
  if (slug && usesSplitOfferDesign(slug)) {
    return (
      <Suspense fallback={<div className="min-h-screen" style={{ background: '#f4f9e9' }} />}>
        <SplitOfferLandingPage pageSlug={slug} productSlug={slug} />
      </Suspense>
    );
  }
  // Every landing-enabled product opens at its own link; which one the
  // homepage shows is chosen in Admin → Landing Pages ("Show on Homepage").
  if (slug && LUXURY_SLUGS.has(slug)) {
    return <LuxuryLandingPage />;
  }
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === '1';
  const { data: product, isLoading, error: productError, refetch: refetchProduct } = useLandingProductBySlug(slug || '');
  const { data: dbSections } = useLandingSections(product?.id || '');
  const { data: siteInfo } = useSiteInfo();
  const [previewTick, setPreviewTick] = useState(0);
  const viewContentFiredRef = useRef<string>('');

  // Fire ViewContent (Meta + GA4 + TikTok) once per product load.
  useEffect(() => {
    if (!product?.id) return;
    if (viewContentFiredRef.current === product.id) return;
    viewContentFiredRef.current = product.id;
    trackViewContent({
      product_id: product.id,
      product_name: product.name_en || '',
      price: Number(product.price) || 0,
      category: (product as any).category_name || undefined,
      brand: (product as any).brand_name || undefined,
    });
    trackVisit({
      product_id: product.id,
      product_slug: product.slug,
      product_name: product.name_en || '',
      landing_page_slug: product.slug,
    });
  }, [product?.id]);

  const siteName = siteInfo?.name_en || 'MC Mart Limited';

  // Allow reload via postMessage from the admin editor
  useEffect(() => {
    if (!isPreview) return;
    const onMsg = (e: MessageEvent) => {
      // Only the admin editor on this same site may trigger a preview reload.
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      if (e.data === PREVIEW_RELOAD_MESSAGE) setPreviewTick((t) => t + 1);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [isPreview]);

  // Merge preview overrides (sessionStorage) on top of DB sections when ?preview=1
  const sections = (() => {
    if (!isPreview || !product?.id) return dbSections;
    const overrides = getPreviewSections(product.id);
    if (!overrides || overrides.length === 0) return dbSections;
    const byType = new Map<string, any>();
    (dbSections || []).forEach((s) => byType.set(s.section_type, s));
    overrides.forEach((s, idx) => {
      byType.set(s.section_type, {
        id: `preview-${s.section_type}-${previewTick}-${idx}`,
        product_id: product.id,
        section_type: s.section_type,
        title: s.title,
        content: s.content,
        sort_order: s.sort_order,
        is_active: s.is_active,
      });
    });
    return Array.from(byType.values()).filter((s) => s.is_active);
  })();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (productError) {
    return <LandingOutageCard onRetry={() => refetchProduct()} variant="light" error={productError} />;
  }

  // Unknown slug or landing page switched off → main funnel (keeps ad params).
  if (!product && slug !== CANONICAL_SLUG) {
    return <Navigate to={{ pathname: `/p/${CANONICAL_SLUG}`, search: window.location.search }} replace />;
  }
  if (!product) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <span className="text-6xl mb-4">🌿</span>
        <h1 className="text-2xl font-bold text-foreground mb-2">পণ্যটি পাওয়া যায়নি</h1>
        <p className="text-muted-foreground mb-6">এই পণ্যটি বর্তমানে পাওয়া যাচ্ছে না।</p>
        <Link to="/" className="text-primary font-medium hover:underline">হোমে যান →</Link>
      </div>
    );
  }

  const handleOrder = () => {
    const el = document.getElementById('checkout');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const heroSection = sections?.find(s => s.section_type === 'hero');
  const ctaSection = sections?.find(s => s.section_type === 'cta');
  const noticeSection = sections?.find(s => s.section_type === 'notice');
  const sortedSections = sections?.filter(s => !['hero', 'cta', 'notice'].includes(s.section_type)).sort((a, b) => a.sort_order - b.sort_order) || [];

  // CTA values (override-aware)
  const ctaHeadline = (ctaSection?.content as any)?.headline || 'আর দেরি কেন?';
  const ctaSubHeadline = (ctaSection?.content as any)?.sub_headline || 'এখনই অর্ডার করুন, আজই পেয়ে যান!';
  const ctaButtonText = (ctaSection?.content as any)?.button_text || 'অর্ডার করুন';
  const showCta = ctaSection ? ctaSection.is_active : true;

  // Mid-page CTA button shown after key sections to boost conversions
  const midCtaTypes = new Set(['benefits', 'trust', 'offer', 'faq']);
  const InlineCTA = () => (
    <div className="py-8 bg-background text-center">
      <button
        onClick={handleOrder}
        className="inline-flex items-center justify-center h-14 px-10 rounded-full bg-destructive text-destructive-foreground font-bold text-lg shadow-md hover:opacity-95 transition"
      >
        এখনই অর্ডার করুন — ৳{product.price}
      </button>
    </div>
  );

  const renderSection = (section: any) => {
    switch (section.section_type) {
      case 'benefits':
        return <BenefitsSection key={section.id} section={section} />;
      case 'features':
        return <FeaturesSection key={section.id} section={section} />;
      case 'faq':
        return <FAQSection key={section.id} section={section} />;
      case 'pricing':
        return <PricingSection key={section.id} section={section} product={product} onOrder={handleOrder} />;
      case 'reviews':
        return <ReviewsSection key={section.id} section={section} productId={product.id} />;
      case 'problems':
        return <ProblemsSection key={section.id} section={section} />;
      case 'solution':
        return <SolutionSection key={section.id} section={section} />;
      case 'trust':
        return <TrustSection key={section.id} section={section} />;
      case 'offer':
        return <OfferSection key={section.id} section={section} product={product} onOrder={handleOrder} />;
      case 'usage':
        return <UsageSection key={section.id} section={section} />;
      case 'warning':
        return <WarningSection key={section.id} section={section} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={`${product.name_en} - ${siteName}`}
        description={product.description_en?.slice(0, 160) || `${product.name_en} - কিনুন ${siteName} থেকে`}
        canonicalPath={`/p/${product.slug}`}
        ogImage={
          product.slug?.startsWith('ultra-hot')
            ? 'https://mcmartlimited.com/og-image-ultra-hot-v2.jpg'
            : ((product as any).featured_image || 'https://mcmartlimited.com/og-image-v2.jpg')
        }
      />

      {/* Top notice bar */}
      {noticeSection?.is_active && (
        <NoticeBar text={(noticeSection.content as any)?.text || noticeSection.title || ''} />
      )}

      {/* Hero */}
      <HeroSection product={product} section={heroSection} onOrder={handleOrder} />

      {/* Dynamic sections with mid-page CTAs + injected static sections */}
      <Suspense fallback={null}>
        {sortedSections.length > 0 ? (
          sortedSections.map((section) => (
            <div key={section.id}>
              {renderSection(section)}
              {section.section_type === 'solution' && <EducationalSection />}
              {section.section_type === 'trust' && <CertificatesSection />}
              {midCtaTypes.has(section.section_type) && <InlineCTA />}
            </div>
          ))
        ) : (
          /* Default sections when none configured */
          <>
            <BenefitsSection section={{ id: 'default-benefits', product_id: product.id, section_type: 'benefits', title: 'কেন বেছে নিবেন?', content: {}, sort_order: 1, is_active: true }} />
            <EducationalSection />
            <CertificatesSection />
            <PricingSection product={product} section={{ id: 'default-pricing', product_id: product.id, section_type: 'pricing', title: 'এখনই অর্ডার করুন', content: { highlights: ['100% অরিজিনাল পণ্য', 'ক্যাশ অন ডেলিভারি', 'দ্রুত ডেলিভারি'] }, sort_order: 2, is_active: true }} onOrder={handleOrder} />
          </>
        )}
      </Suspense>

      {/* Inline same-page checkout (lazy-loaded — only fetches when user scrolls near it) */}
      <Suspense
        fallback={
          <div className="py-16 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        }
      >
        <InlineCheckoutSection product={product} />
      </Suspense>

      {/* Final CTA section */}
      {showCta && (
        <section className="py-16 bg-primary text-primary-foreground text-center">
          <div className="landing-container space-y-4">
            <h2 className="text-2xl md:text-3xl font-bold">{ctaHeadline}</h2>
            <p className="text-primary-foreground/80 text-lg">{ctaSubHeadline}</p>
            <button
              onClick={handleOrder}
              className="inline-flex items-center h-14 px-10 rounded-full bg-background text-primary font-bold text-lg hover:bg-background/90 transition-colors shadow-lg"
            >
              {ctaButtonText} — ৳{product.price}
            </button>
          </div>
        </section>
      )}

      {/* Simple footer */}
      <footer className="py-8 bg-card border-t border-border text-center">
        <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} {siteName}. সর্বস্বত্ব সংরক্ষিত।</p>
      </footer>

      {/* Sticky mobile CTA */}
      <LandingCTA price={product.price} comparePrice={product.compare_price} onOrder={handleOrder} />

      {/* Note: WhatsAppFloatingButton is rendered globally from App.tsx — no duplicate here */}
    </div>
  );
};

export default LandingPage;
