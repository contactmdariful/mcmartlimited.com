/**
 * Landing-page telemetry — RPC-first edition.
 *
 * Counts RPC vs REST outcomes for the public landing data layer. Per-event
 * console lines are gated behind `localStorage.debugLanding === 'true'` (or
 * Vite dev mode) so production consoles stay clean.
 *
 * Counters are always maintained in memory + sessionStorage so admins can
 * inspect them via `window.__landingTelemetry()` even when logging is off.
 */

export type LandingTelemetryOp =
  | 'product-by-slug'
  | 'landing-products'
  | 'homepage-product'
  | 'sections';
export type LandingTelemetrySource = 'rest' | 'rpc' | 'cache';
export type LandingTelemetryOutcome = 'success' | 'infra-fail' | 'client-fail';

export interface LandingTelemetryEvent {
  op: LandingTelemetryOp;
  source: LandingTelemetrySource;
  outcome: LandingTelemetryOutcome;
  durationMs: number;
  status?: number | null;
  code?: string | null;
  slug?: string | null;
  ts: number;
}

interface Counters {
  rest_success: number;
  rest_infra_fail: number;
  rest_client_fail: number;
  rpc_success: number;
  rpc_infra_fail: number;
  rpc_client_fail: number;
  cache_success: number;
  cache_infra_fail: number;
  cache_client_fail: number;
}

const counters: Counters = {
  rest_success: 0,
  rest_infra_fail: 0,
  rest_client_fail: 0,
  rpc_success: 0,
  rpc_infra_fail: 0,
  rpc_client_fail: 0,
  cache_success: 0,
  cache_infra_fail: 0,
  cache_client_fail: 0,
};

const STORAGE_KEY = '__mcmart_landing_telemetry__';
const ENDPOINT =
  (typeof import.meta !== 'undefined' &&
    (import.meta as any).env?.VITE_LANDING_TELEMETRY_URL) ||
  '';

const isDebugEnabled = () => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any).env?.DEV) return true;
    if (typeof localStorage !== 'undefined' && localStorage.getItem('debugLanding') === 'true') return true;
  } catch {
    /* ignore */
  }
  return false;
};

const safeSendBeacon = (event: LandingTelemetryEvent) => {
  if (!ENDPOINT) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([JSON.stringify(event)], { type: 'application/json' });
      navigator.sendBeacon(ENDPOINT, blob);
    } else if (typeof fetch !== 'undefined') {
      void fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    /* never break the app */
  }
};

const persist = () => {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(counters));
    }
  } catch {
    /* ignore */
  }
};

const restore = () => {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Partial<Counters>;
    (Object.keys(counters) as (keyof Counters)[]).forEach((k) => {
      if (typeof saved[k] === 'number') counters[k] = saved[k] as number;
    });
  } catch {
    /* ignore */
  }
};
restore();

const computeSummary = () => {
  const restTotal = counters.rest_success + counters.rest_infra_fail + counters.rest_client_fail;
  const rpcTotal = counters.rpc_success + counters.rpc_infra_fail + counters.rpc_client_fail;
  const restFailRate = restTotal === 0 ? 0 : (counters.rest_infra_fail + counters.rest_client_fail) / restTotal;
  const rpcSuccessRate = rpcTotal === 0 ? 0 : counters.rpc_success / rpcTotal;
  return {
    rest: {
      total: restTotal,
      success: counters.rest_success,
      infra_fail: counters.rest_infra_fail,
      client_fail: counters.rest_client_fail,
      fail_rate_pct: +(restFailRate * 100).toFixed(1),
    },
    rpc: {
      total: rpcTotal,
      success: counters.rpc_success,
      infra_fail: counters.rpc_infra_fail,
      client_fail: counters.rpc_client_fail,
      success_rate_pct: +(rpcSuccessRate * 100).toFixed(1),
    },
    cache_hits: counters.cache_success,
  };
};

export const recordLandingEvent = (event: Omit<LandingTelemetryEvent, 'ts'>) => {
  const full: LandingTelemetryEvent = { ...event, ts: Date.now() };
  const key = `${full.source}_${full.outcome.replace('-', '_')}` as keyof Counters;
  if (key in counters) counters[key] += 1;
  persist();

  if (isDebugEnabled()) {
    const color =
      full.outcome === 'success' ? '#1f7a4c' : full.outcome === 'infra-fail' ? '#b45309' : '#b91c1c';
    // eslint-disable-next-line no-console
    console.info(
      `%c[landing-telemetry] ${full.source.toUpperCase()} ${full.outcome} ${full.op} (${full.durationMs}ms)${
        full.status ? ` status=${full.status}` : ''
      }${full.code ? ` code=${full.code}` : ''}${full.slug ? ` slug=${full.slug}` : ''}`,
      `color:${color}`
    );
  }
  safeSendBeacon(full);
};

export const getLandingTelemetrySnapshot = () => computeSummary();
export const resetLandingTelemetry = () => {
  (Object.keys(counters) as (keyof Counters)[]).forEach((k) => {
    counters[k] = 0;
  });
  lastCall = null;
  persist();
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(LAST_CALL_KEY);
  } catch { /* ignore */ }
};

// ---------- Call-click telemetry ----------

export interface CallClickTelemetry {
  sessionId: string;
  eventId: string;
  buttonLocation: string;
  phoneNumber: string;
  pixel: 'sent' | 'skipped' | 'error';
  capi: 'queued' | 'beacon_failed' | 'fetch_failed';
  savedAt: number;
}

const LAST_CALL_KEY = '__mcmart_last_call_click__';
let lastCall: CallClickTelemetry | null = null;
try {
  if (typeof sessionStorage !== 'undefined') {
    const raw = sessionStorage.getItem(LAST_CALL_KEY);
    if (raw) lastCall = JSON.parse(raw);
  }
} catch { /* ignore */ }

export const recordCallClickTelemetry = (data: CallClickTelemetry) => {
  lastCall = data;
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(LAST_CALL_KEY, JSON.stringify(data));
    }
  } catch { /* ignore */ }
};

const readCookie = (name: string): string | undefined => {
  if (typeof document === 'undefined') return undefined;
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : undefined;
};

const readQuery = (key: string): string | undefined => {
  if (typeof window === 'undefined') return undefined;
  try {
    return new URLSearchParams(window.location.search).get(key) || undefined;
  } catch { return undefined; }
};

const getAttributionSnapshot = () => {
  let sessionId: string | undefined;
  try {
    if (typeof localStorage !== 'undefined') {
      sessionId = localStorage.getItem('vs_session_id') || undefined;
    }
  } catch { /* ignore */ }
  let landingPageSlug: string | undefined;
  let productSlug: string | undefined;
  if (typeof window !== 'undefined') {
    const path = window.location.pathname;
    if (path.startsWith('/p/')) {
      productSlug = path.replace('/p/', '').split('/')[0] || undefined;
      landingPageSlug = productSlug;
    }
  }
  return {
    session_id: sessionId,
    fbp: readCookie('_fbp'),
    fbc: readCookie('_fbc'),
    fbclid: readQuery('fbclid'),
    utm_source: readQuery('utm_source'),
    utm_medium: readQuery('utm_medium'),
    utm_campaign: readQuery('utm_campaign'),
    utm_content: readQuery('utm_content'),
    utm_term: readQuery('utm_term'),
    landing_page_slug: landingPageSlug,
    product_slug: productSlug,
  };
};

export const getLandingTelemetryFull = () => ({
  counters: computeSummary(),
  attribution: getAttributionSnapshot(),
  lastCall,
});

if (typeof window !== 'undefined') {
  (window as any).__landingTelemetry = getLandingTelemetryFull;
  (window as any).__landingTelemetry.reset = resetLandingTelemetry;
  (window as any).__landingTelemetry.counters = getLandingTelemetrySnapshot;
}
