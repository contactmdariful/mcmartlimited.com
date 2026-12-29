import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { AlarmClock, ArrowDown, ChevronLeft, ChevronRight, Loader2, MapPin, Phone, ShoppingCart, Star, Truck, UserRound } from 'lucide-react';
import SEOHead from '@/components/common/SEOHead';
import DuplicateOrderWarning from '@/components/common/DuplicateOrderWarning';
import OrderLimitModal from '@/components/common/OrderLimitModal';
import OrderLimitInlineBanner from '@/components/checkout/OrderLimitInlineBanner';
import OtpVerificationModal from '@/components/checkout/OtpVerificationModal';
import PhoneRatingNotice from '@/components/landing/PhoneRatingNotice';
import { useLandingProductBySlug, useLandingSections, type LandingProduct } from '@/hooks/useLandingPage';
import { useLandingCheckout } from '@/hooks/useLandingCheckout';
import { useSiteInfo } from '@/hooks/useSettings';
import { useCallCenterConfig } from '@/hooks/useCallCenterConfig';
import { handleTrackedCallClick, type CallButtonLocation } from '@/lib/callTracking';
import { readLandingCache } from '@/lib/landingCache';
import { getPreviewSections, PREVIEW_RELOAD_MESSAGE } from '@/lib/landingPreview';
import { warmOrderFunction } from '@/lib/orderFunction';
import { trackViewContent } from '@/lib/tracking';
import { trackVisit } from '@/lib/visitorSession';
import {
  formatTaka,
  resolveSplitOfferContent,
  SPLIT_OFFER_SECTION,
  type SplitOfferContent,
  type SplitOfferReview,
} from '@/lib/splitOfferContent';
// Fixed, versioned URL so index.html can preload it before JS runs.
const doctorImg = '/lcp/offer-doctor-v1.webp';
import './SplitOffer.css';

const FALLBACK_HOTLINE = '09644-840035';

interface Props {
  pageSlug: string;
  productSlug: string;
}

/** Desktop: element box at the reference design's coordinates (1536-wide canvas). */
const at = (x: number, y: number, w: number): CSSProperties => ({ '--x': x, '--y': y, '--w': w } as CSSProperties);

/** Keeps one line of admin-edited text inside its shape by shrinking it if needed. */
const Fit = ({ children, className }: { children: ReactNode; className?: string }) => {
  const outer = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const fit = () => {
      i.style.transform = '';
      const room = o.clientWidth;
      const need = i.scrollWidth;
      if (room > 0 && need > room) i.style.transform = `scale(${room / need})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [children]);
  return (
    <span ref={outer} className={`so-fit ${className || ''}`}>
      <span ref={inner} className="so-fit-in">{children}</span>
    </span>
  );
};

const scrollToCheckout = () => {
  const panel = document.getElementById('checkout');
  if (!panel) return;
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (window.matchMedia('(pointer: fine)').matches) {
    window.setTimeout(() => document.getElementById('so-name')?.focus({ preventScroll: true }), 600);
  }
};

const LogoMark = ({ brand }: { brand: string }) => {
  const words = brand.trim().split(/\s+/);
  const mark = (words[0] || 'MC').slice(0, 3).toUpperCase();
  const sub = words.slice(1).join(' ');
  return (
    <svg className="so-logo-mark" viewBox="0 0 104 64" aria-hidden="true">
      <path d="M80 4c16 3 22 16 12 32-10 15-35 26-59 26C12 62 3 53 7 40 11 26 29 13 48 9 33 15 19 26 17 38c-2 11 6 17 20 16 22-1 46-13 54-27 6-10 2-19-11-23Z" fill="#3fb11e" />
      <text x="52" y="35" textAnchor="middle" className="so-logo-mc">{mark}</text>
      {sub && <text x="52" y="47" textAnchor="middle" className="so-logo-sub">{sub}</text>}
    </svg>
  );
};

const LeafShape = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 100 60" aria-hidden="true">
    <path d="M4 56C22 22 54 6 96 4 86 36 56 58 4 56Z" />
    <path d="M4 56C34 40 62 24 96 4" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" />
  </svg>
);

const Reviews = ({ title, reviews }: { title: string; reviews: SplitOfferReview[] }) => {
  const [perPage, setPerPage] = useState(3);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const update = () => setPerPage(window.innerWidth < 640 ? 1 : window.innerWidth < 1024 ? 2 : 3);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  const pages = Math.max(1, reviews.length - perPage + 1);
  useEffect(() => setIndex((i) => Math.min(i, pages - 1)), [pages]);
  const shown = reviews.slice(index, index + perPage);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, true>>({});

  return (
    <section className="so-reviews" aria-label={title}>
      <h2 className="so-rev-title"><i /><span>{title}</span><i /></h2>
      <div className={`so-rev-row${pages > 1 ? '' : ' so-rev-static'}`}>
        {pages > 1 && <button type="button" className="so-rev-arrow" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} aria-label="আগের রিভিউ"><ChevronLeft /></button>}
        <div className="so-rev-cards" style={{ '--per': perPage } as CSSProperties}>
          {shown.map((r, i) => (
            <article className="so-rev-card" key={`${index}-${i}`}>
              {r.photo_url && !brokenPhotos[r.photo_url]
                ? <img className="so-rev-photo" src={r.photo_url} alt={r.name} loading="lazy" onError={() => setBrokenPhotos((b) => ({ ...b, [r.photo_url]: true }))} />
                : <span className="so-rev-photo so-rev-initial" aria-hidden="true">{r.name.trim().charAt(0)}</span>}
              <div className="so-rev-body">
                <span className="so-rev-stars" aria-label={`${r.rating} / 5`}>
                  {Array.from({ length: 5 }, (_, k) => <Star key={k} className={k < r.rating ? 'on' : ''} />)}
                </span>
                <p>“{r.text}”</p>
                <strong>{r.name}</strong>
                {r.location && <span className="so-rev-loc"><MapPin aria-hidden="true" />{r.location}</span>}
              </div>
            </article>
          ))}
        </div>
        {pages > 1 && <button type="button" className="so-rev-arrow" onClick={() => setIndex((i) => Math.min(pages - 1, i + 1))} disabled={index >= pages - 1} aria-label="পরের রিভিউ"><ChevronRight /></button>}
      </div>
      {pages > 1 && (
        <div className="so-rev-dots">
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} type="button" className={i === index ? 'on' : ''} onClick={() => setIndex(i)} aria-label={`রিভিউ পেজ ${i + 1}`} />
          ))}
        </div>
      )}
    </section>
  );
};

const Checkout = ({ product, pageSlug, c }: { product: LandingProduct; pageSlug: string; c: SplitOfferContent }) => {
  const co = useLandingCheckout(product, { landingPageSlug: pageSlug });
  const { form, ratingState, cooldownExpiresAt, isSubmitting } = co;
  const err = form.formState.errors;
  const blocked = isSubmitting || ratingState.status === 'checking' || (cooldownExpiresAt !== null && cooldownExpiresAt > Date.now());

  return (
    <aside id="checkout" className="so-checkout so-abs" style={at(923, 10, 575)} aria-labelledby="so-chk-title">
      <div className="so-chk-card">
        <header className="so-chk-head">
          <h2 id="so-chk-title">
            <Fit className="so-chk-l1">{c.form_title_top}</Fit>
            <Fit className="so-chk-l2">{c.form_title_bottom}</Fit>
          </h2>
        </header>
        <form className="so-chk-body" noValidate onFocus={warmOrderFunction} onSubmit={form.handleSubmit((d) => co.onSubmit(d))}>
          <label className="so-field" data-invalid={err.name ? '' : undefined}>
            <UserRound aria-hidden="true" /><i aria-hidden="true" />
            <span className="sr-only">নাম</span>
            <input id="so-name" autoComplete="name" maxLength={100} placeholder={c.name_placeholder} {...form.register('name')} />
          </label>
          {err.name && <p className="so-error">{err.name.message}</p>}

          <label className="so-field" data-invalid={err.phone ? '' : undefined}>
            <Phone aria-hidden="true" /><i aria-hidden="true" />
            <span className="sr-only">মোবাইল নম্বর</span>
            <input id="so-phone" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={14} placeholder={c.phone_placeholder} {...form.register('phone')} />
          </label>
          {err.phone && <p className="so-error">{err.phone.message}</p>}
          {co.duplicateOrders.length > 0 && !err.phone && <DuplicateOrderWarning duplicates={co.duplicateOrders} />}
          <PhoneRatingNotice state={ratingState} />

          <label className="so-field so-field-area" data-invalid={err.address ? '' : undefined}>
            <MapPin aria-hidden="true" /><i aria-hidden="true" />
            <span className="sr-only">সম্পূর্ণ ঠিকানা</span>
            <textarea
              id="so-address"
              rows={2}
              autoComplete="street-address"
              maxLength={1000}
              placeholder={[c.address_placeholder, c.address_hint].filter(Boolean).join('\n')}
              {...form.register('address')}
            />
          </label>
          {err.address && <p className="so-error">{err.address.message}</p>}

          <div className="so-sum">
            <span className="so-sum-total">{c.subtotal_label} <b>{formatTaka(co.total)}</b></span>
            <i aria-hidden="true" />
            <span className="so-sum-del">
              <Truck aria-hidden="true" />{c.delivery_label}{' '}
              {co.freeShipping ? <b className="so-sum-free">{c.free_label}</b> : <b>{formatTaka(co.shippingCost)}</b>}
            </span>
          </div>

          <OrderLimitInlineBanner expiresAt={cooldownExpiresAt} message={co.cooldownMessage} onExpire={() => co.setCooldownExpiresAt(null)} />

          <button type="submit" className="so-submit" disabled={blocked}>
            {isSubmitting ? <Loader2 className="so-spin" /> : <ShoppingCart />}
            <Fit className="so-submit-text">{isSubmitting ? 'অর্ডার হচ্ছে…' : c.submit_text}</Fit>
          </button>
        </form>
      </div>

      <OrderLimitModal
        open={co.limitModal.open}
        onOpenChange={(o) => co.setLimitModal((s) => ({ ...s, open: o }))}
        type={co.limitModal.type}
        message={co.limitModal.message}
        retrySeconds={co.limitModal.retrySeconds}
      />
      <OtpVerificationModal
        open={co.otpModalOpen}
        autoSend
        phone={co.normalizedPhone}
        onOpenChange={(o) => {
          co.setOtpModalOpen(o);
          if (!o) co.setPendingSubmit(null);
        }}
        onVerified={(token) => {
          co.setOtpVerifiedFor(co.normalizedPhone);
          co.setOtpToken(token || null);
          co.setOtpModalOpen(false);
          const p = co.pendingSubmit;
          co.setPendingSubmit(null);
          if (p) co.onSubmit(p, token || null);
        }}
      />
    </aside>
  );
};

const SplitOfferLandingPage = ({ pageSlug, productSlug }: Props) => {
  const { data: liveProduct, isFetched, isError } = useLandingProductBySlug(productSlug);
  // Answered "no such enabled product" (landing page switched off in admin).
  const switchedOff = isFetched && !isError && !liveProduct;
  // Returning visitors paint instantly from their browser copy; live data
  // replaces it silently. The server re-prices every order anyway.
  const product: LandingProduct | null = switchedOff
    ? null
    : liveProduct ?? readLandingCache<LandingProduct>(productSlug)?.data ?? null;
  const { data: sections } = useLandingSections(product?.id || '');
  const { data: siteInfo } = useSiteInfo();
  const { data: callCfg } = useCallCenterConfig();

  const isPreview = new URLSearchParams(window.location.search).get('preview') === '1';
  const [previewTick, setPreviewTick] = useState(0);
  useEffect(() => {
    if (!isPreview) return;
    const onMsg = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data === PREVIEW_RELOAD_MESSAGE) setPreviewTick((t) => t + 1);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [isPreview]);

  const c = useMemo(() => {
    const staged = isPreview && product ? getPreviewSections(product.id) : null;
    const row = [...(sections || []), ...(staged || [])]
      .filter((s) => s.section_type === SPLIT_OFFER_SECTION && s.is_active !== false)
      .slice(-1)[0];
    return resolveSplitOfferContent(row?.content);
    // previewTick re-reads sessionStorage after an editor "Preview" click
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, product?.id, isPreview, previewTick]);

  const viewFired = useRef('');
  useEffect(() => {
    if (!liveProduct?.id || viewFired.current === liveProduct.id) return;
    viewFired.current = liveProduct.id;
    trackViewContent({ product_id: liveProduct.id, product_name: liveProduct.name_en || '', price: Number(liveProduct.price) || 0 });
    trackVisit({ product_id: liveProduct.id, product_slug: liveProduct.slug, product_name: liveProduct.name_en || '', landing_page_slug: pageSlug });
  }, [liveProduct, pageSlug]);

  // Unknown product, or one that can't take a normal paid order (e.g. a free sample).
  // Landing page switched off / unknown → main funnel, keeping ad params.
  if (switchedOff || (isFetched && !product)) {
    return <Navigate to={{ pathname: '/p/prosta-genix-plus', search: window.location.search }} replace />;
  }
  // A price-0 product can't take a normal paid order.
  if (product && !(Number(product.price) > 0)) {
    return (
      <main className="so-page so-loading" lang="bn">
        <p style={{ textAlign: 'center', padding: 24 }}>
          এই অফারটি এই মুহূর্তে পাওয়া যাচ্ছে না। <a href="/" style={{ textDecoration: 'underline' }}>হোমে যান</a>
        </p>
      </main>
    );
  }
  if (!product) return <div className="so-page so-loading"><Loader2 className="so-spin" /></div>;

  const brand = c.brand_name || siteInfo?.name_en || 'MC Mart Limited';
  const hotline = c.hotline || callCfg?.number || FALLBACK_HOTLINE;
  const tel = `tel:${hotline.replace(/[^\d+]/g, '')}`;
  const price = Number(product.price) || 0;
  const compare = Number(product.compare_price) || 0;
  const showCompare = compare > price;
  const reviews = c.reviews_enabled ? c.reviews.filter((r) => r.is_active) : [];
  const badgeWords = c.offer_badge.trim().split(/\s+/);
  const badgeLast = badgeWords.length > 1 ? badgeWords.pop() : '';
  const theme = {
    '--so-green': c.theme_primary,
    '--so-deep': c.theme_deep,
    '--so-yellow': c.theme_accent,
    '--so-pale': c.theme_pale,
  } as CSSProperties;

  const trackCall = (where: CallButtonLocation) => {
    try {
      handleTrackedCallClick({
        phoneNumber: hotline.replace(/[^+\d]/g, ''),
        landingPageSlug: pageSlug,
        productSlug: product.slug,
        productId: product.id,
        productName: product.name_en,
        buttonLocation: where,
      });
    } catch { /* never block the dialer */ }
  };

  return (
    <main lang="bn" className="so-page" style={theme}>
      <SEOHead
        title={c.seo_title || `${product.name_en} – ${brand}`}
        description={c.seo_description || `${c.headline_top} ${c.headline_bottom} — ${product.name_en}. ${c.offer_price_label} ${formatTaka(price)}.`}
        canonicalPath={`/p/${pageSlug}`}
      />

      <header className="so-header">
        <a className="so-brand" href="/" aria-label={brand}>
          {c.logo_url ? <img src={c.logo_url} alt={brand} /> : <><LogoMark brand={brand} /><i aria-hidden="true" /><span>{brand}</span></>}
        </a>
        <a className="so-hotline" href={tel} onClick={() => trackCall('hero_phone_button')}>
          <span className="so-hotline-icon"><Phone aria-hidden="true" /></span>
          <span>{hotline}</span>
        </a>
      </header>

      <div className="so-band">
        <LeafShape className="so-amb so-amb-1" />
        <LeafShape className="so-amb so-amb-2" />
        <LeafShape className="so-amb so-amb-3" />
        <div className="so-stage">
          <section className="so-hero">
            <span className="so-doctor-wrap">
              <img
                className="so-doctor so-abs"
                style={at(20, 8, 492)}
                src={c.hero_image_url || doctorImg}
                alt={product.name_en}
                width={492}
                height={625}
                fetchPriority="high"
              />
            </span>
            <div className="so-copy">
              <p className="so-pill-yellow so-abs" style={at(510, 33, 338)}><Fit>{c.headline_top}</Fit></p>
              <h1 className="so-h1 so-abs" style={at(440, 93, 455)}><Fit>{c.headline_bottom}</Fit></h1>
              <p className="so-prosta so-abs" style={at(480, 190, 380)}>
                <span className="so-leaf" aria-hidden="true" />
                <Fit>{c.product_title}</Fit>
              </p>
              {c.product_subtitle && <p className="so-pill-green so-abs" style={at(508, 270, 352)}><Fit>{c.product_subtitle}</Fit></p>}
              {(c.tagline || c.tagline_highlight) && (
                <p className="so-tagline so-abs" style={at(483, 340, 429)}><Fit>{[c.tagline, c.tagline_highlight].filter(Boolean).join(' ')}</Fit></p>
              )}
            </div>
          </section>

          <section className="so-offer" aria-label={c.offer_badge || 'অফার'}>
            <div className={`so-offer-card so-abs${showCompare ? '' : ' so-single'}`} style={at(208, 430, 702)}>
              <div className="so-offer-tag">
                <AlarmClock aria-hidden="true" />
                <span>{badgeWords.join(' ')}{badgeLast && <><br /><b>{badgeLast}</b></>}</span>
              </div>
              {showCompare && (
                <div className="so-price-old">
                  <span>{c.regular_price_label}</span>
                  <s>{formatTaka(compare)}</s>
                </div>
              )}
              <div className="so-price-new">
                <span>{c.offer_price_label}</span>
                <strong>{formatTaka(price)}</strong>
              </div>
            </div>
            {product.free_shipping && (c.delivery_text || c.delivery_highlight) && (
              <p className="so-delivery so-abs" style={at(233, 543, 671)}>
                <Truck aria-hidden="true" />
                <Fit>{c.delivery_text} <b>{c.delivery_highlight}</b></Fit>
              </p>
            )}
          </section>

          <button type="button" className="so-mobile-cta" onClick={scrollToCheckout}>
            <ShoppingCart aria-hidden="true" /><span>{c.mobile_cta_text}</span><ArrowDown className="so-cta-arrow" aria-hidden="true" />
          </button>

          <Checkout product={product} pageSlug={pageSlug} c={c} />
        </div>
        <svg className="so-wave" viewBox="0 0 1536 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 34C260 4 520 2 800 24s520 34 736 6V60H0Z" />
        </svg>
      </div>

      {reviews.length > 0 && <Reviews title={c.reviews_title} reviews={reviews} />}

      <footer className="so-footer">
        <LeafShape className="so-amb so-amb-4" />
        <LeafShape className="so-amb so-amb-5" />
        <span>{brand} · <a href={tel} onClick={() => trackCall('footer_call_button')}>{hotline}</a></span>
      </footer>
    </main>
  );
};

export default SplitOfferLandingPage;
