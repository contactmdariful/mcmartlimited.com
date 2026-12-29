/**
 * Centralized handler for every call-action button on the site.
 *
 * Responsibilities (in order):
 *  1. Fire browser Pixel `Contact` event (gated by Meta config).
 *  2. POST to `visitor-attribution` (action=track_call_click) using
 *     `navigator.sendBeacon` so the request always survives the
 *     subsequent `tel:` navigation. Falls back to fetch+keepalive.
 *     The edge function:
 *       - upserts visitor_attributions (call_clicked, button_location, …)
 *       - inserts an append-only row in call_click_events
 *       - fires server CAPI Contact with the SAME event_id (dedup)
 *
 * The helper is non-blocking: callers may either rely on the native
 * `<a href="tel:">` navigation OR use `openTelAfterTrack()` for buttons
 * that need to programmatically open the dialer.
 */

import { captureAttribution } from '@/lib/attribution';
import { trackMetaEvent } from '@/lib/metaPixel';
import { getOrCreateSessionId } from '@/lib/visitorSession';
import { normalizeBDPhone } from '@/lib/phone';
import { telHrefForCall } from '@/lib/callPhone';
import { recordCallClickTelemetry } from '@/lib/landingTelemetry';

export type CallButtonLocation =
  | 'hero_phone_button'
  | 'trust_phone_button'
  | 'thank_you_call_button'
  | 'floating_call_button'
  | 'floating_call_popover'
  | 'sticky_mobile_call_button'
  | 'checkout_help_call_button'
  | 'otp_fallback_call_button'
  | 'footer_call_button'
  | 'support_call_button'
  | 'outage_fallback_call_button';

export interface TrackedCallClickArgs {
  phoneNumber: string;
  landingPageSlug?: string;
  productSlug?: string;
  productId?: string;
  productName?: string;
  buttonLocation: CallButtonLocation;
  /** If the typed customer phone is known (e.g. from checkout form), pass it so
   *  the click row links to that phone instantly. */
  customerPhone?: string;
}

interface CallTrackingTelemetry {
  sessionId: string;
  buttonLocation: CallButtonLocation;
  phone: string;
  eventId: string;
  pixel: 'sent' | 'skipped' | 'error';
  capi: 'queued' | 'beacon_failed' | 'fetch_failed';
  savedAt: number;
}

declare global {
  interface Window {
    __lastCallClick?: CallTrackingTelemetry;
  }
}

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || window.location.origin;
const SUPABASE_ANON =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'public-anon-key';

function postCallClick(payload: Record<string, unknown>): 'queued' | 'beacon_failed' | 'fetch_failed' {
  if (!SUPABASE_URL) return 'fetch_failed';
  const url = `${SUPABASE_URL}/functions/v1/mc-visitor-attribution`;
  const body = JSON.stringify(payload);

  // Beacon is the most reliable for navigations (tel: still triggers unload-ish on some platforms).
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      // sendBeacon cannot set custom headers — the edge function is anon-friendly.
      const ok = navigator.sendBeacon(url, blob);
      if (ok) return 'queued';
    }
  } catch { /* ignore — fallthrough */ }

  // Fallback: fetch with keepalive so the request survives navigation.
  try {
    void fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(SUPABASE_ANON ? { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` } : {}),
      },
      body,
      keepalive: true,
    }).catch(() => {});
    return 'queued';
  } catch {
    return 'fetch_failed';
  }
}

/**
 * Fire all tracking. Synchronous returns the eventId so callers may set up
 * their tel: navigation. Pixel + edge POST happen in the background.
 */
export function handleTrackedCallClick(args: TrackedCallClickArgs): string {
  const session_id = getOrCreateSessionId();
  const eventId = `contact_call:${session_id}:${Date.now()}`;
  const attribution = captureAttribution();
  const normalizedPhone = args.customerPhone ? normalizeBDPhone(args.customerPhone) : '';

  // 1. Browser Pixel Contact (same eventId for dedup with server CAPI).
  let pixelStatus: 'sent' | 'skipped' | 'error' = 'sent';
  try {
    void trackMetaEvent(
      'Contact',
      {
        content_name: args.productName || args.landingPageSlug || args.buttonLocation,
        content_ids: args.productId ? [args.productId] : undefined,
        content_type: 'product',
        currency: 'BDT',
        landing_page_slug: args.landingPageSlug,
        product_slug: args.productSlug,
        button_location: args.buttonLocation,
        phone_number_clicked: args.phoneNumber,
        traffic_source: attribution.utm_source,
        campaign_name: attribution.utm_campaign,
        adset_name: attribution.utm_content,
        ad_name: attribution.utm_term,
      },
      { eventId },
    );
  } catch {
    pixelStatus = 'error';
  }

  // 2. Edge POST (visitor_attributions + call_click_events + server CAPI).
  const capi = postCallClick({
    action: 'track_call_click',
    session_id,
    attribution,
    landing_page_slug: args.landingPageSlug || null,
    product_id: args.productId || null,
    product_slug: args.productSlug || null,
    product_name: args.productName || null,
    clicked_phone_number: args.phoneNumber,
    customer_phone: normalizedPhone || undefined,
    button_location: args.buttonLocation,
    event_id: eventId,
  });

  if (typeof window !== 'undefined') {
    const telemetry = {
      sessionId: session_id,
      buttonLocation: args.buttonLocation,
      phoneNumber: args.phoneNumber,
      eventId,
      pixel: pixelStatus,
      capi,
      savedAt: Date.now(),
    };
    window.__lastCallClick = {
      ...telemetry,
      phone: args.phoneNumber,
    };
    try { recordCallClickTelemetry(telemetry); } catch { /* ignore */ }
    try {
      if (localStorage.getItem('debugLanding') === 'true') {
        // eslint-disable-next-line no-console
        console.info('[call-click]', telemetry);
      }
    } catch { /* ignore */ }
  }

  return eventId;
}

/** Programmatic dialer trigger that lets the tracking request flush first. */
export function openTelAfterTrack(args: TrackedCallClickArgs, delayMs = 60): void {
  handleTrackedCallClick(args);
  const href = telHrefForCall(args.phoneNumber);
  if (!href || typeof window === 'undefined') return;
  setTimeout(() => {
    window.location.href = href;
  }, delayMs);
}
