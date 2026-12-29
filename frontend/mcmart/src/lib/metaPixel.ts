/**
 * Meta (Facebook) Pixel + Conversions API client helper.
 *
 * Browser path = fires fbq immediately when window.fbq exists (no DB gating).
 * Server CAPI path = depends on DB config (server_capi_enabled etc).
 * Both paths share an event_id for deduplication.
 */

import { supabase } from '@/integrations/supabase/client';
import { getDeviceId } from '@/lib/deviceId';
import { canRunTracking } from '@/lib/trackingGuard';
import { getPublicTrackingConfig } from '@/lib/publicTrackingConfig';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DEFAULT_SITE_URL = 'https://mcmartlimited.com';

// ---------------------------------------------------------------------------
// Diagnostic state — exposed to window for DevTools inspection
// ---------------------------------------------------------------------------

export type BrowserTrackStatus =
  | 'browser_sent'
  | 'browser_skipped_no_window'
  | 'browser_skipped_no_fbq'
  | 'browser_skipped_disabled'
  | 'browser_skipped_legacy_consent_denied'
  | 'browser_skipped_wait_timeout'
  | 'browser_error';

interface MetaDiag {
  lastStatus?: BrowserTrackStatus;
  lastEvent?: string;
  lastError?: string;
  lastAt?: number;
  fbqReady?: boolean;
  pixelId?: string;
}

declare global {
  interface Window {
    fbq: any;
    _fbq: any;
    __metaDiag?: MetaDiag;
  }
}

function setDiag(patch: MetaDiag) {
  if (typeof window === 'undefined') return;
  window.__metaDiag = { ...(window.__metaDiag || {}), ...patch, lastAt: Date.now() };
}

// ---------------------------------------------------------------------------
// Canonical URL helper
// ---------------------------------------------------------------------------

function getCanonicalUrl(): string {
  if (typeof window === 'undefined') return _config?.site_url || DEFAULT_SITE_URL;
  const siteUrl = _config?.site_url || DEFAULT_SITE_URL;
  const { pathname, search } = new URL(window.location.href);
  return `${siteUrl}${pathname}${search}`;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export const META_STANDARD_EVENTS = [
  'PageView', 'ViewContent', 'Search', 'AddToCart', 'AddToWishlist',
  'InitiateCheckout', 'AddPaymentInfo', 'Purchase', 'Lead',
  'CompleteRegistration', 'Contact', 'CustomizeProduct', 'Donate',
  'FindLocation', 'Schedule', 'StartTrial', 'SubmitApplication', 'Subscribe',
] as const;

export type MetaStandardEvent = (typeof META_STANDARD_EVENTS)[number];

export interface MetaTrackingPublicConfig {
  pixel_id: string;
  browser_pixel_enabled: boolean;
  server_capi_enabled: boolean;
  debug_enabled: boolean;
  test_event_code?: string;
  site_url?: string;
}

export interface TrackEventOptions {
  eventSourceUrl?: string;
  eventId?: string;
  awaitServer?: boolean;
  userData?: {
    em?: string;
    ph?: string;
    external_id?: string;
    fbp?: string;
    fbc?: string;
    fn?: string;
    ln?: string;
    ct?: string;
    zp?: string;
    country?: string;
    st?: string;
  };
}

// ---------------------------------------------------------------------------
// Cookies
// ---------------------------------------------------------------------------

function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match?.[2];
}

function setCookie(name: string, value: string, days = 90): void {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 86400000).toUTCString();
  document.cookie = `${name}=${value}; expires=${expires}; path=/; SameSite=Lax`;
}

function ensureFbCookies(): void {
  if (typeof window === 'undefined') return;
  if (!getCookie('_fbp')) {
    setCookie('_fbp', `fb.1.${Date.now()}.${Math.floor(Math.random() * 1e10)}`);
  }
  try {
    const fbclid = new URLSearchParams(window.location.search).get('fbclid');
    if (fbclid && !getCookie('_fbc')) {
      setCookie('_fbc', `fb.1.${Date.now()}.${fbclid}`);
    }
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Pixel loader
// ---------------------------------------------------------------------------

let pixelInitialized = false;

export function initMetaPixel(pixelId: string, advancedMatchingData?: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  if (!canRunTracking()) {
    setDiag({ lastStatus: 'browser_skipped_disabled', lastEvent: 'init', pixelId });
    return;
  }
  ensureFbCookies();

  if (typeof window.fbq !== 'function') {
    const f = window;
    const b = document;
    const e = 'script';
    const n: any = (f.fbq = function (...args: any[]) {
      n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args);
    });
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    const t = b.createElement(e) as HTMLScriptElement;
    t.async = true;
    t.src = 'https://connect.facebook.net/en_US/fbevents.js';
    const s = b.getElementsByTagName(e)[0];
    s?.parentNode?.insertBefore(t, s);
    window.fbq('init', pixelId, advancedMatchingData || undefined);
  } else if (!pixelInitialized) {
    // window.fbq exists from static snippet — ensure init was called for this pixel
    try { window.fbq('init', pixelId, advancedMatchingData || undefined); } catch { /* ignore */ }
  } else if (advancedMatchingData && Object.keys(advancedMatchingData).length > 0) {
    try { window.fbq('init', pixelId, advancedMatchingData); } catch { /* ignore */ }
  }

  pixelInitialized = true;
  setDiag({ pixelId, fbqReady: typeof window.fbq === 'function' });
}

/**
 * Bootstrap — ensure cookies are present. Pixel script is NOT loaded here;
 * it loads only after the DB config arrives with a valid pixel_id and
 * `browser_pixel_enabled=true`. This makes "no pixel configured = no script".
 */
export function bootstrapMetaPixelEarly(): void {
  if (typeof window === 'undefined') return;
  if (!canRunTracking()) return;
  ensureFbCookies();
}

export function updateAdvancedMatching(userData: TrackEventOptions['userData']): void {
  if (!userData || typeof window === 'undefined' || !window.fbq) return;
  const matchData: Record<string, string> = {};
  for (const k of ['ph', 'em', 'fn', 'ln', 'ct', 'zp', 'country', 'st', 'external_id'] as const) {
    if (userData[k]) matchData[k] = userData[k] as string;
  }
  if (Object.keys(matchData).length > 0) _advancedMatchData = matchData;
}

// ---------------------------------------------------------------------------
// Config (server CAPI only)
// ---------------------------------------------------------------------------

let _advancedMatchData: Record<string, string> = {};
let _config: MetaTrackingPublicConfig | null = null;
let _configFetchPromise: Promise<MetaTrackingPublicConfig | null> | null = null;

export function setMetaConfig(config: MetaTrackingPublicConfig | null): void {
  _config = config;
  _configFetchPromise = null;
  if (config?.browser_pixel_enabled && config.pixel_id) {
    initMetaPixel(config.pixel_id);
  }
}

async function ensureConfig(): Promise<MetaTrackingPublicConfig | null> {
  if (_config) return _config;
  if (_configFetchPromise) return _configFetchPromise;

  _configFetchPromise = (async () => {
    try {
      const data = await getPublicTrackingConfig();
      if (!data) return null;
      const meta = (data as any)?.meta;
      if (!meta) return null;
      const config: MetaTrackingPublicConfig = {
        pixel_id: meta.pixel_id || '',
        browser_pixel_enabled: meta.browser_pixel_enabled ?? false,
        server_capi_enabled: meta.server_capi_enabled ?? false,
        debug_enabled: meta.debug_enabled ?? false,
        test_event_code: meta.test_event_code || '',
        site_url: meta.site_url || '',
      };
      _config = config;
      if (config.browser_pixel_enabled && config.pixel_id) initMetaPixel(config.pixel_id);
      return config;
    } catch {
      return null;
    }
  })();

  return _configFetchPromise;
}

// ---------------------------------------------------------------------------
// Browser-side fire — no async config dependency
// ---------------------------------------------------------------------------

/**
 * Fire a browser fbq event immediately (no awaits).
 * Returns the diagnostic status so callers can debug.
 */
export function fireBrowserEvent(
  eventName: string,
  customData?: Record<string, any>,
  eventId?: string,
): BrowserTrackStatus {
  if (typeof window === 'undefined') {
    setDiag({ lastStatus: 'browser_skipped_no_window', lastEvent: eventName });
    return 'browser_skipped_no_window';
  }

  if (!canRunTracking()) {
    setDiag({ lastStatus: 'browser_skipped_disabled', lastEvent: eventName });
    return 'browser_skipped_disabled';
  }

  // Legacy consent flag — only block if explicitly denied. Warn so it's visible.
  try {
    if (localStorage.getItem('meta_pixel_consent') === 'denied') {
      console.warn(
        '[Meta Pixel] Browser events blocked by legacy localStorage flag `meta_pixel_consent=denied`. ' +
        'Run `localStorage.removeItem("meta_pixel_consent")` to clear.',
      );
      setDiag({ lastStatus: 'browser_skipped_legacy_consent_denied', lastEvent: eventName });
      return 'browser_skipped_legacy_consent_denied';
    }
  } catch { /* ignore */ }

  if (typeof window.fbq !== 'function') {
    setDiag({ lastStatus: 'browser_skipped_no_fbq', lastEvent: eventName, fbqReady: false });
    return 'browser_skipped_no_fbq';
  }

  const isStandard = (META_STANDARD_EVENTS as readonly string[]).includes(eventName);
  try {
    const id = eventId || crypto.randomUUID();
    if (isStandard) {
      window.fbq('track', eventName, customData || {}, { eventID: id });
    } else {
      window.fbq('trackCustom', eventName, customData || {}, { eventID: id });
    }
    setDiag({ lastStatus: 'browser_sent', lastEvent: eventName, fbqReady: true });
    if (_config?.debug_enabled) {
      console.log(`[Meta Pixel] ${eventName} fired`, {
        pixelId: window.__metaDiag?.pixelId,
        eventId: id,
        url: typeof window !== 'undefined' ? window.location.href : '',
        customData,
      });
    }
    return 'browser_sent';
  } catch (err: any) {
    setDiag({ lastStatus: 'browser_error', lastEvent: eventName, lastError: String(err?.message || err) });
    return 'browser_error';
  }
}

// ---------------------------------------------------------------------------
// Core tracking — browser fires sync; CAPI fires async with shared event_id
// ---------------------------------------------------------------------------

export async function trackMetaEvent(
  eventName: string,
  customData?: Record<string, any>,
  options?: TrackEventOptions,
): Promise<void> {
  // Hard guard — never fire browser OR server events from non-production hosts.
  if (!canRunTracking()) {
    setDiag({ lastStatus: 'browser_skipped_disabled', lastEvent: eventName });
    return;
  }
  const eventId = options?.eventId || crypto.randomUUID();

  // 1. Browser path — fire immediately, no DB wait.
  // Browser fbq is only present after `initMetaPixel` ran via setMetaConfig
  // (which only runs when admin set browser_pixel_enabled=true with a valid
  // pixel_id). If fbq is missing the call is a no-op — fail-safe.
  const browserAllowed = !_config || _config.browser_pixel_enabled !== false;
  if (browserAllowed) {
    const status = fireBrowserEvent(eventName, customData, eventId);
    if (_config?.debug_enabled && status === 'browser_sent') {
      console.log(`[Meta Pixel] Browser event: ${eventName}`, { eventId, customData });
    }
  } else {
    setDiag({ lastStatus: 'browser_skipped_disabled', lastEvent: eventName });
  }

  // 2. Server CAPI — needs config
  const config = await ensureConfig();
  if (!config || !config.server_capi_enabled) return;

  const eventSourceUrl = options?.eventSourceUrl || getCanonicalUrl();
  const fbp = options?.userData?.fbp || getCookie('_fbp');
  const fbc = options?.userData?.fbc || getCookie('_fbc');
  const deviceId = typeof window !== 'undefined' ? getDeviceId() : undefined;

  const payload: Record<string, any> = {
    event_name: eventName,
    event_id: eventId,
    event_source_url: eventSourceUrl,
    event_time: Math.floor(Date.now() / 1000),
    client_user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    user_data: {
      fbp,
      fbc,
      em: options?.userData?.em,
      ph: options?.userData?.ph,
      external_id: options?.userData?.external_id || deviceId,
      fn: options?.userData?.fn,
      ln: options?.userData?.ln,
      ct: options?.userData?.ct,
      zp: options?.userData?.zp,
      country: options?.userData?.country,
      st: options?.userData?.st,
    },
    custom_data: customData || {},
    _source: 'browser',
    ...(config.test_event_code ? { test_event_code: config.test_event_code } : {}),
  };

  const serverCall = supabase.functions
    .invoke('mc-meta-capi', { body: payload })
    .then((res) => {
      if (config.debug_enabled) console.log(`[Meta CAPI] Server event: ${eventName}`, res.data);
    })
    .catch((err) => {
      if (config.debug_enabled) console.error('[Meta CAPI] Server event error:', err);
    });

  if (options?.awaitServer) await serverCall;
}

// ---------------------------------------------------------------------------
// Scroll depth tracking
// ---------------------------------------------------------------------------

export function initScrollDepthTracking(): () => void {
  if (typeof window === 'undefined') return () => {};
  const thresholds = [25, 50, 75, 100];
  const fired = new Set<number>();

  const handler = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    if (docHeight <= 0) return;
    const pct = Math.round((scrollTop / docHeight) * 100);
    for (const t of thresholds) {
      if (pct >= t && !fired.has(t)) {
        fired.add(t);
        trackMetaEvent('ScrollDepth', { percent: t });
      }
    }
  };

  window.addEventListener('scroll', handler, { passive: true });
  return () => window.removeEventListener('scroll', handler);
}

// ---------------------------------------------------------------------------
// Time on page tracking
// ---------------------------------------------------------------------------

export function initTimeOnPageTracking(): () => void {
  if (typeof window === 'undefined') return () => {};
  const milestones = [30, 60, 120];
  const timers: ReturnType<typeof setTimeout>[] = [];
  for (const sec of milestones) {
    timers.push(setTimeout(() => trackMetaEvent('TimeOnPage', { seconds: sec }), sec * 1000));
  }
  return () => timers.forEach(clearTimeout);
}
