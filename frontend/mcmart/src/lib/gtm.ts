/**
 * Google Tag Manager (client) + GA4 Measurement Protocol (server) helper.
 *
 * Design mirrors metaPixel.ts:
 *  - One UUID `event_id` per call → pushed to dataLayer AND sent to MP.
 *  - GA4 dedupes browser↔server events that share the same event_id + name.
 *  - Config loaded from `site_settings.google_tracking_config` (set by admin).
 *
 * Standard GA4 event names used:
 *  - view_item        ← product_view
 *  - begin_checkout   ← checkout_start
 *  - purchase         ← purchase
 */

import { supabase } from '@/integrations/supabase/client';
import { getDeviceId } from '@/lib/deviceId';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GoogleTrackingPublicConfig {
  gtm_container_id: string;
  ga4_measurement_id: string;
  gtm_enabled: boolean;
  ga4_mp_enabled: boolean;
  debug_enabled: boolean;
  currency: string;
}

export interface GtmItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_brand?: string;
  price?: number;
  quantity?: number;
}

export interface ProductViewPayload {
  product_id: string;
  product_name: string;
  category?: string;
  brand?: string;
  price: number;
  currency?: string;
}

export interface BeginCheckoutPayload {
  product_id: string;
  product_name: string;
  category?: string;
  brand?: string;
  price: number;
  quantity?: number;
  value: number;
  currency?: string;
}

export interface PurchasePayload {
  order_number: string;
  value: number;
  shipping?: number;
  tax?: number;
  currency?: string;
  items: Array<ProductViewPayload & { quantity: number }>;
  user_data?: {
    phone?: string;
    name?: string;
    email?: string;
  };
}

export type GtmEventName = 'view_item' | 'begin_checkout' | 'purchase';

declare global {
  interface Window {
    dataLayer: any[];
  }
}

// ---------------------------------------------------------------------------
// Module state
// ---------------------------------------------------------------------------

let _config: GoogleTrackingPublicConfig | null = null;

export function setGoogleConfig(cfg: GoogleTrackingPublicConfig | null) {
  _config = cfg;
}

function debug(...args: any[]) {
  if (_config?.debug_enabled) console.log('[GTM]', ...args);
}

function currentCurrency(): string {
  return (_config?.currency || 'BDT').toUpperCase();
}

// ---------------------------------------------------------------------------
// Dedup state
//
// GA4 dedup model:
//   1. dataLayer push and Measurement Protocol send share the SAME event_id.
//   2. dataLayer push and MP send share the SAME client_id (= getDeviceId()).
//   3. dataLayer push and MP send share the SAME timestamp_micros.
//      GA4 collapses duplicates by (client_id, event_name, event_id, ts).
//   4. For `purchase`, GA4 ALSO dedupes by transaction_id within ~24h. We
//      additionally guard transaction_id at the app layer via sessionStorage
//      so reloads / back-nav can't refire the same order.
//   5. An in-memory set of event_ids guards against StrictMode double-render
//      or duplicate effect runs producing two events.
// ---------------------------------------------------------------------------

const _firedEventIds = new Set<string>();
const _firedTransactionIds = new Set<string>();

// ---------------------------------------------------------------------------
// Debug subscribers — let UI overlays observe fired events in real time.
// ---------------------------------------------------------------------------

export interface FiredGtmEvent {
  event_name: GtmEventName;
  event_id: string;
  client_id: string;
  timestamp_micros: number;
  deduped: boolean;
  at: number;
}

type FiredListener = (e: FiredGtmEvent) => void;
const _firedListeners = new Set<FiredListener>();

export function subscribeFiredGtmEvents(listener: FiredListener): () => void {
  _firedListeners.add(listener);
  return () => _firedListeners.delete(listener);
}

function notifyFired(e: FiredGtmEvent) {
  _firedListeners.forEach((l) => {
    try { l(e); } catch { /* ignore listener errors */ }
  });
}

const PURCHASE_GUARD_PREFIX = 'gtm_purchase_fired:';
const PURCHASE_GUARD_TTL_MS = 24 * 60 * 60 * 1000;

// `begin_checkout` dedup — one event_id per (product_id, tab session).
// Persists in sessionStorage so re-opening the checkout sheet, accidental
// re-mounts, validation-failed re-submits, or back-nav all reuse the same id.
const BEGIN_CHECKOUT_ID_PREFIX = 'gtm_begin_checkout_eid:';
const BEGIN_CHECKOUT_TTL_MS = 30 * 60 * 1000; // 30 min — fresh checkout after.

function markPurchaseFired(transactionId: string) {
  _firedTransactionIds.add(transactionId);
  try {
    sessionStorage.setItem(
      PURCHASE_GUARD_PREFIX + transactionId,
      String(Date.now()),
    );
  } catch {
    /* private mode — in-memory set still guards the tab */
  }
}

function wasPurchaseAlreadyFired(transactionId: string): boolean {
  if (_firedTransactionIds.has(transactionId)) return true;
  try {
    const raw = sessionStorage.getItem(PURCHASE_GUARD_PREFIX + transactionId);
    if (!raw) return false;
    const at = Number(raw);
    if (!Number.isFinite(at) || Date.now() - at > PURCHASE_GUARD_TTL_MS) {
      sessionStorage.removeItem(PURCHASE_GUARD_PREFIX + transactionId);
      return false;
    }
    _firedTransactionIds.add(transactionId);
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the persistent begin_checkout event_id for this product in this
 * tab session. Creates one on first call. Reused for the entire checkout
 * attempt so re-submits and re-mounts don't double-count.
 *
 * Call `clearBeginCheckoutEventId(productId)` once the order is placed
 * (or abandoned for >30min) to start a fresh checkout next time.
 */
export function getOrCreateBeginCheckoutEventId(productId: string): string {
  const key = BEGIN_CHECKOUT_ID_PREFIX + productId;
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as { id: string; at: number };
      if (
        parsed?.id &&
        Number.isFinite(parsed.at) &&
        Date.now() - parsed.at <= BEGIN_CHECKOUT_TTL_MS
      ) {
        return parsed.id;
      }
    }
  } catch {
    /* fallthrough — generate fresh */
  }
  const id = crypto.randomUUID();
  try {
    sessionStorage.setItem(key, JSON.stringify({ id, at: Date.now() }));
  } catch {
    /* private mode — id will be regenerated next call, acceptable */
  }
  return id;
}

export function clearBeginCheckoutEventId(productId: string) {
  try {
    sessionStorage.removeItem(BEGIN_CHECKOUT_ID_PREFIX + productId);
  } catch {
    /* ignore */
  }
}

// ---------------------------------------------------------------------------
// GTM bootstrap (idempotent)
// ---------------------------------------------------------------------------

let _gtmInjected = false;

export function initGtm(containerId: string) {
  if (typeof window === 'undefined') return;
  if (_gtmInjected) return;
  if (!containerId || !/^GTM-[A-Z0-9]+$/i.test(containerId)) return;

  _gtmInjected = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`;
  document.head.appendChild(s);

  debug('GTM injected', containerId);
}

// ---------------------------------------------------------------------------
// Payload mappers — app-shape → GA4 Measurement Protocol shape
// ---------------------------------------------------------------------------

function toItem(
  p: ProductViewPayload | (ProductViewPayload & { quantity?: number }),
): GtmItem {
  return {
    item_id: p.product_id,
    item_name: p.product_name,
    item_category: p.category,
    item_brand: p.brand,
    price: p.price,
    quantity: 'quantity' in p && p.quantity ? p.quantity : 1,
  };
}

function buildEventParams(
  eventName: GtmEventName,
  payload: ProductViewPayload | BeginCheckoutPayload | PurchasePayload,
): Record<string, any> {
  const currency = (('currency' in payload && payload.currency) || currentCurrency()).toUpperCase();

  if (eventName === 'view_item') {
    const p = payload as ProductViewPayload;
    return {
      currency,
      value: p.price,
      items: [toItem(p)],
    };
  }

  if (eventName === 'begin_checkout') {
    const p = payload as BeginCheckoutPayload;
    return {
      currency,
      value: p.value,
      items: [toItem({ ...p, quantity: p.quantity ?? 1 })],
    };
  }

  // purchase
  const p = payload as PurchasePayload;
  return {
    currency,
    transaction_id: p.order_number,
    value: p.value,
    shipping: p.shipping ?? 0,
    tax: p.tax ?? 0,
    items: p.items.map((it) => toItem(it)),
  };
}

// ---------------------------------------------------------------------------
// dataLayer push (client) — GTM picks this up
// ---------------------------------------------------------------------------

function pushDataLayer(
  eventName: GtmEventName,
  eventId: string,
  clientId: string,
  timestampMicros: number,
  params: Record<string, any>,
) {
  if (typeof window === 'undefined') return;
  if (!_config?.gtm_enabled) {
    debug('skip dataLayer.push (gtm disabled)', eventName);
    return;
  }
  window.dataLayer = window.dataLayer || [];
  const entry = {
    event: eventName,
    // Dedup keys — GTM tag MUST forward these to the GA4 event tag as
    // event params named `event_id`, `client_id`, `timestamp_micros`
    // so they match what the server-side MP call sends.
    event_id: eventId,
    client_id: clientId,
    timestamp_micros: timestampMicros,
    ...params,
  };
  window.dataLayer.push(entry);
  debug('dataLayer.push', entry);
}

// ---------------------------------------------------------------------------
// Server-side Measurement Protocol — fires via `ga4-mp` edge function
// (Edge function reads ga4_measurement_id + ga4_api_secret from site_settings.)
// ---------------------------------------------------------------------------

async function sendMeasurementProtocol(
  eventName: GtmEventName,
  eventId: string,
  clientId: string,
  timestampMicros: number,
  params: Record<string, any>,
  userData?: PurchasePayload['user_data'],
) {
  if (!_config?.ga4_mp_enabled) {
    debug('skip MP (ga4_mp disabled)', eventName);
    return;
  }
  try {
    const { error } = await supabase.functions.invoke('mc-ga4', {
      body: {
        event_name: eventName,
        event_id: eventId,
        client_id: clientId,
        timestamp_micros: timestampMicros,
        page_location:
          typeof window !== 'undefined' ? window.location.href : undefined,
        user_data: userData,
        params,
      },
    });
    if (error) debug('MP error', error);
    else debug('MP sent', eventName, eventId);
  } catch (err) {
    debug('MP exception', err);
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface TrackResult {
  event_id: string;
  deduped?: boolean;
}

function fireGtmEvent(
  eventName: GtmEventName,
  payload: ProductViewPayload | BeginCheckoutPayload | PurchasePayload,
  userData?: PurchasePayload['user_data'],
  presetEventId?: string,
): TrackResult {
  // Purchase guard — never fire the same transaction twice across reloads.
  if (eventName === 'purchase') {
    const txn = (payload as PurchasePayload).order_number;
    if (wasPurchaseAlreadyFired(txn)) {
      debug('skip purchase — already fired', txn);
      notifyFired({ event_name: eventName, event_id: '', client_id: '', timestamp_micros: 0, deduped: true, at: Date.now() });
      return { event_id: '', deduped: true };
    }
    markPurchaseFired(txn);
  }

  const event_id = presetEventId ?? crypto.randomUUID();

  // In-memory dedup — second call with the same id (e.g. StrictMode double
  // render, or a re-submit reusing the persisted begin_checkout id) is a no-op.
  if (_firedEventIds.has(event_id)) {
    debug('skip — event_id already fired this tab', eventName, event_id);
    notifyFired({ event_name: eventName, event_id, client_id: '', timestamp_micros: 0, deduped: true, at: Date.now() });
    return { event_id, deduped: true };
  }
  _firedEventIds.add(event_id);
  if (_firedEventIds.size > 500) {
    const first = _firedEventIds.values().next().value;
    if (first) _firedEventIds.delete(first);
  }

  const client_id =
    typeof window !== 'undefined' ? getDeviceId() : `srv.${crypto.randomUUID()}`;
  const timestamp_micros = Date.now() * 1000;

  const params = buildEventParams(eventName, payload);

  pushDataLayer(eventName, event_id, client_id, timestamp_micros, params);
  void sendMeasurementProtocol(
    eventName,
    event_id,
    client_id,
    timestamp_micros,
    params,
    userData,
  );

  notifyFired({ event_name: eventName, event_id, client_id, timestamp_micros, deduped: false, at: Date.now() });
  return { event_id };
}

export function trackProductView(payload: ProductViewPayload): TrackResult {
  return fireGtmEvent('view_item', payload);
}

export function trackBeginCheckout(payload: BeginCheckoutPayload): TrackResult {
  // Always reuse the per-product session id so repeated submissions from the
  // same checkout attempt don't double-count.
  const presetId = getOrCreateBeginCheckoutEventId(payload.product_id);
  return fireGtmEvent('begin_checkout', payload, undefined, presetId);
}

export function trackPurchase(payload: PurchasePayload): TrackResult {
  const result = fireGtmEvent('purchase', payload, payload.user_data);
  // Purchase completed — clear any begin_checkout id for items in this order
  // so a future checkout for the same product gets a fresh id.
  if (!result.deduped) {
    for (const item of payload.items) {
      clearBeginCheckoutEventId(item.product_id);
    }
  }
  return result;
}
