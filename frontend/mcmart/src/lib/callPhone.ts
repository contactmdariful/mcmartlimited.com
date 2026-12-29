// Call number normalization — independent of WhatsApp/BD logic.
// Accepts BD local (017XXXXXXXX), short codes (09617357057), and intl (+8801...).

export interface NormalizedCallNumber {
  /** Storage form: digits with optional leading "+". */
  clean: string;
  /** Human display form (keeps original separators if present). */
  display: string;
  /** True when the value is empty or a syntactically valid phone. */
  valid: boolean;
}

const STRIP_RE = /[\s().-]/g;

export const normalizeCallNumber = (input?: string | null): NormalizedCallNumber => {
  const raw = (input ?? '').trim();
  if (!raw) return { clean: '', display: '', valid: true };

  const stripped = raw.replace(STRIP_RE, '');
  // Allow leading + once; otherwise digits only.
  const valid = /^\+?\d{6,20}$/.test(stripped);
  return {
    clean: stripped,
    display: raw,
    valid,
  };
};

export const telHrefForCall = (input?: string | null): string => {
  const { clean, valid } = normalizeCallNumber(input);
  if (!clean || !valid) return '';
  return `tel:${clean}`;
};
