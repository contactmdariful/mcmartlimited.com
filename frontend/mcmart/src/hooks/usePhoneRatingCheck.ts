import { useEffect, useRef, useState } from 'react';
import { getFraudRating, type FraudRatingResponse } from '@/lib/fraudCheck';
import {
  classifyCustomerRating,
  normalizeBdPhone,
  NORMALIZED_BD_PHONE_REGEX,
  type RatingClassification,
} from '@/lib/customerRating';

export type PhoneRatingStatus =
  | 'idle'
  | 'checking'
  | 'good'
  | 'low'
  | 'new'
  | 'error';

export interface PhoneRatingState extends RatingClassification {
  status: PhoneRatingStatus;
  /** Normalized phone (8801XXXXXXXXX) the result corresponds to. */
  phone?: string;
  /** Convenience aliases kept for legacy consumers. */
  rating?: number;
  totalDeliveries?: number;
  requiresAdvance: boolean;
  advanceAmount: number;
  /** Legacy camelCase alias of {@link gateway_configured}. */
  gatewayConfigured: boolean;
  message?: string;
}

const IDLE_CLASSIFICATION: RatingClassification = {
  customer_type: 'error',
  total_orders: 0,
  successful_orders: 0,
  cancelled_orders: 0,
  success_rate: 0,
  threshold: 60,
  requires_advance_payment: false,
  advance_payment_amount: 0,
  gateway_configured: true,
  required_action: 'allow_order',
  message_bn: '',
};

const IDLE: PhoneRatingState = {
  ...IDLE_CLASSIFICATION,
  status: 'idle',
  requiresAdvance: false,
  advanceAmount: 0,
  gatewayConfigured: true,
};

// In-memory TTL cache: stale entries can't stick around if the backend data
// or admin threshold changes mid-session.
const CACHE_TTL_MS = 60 * 1000;
interface CacheEntry { result: FraudRatingResponse; ts: number; }
const sessionCache = new Map<string, CacheEntry>();

function readCache(phone: string): FraudRatingResponse | null {
  const entry = sessionCache.get(phone);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    sessionCache.delete(phone);
    return null;
  }
  return entry.result;
}

function statusFromType(t: RatingClassification['customer_type']): PhoneRatingStatus {
  return t; // 'new' | 'good' | 'low' | 'error' map 1:1
}

function buildState(
  result: FraudRatingResponse | null,
  normalizedPhone: string,
  orderTotal: number,
  shippingCost: number,
): PhoneRatingState {
  const cls = classifyCustomerRating(result);

  // Re-derive amount from CURRENT totals so quantity/district changes after
  // the rating was fetched stay accurate.
  let advanceAmount = cls.advance_payment_amount;
  if (cls.customer_type === 'low' && result) {
    if (result.advancePaymentType === 'full') {
      advanceAmount = Math.max(0, Math.round(orderTotal));
    } else if (result.advancePaymentType === 'shipping') {
      advanceAmount = Math.max(0, Math.round(shippingCost));
    }
  }

  return {
    ...cls,
    advance_payment_amount: advanceAmount,
    status: statusFromType(cls.customer_type),
    phone: normalizedPhone,
    rating: result?.rating,
    totalDeliveries: result?.totalDeliveries,
    requiresAdvance: cls.customer_type === 'low',
    advanceAmount,
    gatewayConfigured: cls.gateway_configured,
    message: cls.message_bn,
  };
}

/**
 * Reactive courier/customer rating check used by every landing checkout.
 * Debounces the request, normalizes BD phone formats, and exposes a UI-
 * friendly classification (status + customer_type + required_action).
 */
export function usePhoneRatingCheck(
  rawPhone: string,
  orderTotal: number,
  shippingCost: number,
): PhoneRatingState {
  const [state, setState] = useState<PhoneRatingState>(IDLE);
  const lastRequestedPhoneRef = useRef<string>('');

  useEffect(() => {
    const normalized = normalizeBdPhone(rawPhone);
    if (!NORMALIZED_BD_PHONE_REGEX.test(normalized)) {
      setState(IDLE);
      lastRequestedPhoneRef.current = '';
      return;
    }

    // Use cached result synchronously when fresh.
    const cached = readCache(normalized);
    if (cached && lastRequestedPhoneRef.current === normalized) {
      setState(buildState(cached, normalized, orderTotal, shippingCost));
      return;
    }

    let cancelled = false;
    setState((s) => ({ ...s, status: 'checking' }));

    const t = setTimeout(async () => {
      const result = await getFraudRating({
        phone: normalized,
        orderTotal,
        shippingCost,
      });
      if (cancelled) return;
      lastRequestedPhoneRef.current = normalized;

      if (!result) {
        setState(buildState(null, normalized, orderTotal, shippingCost));
        return;
      }
      sessionCache.set(normalized, { result, ts: Date.now() });
      setState(buildState(result, normalized, orderTotal, shippingCost));
    }, 600);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // We intentionally re-run only when the phone changes; total/shipping
    // changes are applied via the synchronous cached path below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawPhone]);

  // Refresh derived advance-amount when totals change without re-hitting the
  // edge function.
  useEffect(() => {
    const normalized = normalizeBdPhone(rawPhone);
    if (!NORMALIZED_BD_PHONE_REGEX.test(normalized)) return;
    const cached = readCache(normalized);
    if (!cached) return;
    setState(buildState(cached, normalized, orderTotal, shippingCost));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderTotal, shippingCost]);

  return state;
}
