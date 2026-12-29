import type { ShippingZone, ShippingRates } from '@/types/database';

export const DEFAULT_SHIPPING_RATES: ShippingRates = {
  inside_dhaka: 60,
  outside_dhaka: 120,
};

/**
 * Resolve shipping cost using nullish coalescing so that a saved value of `0`
 * (free shipping) is honored. Avoid `||` which would treat 0 as falsy.
 */
export const resolveShippingCost = (
  rates: ShippingRates | null | undefined,
  zone: ShippingZone | null | undefined,
  freeShipping = false,
): number => {
  if (freeShipping) return 0;
  if (!zone) return 0;
  const value = rates?.[zone];
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, value);
  return DEFAULT_SHIPPING_RATES[zone];
};

export const getZoneRate = (
  rates: ShippingRates | null | undefined,
  zone: ShippingZone,
): number => {
  const v = rates?.[zone];
  if (typeof v === 'number' && Number.isFinite(v)) return Math.max(0, v);
  return DEFAULT_SHIPPING_RATES[zone];
};
