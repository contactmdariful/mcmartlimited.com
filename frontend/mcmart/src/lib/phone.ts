// Centralized phone normalization for BD numbers.
// Handles inputs like: "01XXXXXXXXX", "+8801XXXXXXXXX", "8801XXXXXXXXX", "1XXXXXXXXX"
//
// Phase 1 secure-checkout: this is the SINGLE source of truth used by checkout
// submit, OTP modal, rating check, and the new create-order-secure edge call.
// Server-side normalization in edge functions intentionally mirrors this exact
// algorithm so client and server always produce the same canonical 8801XXXXXXXX.

const digits = (v: string) => v.replace(/[^0-9]/g, '');

/** Strict canonical BD mobile pattern: 8801[3-9]XXXXXXXX (13 digits). */
export const NORMALIZED_BD_PHONE_REGEX = /^8801[3-9]\d{8}$/;

/** International format without "+" — for wa.me links, OTP, orders, etc. */
export const toIntlDigits = (raw?: string | null): string => {
  if (!raw) return '';
  const d = digits(raw);
  if (!d) return '';
  if (d.startsWith('880')) return d;
  if (d.startsWith('0')) return '880' + d.substring(1);
  if (d.length === 10) return '880' + d; // e.g. 1XXXXXXXXX
  return d;
};

/**
 * Strict canonical normalizer. Returns "" when input cannot be normalized to
 * a valid BD mobile (8801[3-9]XXXXXXXX). Use this for server-bound payloads
 * so we never store "junk" phones.
 */
export const normalizeBDPhone = (raw?: string | null): string => {
  const intl = toIntlDigits(raw);
  return NORMALIZED_BD_PHONE_REGEX.test(intl) ? intl : '';
};

/** Local display format starting with "0". e.g. "01XXXXXXXXX" */
export const toLocalDisplay = (raw?: string | null): string => {
  if (!raw) return '';
  const intl = toIntlDigits(raw);
  if (!intl) return '';
  if (intl.startsWith('880')) return '0' + intl.substring(3);
  return intl;
};

/** tel: href using +880 prefix */
export const telHref = (raw?: string | null): string => {
  const intl = toIntlDigits(raw);
  return intl ? `tel:+${intl}` : '';
};

/** wa.me URL with optional message */
export const waHref = (raw?: string | null, message?: string): string => {
  const intl = toIntlDigits(raw);
  if (!intl) return '';
  const base = `https://wa.me/${intl}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
};
