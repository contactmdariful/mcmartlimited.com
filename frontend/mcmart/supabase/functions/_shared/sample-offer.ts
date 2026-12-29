export const SAMPLE_SLUG = 'prosta-genix-plus-free-sample';
export const SAMPLE_PRODUCT_ID = '9250fb42-6ff1-44d6-bf46-25f1bb27c703';
export const SAMPLE_NAME = 'PROSTA GENIX PLUS Sample';

export function sampleQuote(product: { slug: string; price: number; is_active: boolean; is_landing_product: boolean; metadata: unknown }) {
  const meta = product.metadata as Record<string, unknown> | null;
  const rate = meta?.delivery_charge;
  if (product.slug !== SAMPLE_SLUG || !product.is_active || !product.is_landing_product || Number(product.price) !== 0 || meta?.offer_type !== 'FREE_SAMPLE' || meta.delivery_scope !== 'nationwide') {
    throw new Error('Sample offer is unavailable. Please contact the call center.');
  }
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0) {
    throw new Error('Sample delivery charge is not configured. Please contact the call center.');
  }
  return { subtotal: 0, shipping_cost: rate, total: rate };
}

export function isSampleOrder(metadata: unknown): boolean {
  return !!metadata && typeof metadata === 'object' && (metadata as Record<string, unknown>).offer_type === 'FREE_SAMPLE';
}

export function sampleEligibilityError(advanceRequired: boolean): string | null {
  return advanceRequired ? 'এই স্যাম্পল অফারে অগ্রিম পেমেন্ট নেওয়া হয় না। আপনার ডেলিভারি যাচাইয়ের জন্য কল সেন্টারে যোগাযোগ করুন।' : null;
}