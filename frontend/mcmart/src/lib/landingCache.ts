/**
 * Tiny localStorage cache for landing payloads.
 *
 * Keys:
 *  - landing_product_<slug>          → single product
 *  - landing_product___homepage__    → homepage product (single)
 *  - landing_sections_<product_id>   → sections array for one product
 *
 * Rules:
 *  - TTL: 5 minutes (data is "fresh" if younger).
 *  - Stale entries are still returned for last-resort rendering during outages.
 *  - Never cache null / empty payloads.
 */

const TTL_MS = 5 * 60 * 1000;
const PRODUCT_PREFIX = 'landing_product_';
const SECTIONS_PREFIX = 'landing_sections_';
export const HOMEPAGE_KEY = '__homepage__';

interface Envelope<T> {
  v: 1;
  savedAt: number;
  data: T;
}

const isBrowser = () => typeof window !== 'undefined' && !!window.localStorage;
const productKey = (slugOrHomepage: string) => `${PRODUCT_PREFIX}${slugOrHomepage}`;
const sectionsKey = (productId: string) => `${SECTIONS_PREFIX}${productId}`;

function readKey<T>(fullKey: string): { data: T; savedAt: number; ageMs: number; fresh: boolean } | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(fullKey);
    if (!raw) return null;
    const env = JSON.parse(raw) as Envelope<T>;
    if (!env || env.v !== 1 || env.data === undefined || env.data === null) return null;
    const ageMs = Date.now() - env.savedAt;
    return { data: env.data, savedAt: env.savedAt, ageMs, fresh: ageMs < TTL_MS };
  } catch {
    return null;
  }
}

function writeKey<T>(fullKey: string, data: T | null | undefined): void {
  if (!isBrowser()) return;
  if (data === null || data === undefined) return;
  if (Array.isArray(data) && data.length === 0) return;
  try {
    const env: Envelope<T> = { v: 1, savedAt: Date.now(), data };
    window.localStorage.setItem(fullKey, JSON.stringify(env));
  } catch {
    /* quota / serialization — silent */
  }
}

// Product cache (slug or HOMEPAGE_KEY)
export const readLandingCache = <T = unknown>(slugOrHomepage: string) =>
  readKey<T>(productKey(slugOrHomepage));
export const writeLandingCache = <T,>(slugOrHomepage: string, data: T | null | undefined) =>
  writeKey<T>(productKey(slugOrHomepage), data);

// Sections cache
export const readLandingSectionsCache = <T = unknown>(productId: string) =>
  readKey<T>(sectionsKey(productId));
export const writeLandingSectionsCache = <T,>(productId: string, data: T | null | undefined) =>
  writeKey<T>(sectionsKey(productId), data);

export function clearLandingCache(slugOrHomepage?: string): void {
  if (!isBrowser()) return;
  try {
    if (slugOrHomepage) {
      window.localStorage.removeItem(productKey(slugOrHomepage));
      return;
    }
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && (k.startsWith(PRODUCT_PREFIX) || k.startsWith(SECTIONS_PREFIX))) toRemove.push(k);
    }
    toRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

export const LANDING_CACHE_TTL_MS = TTL_MS;
