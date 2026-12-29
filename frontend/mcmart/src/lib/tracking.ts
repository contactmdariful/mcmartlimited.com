/**
 * Multi-platform tracking fan-out.
 *
 * Fires the same conversion event on Meta Pixel + GA4/GTM + TikTok with a
 * shared `event_id` per call so browser ↔ server events dedup correctly.
 *
 * Each platform call is wrapped in try/catch so one platform failing
 * (no pixel id, edge fn down, etc.) never affects the others or checkout.
 */

import { trackMetaEvent } from '@/lib/metaPixel';
import {
  trackProductView,
  trackBeginCheckout,
  trackPurchase as gtmTrackPurchase,
} from '@/lib/gtm';
import { trackTikTokEvent } from '@/lib/tiktok';

const DEFAULT_SITE_URL = 'https://mcmartlimited.com';
const CURRENCY = 'BDT';

function safeEventSourceUrl(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const { pathname, search } = new URL(window.location.href);
    return `${DEFAULT_SITE_URL}${pathname}${search}`;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

function safe<T>(fn: () => T | Promise<T>, label: string): void {
  try {
    const result = fn();
    if (result && typeof (result as any).catch === 'function') {
      (result as Promise<unknown>).catch((err) => {
        console.warn(`[tracking] ${label} failed:`, err);
      });
    }
  } catch (err) {
    console.warn(`[tracking] ${label} failed:`, err);
  }
}

export interface TrackProductPayload {
  product_id: string;
  product_name: string;
  price: number;
  category?: string;
  brand?: string;
}

export interface TrackCheckoutPayload extends TrackProductPayload {
  quantity: number;
  value: number;
}

export interface TrackPurchasePayload {
  order_number: string;
  value: number;
  shipping?: number;
  items: Array<TrackProductPayload & { quantity: number }>;
  user_data?: {
    name?: string;
    phone?: string;
    email?: string;
  };
}

// ---------------------------------------------------------------------------
// ViewContent — fires when a product landing page loads.
// ---------------------------------------------------------------------------

export function trackViewContent(p: TrackProductPayload): void {
  const eventSourceUrl = safeEventSourceUrl();

  safe(() => trackMetaEvent('ViewContent', {
    content_ids: [p.product_id],
    content_name: p.product_name,
    content_type: 'product',
    content_category: p.category,
    value: p.price,
    currency: CURRENCY,
  }, { eventSourceUrl }), 'meta:ViewContent');

  safe(() => trackProductView({
    product_id: p.product_id,
    product_name: p.product_name,
    category: p.category,
    brand: p.brand,
    price: p.price,
    currency: CURRENCY,
  }), 'ga4:view_item');

  safe(() => trackTikTokEvent('ViewContent', {
    contents: [{
      content_id: p.product_id,
      content_name: p.product_name,
      content_category: p.category,
      brand: p.brand,
      price: p.price,
      quantity: 1,
    }],
    value: p.price,
    currency: CURRENCY,
  }, { eventSourceUrl }), 'tiktok:ViewContent');
}

// ---------------------------------------------------------------------------
// AddToCart — fires when user engages the primary CTA / opens checkout sheet.
// One-shot per session per product to avoid spammy duplicates.
// ---------------------------------------------------------------------------

const ADD_TO_CART_FIRED = new Set<string>();

export function trackAddToCart(p: TrackCheckoutPayload): void {
  const fireKey = p.product_id;
  if (ADD_TO_CART_FIRED.has(fireKey)) return;
  ADD_TO_CART_FIRED.add(fireKey);

  const eventSourceUrl = safeEventSourceUrl();
  const eventId = `addtocart:${p.product_id}:${Date.now()}`;

  safe(() => trackMetaEvent('AddToCart', {
    content_ids: [p.product_id],
    content_name: p.product_name,
    content_type: 'product',
    content_category: p.category,
    contents: [{ id: p.product_id, quantity: p.quantity, item_price: p.price }],
    num_items: p.quantity,
    value: p.value,
    currency: CURRENCY,
  }, { eventId, eventSourceUrl }), 'meta:AddToCart');

  safe(() => trackTikTokEvent('AddToCart', {
    contents: [{
      content_id: p.product_id,
      content_name: p.product_name,
      content_category: p.category,
      brand: p.brand,
      price: p.price,
      quantity: p.quantity,
    }],
    value: p.value,
    currency: CURRENCY,
  }, { eventId, eventSourceUrl }), 'tiktok:AddToCart');
}

// ---------------------------------------------------------------------------
// InitiateCheckout — fires when checkout is engaged (first valid phone, or
// CTA click for the floating sheet).
// ---------------------------------------------------------------------------

export function trackInitiateCheckout(p: TrackCheckoutPayload): void {
  const eventSourceUrl = safeEventSourceUrl();

  safe(() => trackMetaEvent('InitiateCheckout', {
    content_ids: [p.product_id],
    content_name: p.product_name,
    content_type: 'product',
    contents: [{ id: p.product_id, quantity: p.quantity, item_price: p.price }],
    num_items: p.quantity,
    value: p.value,
    currency: CURRENCY,
  }, { eventSourceUrl }), 'meta:InitiateCheckout');

  safe(() => trackBeginCheckout({
    product_id: p.product_id,
    product_name: p.product_name,
    category: p.category,
    brand: p.brand,
    price: p.price,
    quantity: p.quantity,
    value: p.value,
    currency: CURRENCY,
  }), 'ga4:begin_checkout');

  safe(() => trackTikTokEvent('InitiateCheckout', {
    contents: [{
      content_id: p.product_id,
      content_name: p.product_name,
      content_category: p.category,
      brand: p.brand,
      price: p.price,
      quantity: p.quantity,
    }],
    value: p.value,
    currency: CURRENCY,
  }, { eventSourceUrl }), 'tiktok:InitiateCheckout');
}

// ---------------------------------------------------------------------------
// Purchase (CLIENT-SIDE).
//
// IMPORTANT: Meta `Purchase` is intentionally NOT fired here. The Facebook
// Purchase event is sent server-side ONLY when an admin marks the order as
// `confirmed` (see `meta-purchase-confirm` edge function). This client helper
// only fires GA4 + TikTok at order-submit / success-page time so reporting
// for those platforms still works in real time.
//
// Shared `event_id` (`purchase:{order_number}`) is preserved so that if Meta
// is re-enabled in the future the dedup contract still holds.
// ---------------------------------------------------------------------------

export function trackPurchaseClient(p: TrackPurchasePayload): void {
  const eventSourceUrl = safeEventSourceUrl();
  const eventId = `purchase:${p.order_number}`;

  safe(() => gtmTrackPurchase({
    order_number: p.order_number,
    value: p.value,
    shipping: p.shipping,
    currency: CURRENCY,
    items: p.items.map((i) => ({
      product_id: i.product_id,
      product_name: i.product_name,
      category: i.category,
      brand: i.brand,
      price: i.price,
      quantity: i.quantity,
      currency: CURRENCY,
    })),
    user_data: {
      name: p.user_data?.name,
      phone: p.user_data?.phone,
      email: p.user_data?.email,
    },
  }), 'ga4:purchase');

  safe(() => trackTikTokEvent('CompletePayment', {
    contents: p.items.map((i) => ({
      content_id: i.product_id,
      content_name: i.product_name,
      content_category: i.category,
      brand: i.brand,
      price: i.price,
      quantity: i.quantity,
    })),
    value: p.value,
    currency: CURRENCY,
    order_id: p.order_number,
  }, {
    eventId,
    eventSourceUrl,
    userData: {
      phone: p.user_data?.phone,
      email: p.user_data?.email,
    },
  }), 'tiktok:CompletePayment');
}

// ---------------------------------------------------------------------------
// Server-side Meta Purchase trigger (admin confirmation only).
// Called from the admin Orders page after status flips to `confirmed`.
// All hashing, attribution lookup and CAPI delivery happens inside the
// `meta-purchase-confirm` edge function — the browser only triggers it.
// ---------------------------------------------------------------------------

export interface MetaPurchaseConfirmResult {
  success: boolean;
  skipped?: boolean;
  reason?: string;
  status?: string;
  error?: string;
}

export async function triggerMetaPurchaseConfirm(
  orderId: string,
  opts: { force?: boolean } = {},
): Promise<MetaPurchaseConfirmResult> {
  const { supabase } = await import('@/integrations/supabase/client');
  try {
    const { data, error } = await supabase.functions.invoke('mc-meta-purchase', {
      body: { order_id: orderId, force: !!opts.force },
    });
    if (error) {
      return { success: false, error: error.message || 'invoke_failed' };
    }
    return (data as MetaPurchaseConfirmResult) ?? { success: false, error: 'empty_response' };
  } catch (err: any) {
    return { success: false, error: err?.message || 'unknown_error' };
  }
}


// ---------------------------------------------------------------------------
// Unified order-confirmation flow. Every UI path that flips an order to
// `confirmed` MUST route through this helper — no direct meta-capi calls.
// The Purchase dispatch itself is idempotent inside meta-purchase-confirm.
// ---------------------------------------------------------------------------
export async function triggerOrderConfirmationFlow(
  orderId: string,
  opts: { force?: boolean } = {},
): Promise<MetaPurchaseConfirmResult> {
  return await triggerMetaPurchaseConfirm(orderId, opts);
}





// ---------------------------------------------------------------------------
// Server-side custom CAPI events for order lifecycle.
// Fires `OrderConfirmed` or `OrderShipping` via the `meta-order-status`
// edge function. Idempotent — the function refuses double-fire unless force.
// ---------------------------------------------------------------------------

export type OrderStatusEvent = 'OrderConfirmed' | 'OrderShipping' | 'OrderCanceled' | 'OrderReturned';

export interface OrderStatusEventResult {
  success: boolean;
  skipped?: boolean;
  reason?: string;
  status?: string;
  event_id?: string;
  error?: string;
}

export async function triggerOrderStatusEvent(
  orderId: string,
  eventType: OrderStatusEvent,
  opts: { force?: boolean } = {},
): Promise<OrderStatusEventResult> {
  const { supabase } = await import('@/integrations/supabase/client');
  try {
    const { data, error } = await supabase.functions.invoke('mc-meta-status', {
      body: { order_id: orderId, event_type: eventType, force: !!opts.force },
    });
    if (error) return { success: false, error: error.message || 'invoke_failed' };
    return (data as OrderStatusEventResult) ?? { success: false, error: 'empty_response' };
  } catch (err: any) {
    return { success: false, error: err?.message || 'unknown_error' };
  }
}
