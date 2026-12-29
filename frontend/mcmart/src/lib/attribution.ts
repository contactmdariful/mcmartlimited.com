/**
 * Marketing attribution capture for orders.
 *
 * Reads everything we know about how the visitor arrived (Facebook click ids,
 * UTM parameters, referrer, landing page) and returns a JSON-safe object that
 * is stored on `orders.attribution_data` at checkout. This payload is later
 * read by the `meta-purchase-confirm` edge function when an admin marks the
 * order as Confirmed, so the server-side Purchase event matches the original
 * customer session.
 */

import { supabase } from '@/integrations/supabase/client';

const SESSION_KEY = 'attribution_session_id';

/**
 * Returns the persistent attribution session_id (UUID). Created lazily on
 * first call and stored in localStorage so every touch/click/checkout from
 * the same browser links back to the same session.
 */
export function getAttributionSessionId(): string {
  if (typeof localStorage === 'undefined') return crypto.randomUUID();
  try {
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `s_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return `s_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }
}

export type AttributionEventType =
  | 'landing'
  | 'fbclid_seen'
  | 'utm_seen'
  | 'call_click'
  | 'checkout_start'
  | 'checkout_submit';

/**
 * Fire-and-forget breadcrumb into `ad_attribution_events`. Uses the anon
 * client — the table's RLS policy allows anonymous inserts for exactly this
 * flow. Never awaits and never throws.
 */
export function logAttributionEvent(
  eventType: AttributionEventType,
  extra: { phone?: string | null; product_id?: string | null; payload?: Record<string, unknown> } = {},
): void {
  try {
    const a = captureAttribution();
    const row = {
      session_id: getAttributionSessionId(),
      event_type: eventType,
      phone: extra.phone || null,
      fbclid: a.fbclid || null,
      fbp: a.fbp || null,
      fbc: a.fbc || null,
      utm_source: a.utm_source || null,
      utm_medium: a.utm_medium || null,
      utm_campaign: a.utm_campaign || null,
      utm_content: a.utm_content || null,
      utm_term: a.utm_term || null,
      landing_url: a.landing_page_url || null,
      referrer: a.referrer || null,
      user_agent: a.user_agent || null,
      product_id: extra.product_id || null,
      payload: (extra.payload || {}) as any,
    };
    void supabase.from('ad_attribution_events').insert([row]);
  } catch {
    /* never break UX on a breadcrumb */
  }
}


const FBP_KEY = '_fbp';
const FBC_KEY = '_fbc';

function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : undefined;
}

function readQuery(): URLSearchParams {
  if (typeof window === 'undefined') return new URLSearchParams();
  try {
    return new URLSearchParams(window.location.search);
  } catch {
    return new URLSearchParams();
  }
}

export interface AttributionData {
  fbp?: string;
  fbc?: string;
  fbclid?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  referrer?: string;
  landing_page_url?: string;
  event_source_url?: string;
  first_visited_url?: string;
  user_agent?: string;
  campaign_id?: string;
  adset_id?: string;
  ad_id?: string;
  currency: string;
  client_ts: number;
}

/**
 * Build attribution payload from the current page session.
 * Always returns at least `currency` and `client_ts` — never throws.
 */
export function captureAttribution(): AttributionData {
  const q = readQuery();
  const fbp = getCookie(FBP_KEY);
  let fbc = getCookie(FBC_KEY);
  const fbclid = q.get('fbclid') || undefined;

  // If we have an fbclid in the URL but no _fbc cookie yet, build one.
  // Format: fb.<subdomain_index>.<creation_ts>.<fbclid>
  if (!fbc && fbclid) {
    fbc = `fb.1.${Date.now()}.${fbclid}`;
  }

  const href = typeof window !== 'undefined' ? window.location.href : undefined;
  const referrer = typeof document !== 'undefined' ? document.referrer || undefined : undefined;
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : undefined;

  // first_visited_url is set by App on first mount; fall back to current href.
  let firstVisited: string | undefined;
  try {
    if (typeof sessionStorage !== 'undefined') {
      firstVisited = sessionStorage.getItem('first_visited_url') || undefined;
    }
  } catch { /* sessionStorage may be blocked */ }

  return {
    fbp,
    fbc,
    fbclid,
    utm_source: q.get('utm_source') || undefined,
    utm_medium: q.get('utm_medium') || undefined,
    utm_campaign: q.get('utm_campaign') || undefined,
    utm_content: q.get('utm_content') || undefined,
    utm_term: q.get('utm_term') || undefined,
    referrer,
    landing_page_url: href,
    event_source_url: href,
    first_visited_url: firstVisited || href,
    user_agent: userAgent,
    campaign_id: q.get('fb_campaign_id') || q.get('campaign_id') || undefined,
    adset_id: q.get('fb_adset_id') || q.get('adset_id') || undefined,
    ad_id: q.get('fb_ad_id') || q.get('ad_id') || undefined,
    currency: 'BDT',
    client_ts: Date.now(),
  };
}

/** Call once on app boot to remember the very first page the visitor saw. */
export function rememberFirstVisitedUrl(): void {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
  try {
    if (!sessionStorage.getItem('first_visited_url')) {
      sessionStorage.setItem('first_visited_url', window.location.href);
    }
  } catch { /* ignore */ }
}
