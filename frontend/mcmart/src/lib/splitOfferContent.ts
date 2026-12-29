/**
 * Two-column "split offer" landing page — content model.
 *
 * Every visible text, image and review on the page is stored as ONE
 * landing_page_sections row (section_type = 'split_offer') for the product,
 * and edited from Admin → Landing Pages → Edit Content.
 * Prices and free delivery always come from the product itself.
 */

export const SPLIT_OFFER_SECTION = 'split_offer';

/**
 * Landing products that use this design. Each is its OWN product (own row in
 * Admin → Landing Pages, own "Landing Page Enabled" / "Show on Homepage"
 * switches, own link /p/<slug>) — e.g. "PROSTA GENIX PLUS Offer" sells
 * PROSTA GENIX PLUS (metadata.landing_variant_of) while the classic PROSTA
 * page at /p/prosta-genix-plus stays exactly as it was.
 */
export const SPLIT_OFFER_PRODUCTS: readonly string[] = ['prosta-genix-plus-offer'];

export const usesSplitOfferDesign = (productSlug?: string | null): boolean =>
  !!productSlug && SPLIT_OFFER_PRODUCTS.includes(productSlug);

export interface SplitOfferReview {
  name: string;
  location: string;
  text: string;
  rating: number;
  photo_url: string;
  /** Hidden reviews stay in admin but are not shown on the page. */
  is_active: boolean;
}

export interface SplitOfferContent {
  brand_name: string;
  logo_url: string;
  hotline: string;
  headline_top: string;
  headline_bottom: string;
  product_title: string;
  product_subtitle: string;
  tagline: string;
  tagline_highlight: string;
  hero_image_url: string;
  offer_badge: string;
  regular_price_label: string;
  offer_price_label: string;
  delivery_text: string;
  delivery_highlight: string;
  mobile_cta_text: string;
  reviews_enabled: boolean;
  reviews_title: string;
  reviews: SplitOfferReview[];
  form_title_top: string;
  form_title_bottom: string;
  name_placeholder: string;
  phone_placeholder: string;
  address_placeholder: string;
  address_hint: string;
  subtotal_label: string;
  delivery_label: string;
  free_label: string;
  submit_text: string;
  theme_primary: string;
  theme_deep: string;
  theme_accent: string;
  theme_pale: string;
  seo_title: string;
  seo_description: string;
}

export const SPLIT_OFFER_DEFAULTS: SplitOfferContent = {
  brand_name: '',
  logo_url: '',
  hotline: '',
  headline_top: 'আমার জীবনের',
  headline_bottom: 'শ্রেষ্ঠ আবিষ্কার',
  product_title: 'PROSTA',
  product_subtitle: 'GENIX PLUS',
  tagline: 'সুখী সম্পর্কের গোপন রহস্য!',
  tagline_highlight: '',
  hero_image_url: '',
  offer_badge: 'সীমিত সময়ের অফার!',
  regular_price_label: 'রেগুলার প্রাইস',
  offer_price_label: 'এখন মাত্র',
  delivery_text: 'সারা বাংলাদেশে ডেলিভারি চার্জ',
  delivery_highlight: 'সম্পূর্ণ ফ্রি!',
  mobile_cta_text: 'এখনই অর্ডার করুন',
  reviews_enabled: true,
  reviews_title: 'আমাদের সম্মানিত গ্রাহকদের মতামত',
  // Intentionally empty: reviews are real customer feedback entered by the
  // admin, never invented defaults. The section hides while the list is empty.
  reviews: [],
  form_title_top: 'অর্ডার করতে নিচের ফর্মটি পূরণ করে',
  form_title_bottom: 'অর্ডার নিশ্চিত করুন',
  name_placeholder: 'আপনার নাম লিখুন',
  phone_placeholder: 'আপনার মোবাইল নম্বর লিখুন',
  address_placeholder: 'আপনার সম্পূর্ণ ঠিকানা লিখুন',
  address_hint: '(জেলা, থানা, পোস্ট কোডসহ)',
  subtotal_label: 'মোট:',
  delivery_label: 'ডেলিভারি চার্জ:',
  free_label: 'ফ্রি',
  submit_text: 'অর্ডার নিশ্চিত করুন',
  theme_primary: '#08752b',
  theme_deep: '#06451d',
  theme_accent: '#f5d900',
  theme_pale: '#f4f9e9',
  seo_title: '',
  seo_description: '',
};

const str = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback);

const cleanReview = (raw: unknown): SplitOfferReview | null => {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const text = str(r.text, '').trim();
  const name = str(r.name, '').trim();
  if (!text || !name) return null;
  const rating = Math.round(Number(r.rating));
  return {
    name,
    text,
    location: str(r.location, '').trim(),
    photo_url: str(r.photo_url, '').trim(),
    rating: Number.isFinite(rating) ? Math.min(5, Math.max(1, rating)) : 5,
    is_active: r.is_active !== false,
  };
};

/** Merge a stored row's content over the defaults, dropping anything malformed. */
export function resolveSplitOfferContent(raw: unknown): SplitOfferContent {
  const c = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out = { ...SPLIT_OFFER_DEFAULTS };
  (Object.keys(SPLIT_OFFER_DEFAULTS) as (keyof SplitOfferContent)[]).forEach((key) => {
    const def = SPLIT_OFFER_DEFAULTS[key];
    if (typeof def === 'string') (out as Record<string, unknown>)[key] = str(c[key], def);
  });
  // colours must be real hex values; anything else falls back to the design palette
  (['theme_primary', 'theme_deep', 'theme_accent', 'theme_pale'] as const).forEach((k) => {
    if (!/^#[0-9a-f]{6}$/i.test(out[k])) out[k] = SPLIT_OFFER_DEFAULTS[k];
  });
  out.reviews_enabled = typeof c.reviews_enabled === 'boolean' ? c.reviews_enabled : true;
  out.reviews = Array.isArray(c.reviews)
    ? (c.reviews.map(cleanReview).filter(Boolean) as SplitOfferReview[]).slice(0, 12)
    : [];
  return out;
}

export const formatTaka = (n: number) => `৳${Math.round(Number(n) || 0).toLocaleString('en-US')}`;
