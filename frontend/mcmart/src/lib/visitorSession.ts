/**
 * Visitor session + Facebook call/visit attribution capture.
 *
 * Maintains a stable session id in localStorage so that anonymous visits and
 * call-button clicks can be linked later (by phone or session) to a manual
 * order created from the admin panel. Used to power Facebook CAPI Purchase
 * attribution for phone-call orders.
 */

import { supabase } from '@/integrations/supabase/client';
import { captureAttribution } from '@/lib/attribution';
import { trackMetaEvent } from '@/lib/metaPixel';
import { normalizeBDPhone } from '@/lib/phone';

const SESSION_KEY = 'vs_session_id';

export interface ProductCtx {
  product_id?: string;
  product_slug?: string;
  product_name?: string;
  landing_page_slug?: string;
}

export function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      const rand = (crypto as any)?.randomUUID?.() ||
        `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      id = `vs_${rand}`;
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return `vs_${Date.now()}`;
  }
}

function basePayload(ctx: ProductCtx, extra: Record<string, unknown> = {}) {
  const session_id = getOrCreateSessionId();
  if (!session_id) return null;
  const attribution = captureAttribution();
  return {
    session_id,
    attribution,
    product_id: ctx.product_id || null,
    product_slug: ctx.product_slug || null,
    product_name: ctx.product_name || null,
    landing_page_slug: ctx.landing_page_slug || null,
    ...extra,
  };
}

let lastVisitTrackedFor = '';

/** Fire-and-forget visit tracker. Safe to call on every landing mount. */
export function trackVisit(ctx: ProductCtx): void {
  if (typeof window === 'undefined') return;
  const key = `${ctx.product_id || ''}|${ctx.product_slug || ''}|${window.location.pathname}`;
  if (lastVisitTrackedFor === key) return;
  lastVisitTrackedFor = key;
  const body = basePayload(ctx);
  if (!body) return;
  supabase.functions.invoke('mc-visitor-attribution', {
    body: { action: 'track_visit', ...body },
  }).catch(() => { /* swallow */ });
}

/**
 * Fire when the user taps a call/tel button. Sends `Contact` to browser Pixel
 * and stores the click on the visitor session row (which also fires CAPI
 * server-side with the same event_id for dedup).
 */
export function trackCallClick(ctx: ProductCtx, phoneClicked?: string, knownPhone?: string): void {
  if (typeof window === 'undefined') return;
  const session_id = getOrCreateSessionId();
  const eventId = `call_click:${session_id}:${Date.now()}`;
  const normalizedPhone = knownPhone ? normalizeBDPhone(knownPhone) : '';

  // Browser Pixel — same eventId so server CAPI dedups.
  try {
    trackMetaEvent('Contact', {
      content_name: ctx.product_name || ctx.landing_page_slug || 'call_button',
      content_ids: ctx.product_id ? [ctx.product_id] : undefined,
      content_type: 'product',
      currency: 'BDT',
      landing_page_slug: ctx.landing_page_slug,
      phone_number_clicked: phoneClicked,
    }, { eventId });
  } catch { /* ignore */ }

  const body = basePayload(ctx, {
    clicked_phone_number: phoneClicked || null,
    customer_phone: normalizedPhone || undefined,
    event_id: eventId,
  });
  if (!body) return;
  supabase.functions.invoke('mc-visitor-attribution', {
    body: { action: 'track_call_click', ...body },
  }).catch(() => { /* swallow */ });
}

/** Link a typed phone number to the current visitor session. */
export function linkPhoneToSession(rawPhone: string): void {
  if (typeof window === 'undefined') return;
  const phone = normalizeBDPhone(rawPhone);
  if (!phone) return;
  const session_id = getOrCreateSessionId();
  if (!session_id) return;
  supabase.functions.invoke('mc-visitor-attribution', {
    body: { action: 'link_phone', session_id, customer_phone: phone },
  }).catch(() => { /* swallow */ });
}
