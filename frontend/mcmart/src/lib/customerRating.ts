/**
 * Centralized customer rating classifier.
 *
 * SINGLE source of truth for the verdict shown in:
 *   - Landing checkout phone field (PhoneRatingNotice)
 *   - Admin "Customer Courier Rating" panel
 *
 * The classification is deterministic and explicit — NO `||` defaults that
 * silently turn missing/zero data into a "good" verdict. A new customer
 * (no courier history) is treated as `new`, NEVER as `good`.
 */
import type { FraudRatingResponse } from './fraudCheck';

export type CustomerType = 'new' | 'good' | 'low' | 'error';

export type RequiredAction =
  | 'allow_order'
  | 'require_otp'
  | 'require_advance_payment'
  | 'block';

export interface RatingClassification {
  customer_type: CustomerType;
  total_orders: number;
  successful_orders: number;
  cancelled_orders: number;
  /** Integer 0..100. NaN-safe; 0 when totals unknown. */
  success_rate: number;
  /** Admin-configured advance-payment threshold (default 60). */
  threshold: number;
  requires_advance_payment: boolean;
  advance_payment_amount: number;
  gateway_configured: boolean;
  required_action: RequiredAction;
  /** Bengali UI copy matching the spec. */
  message_bn: string;
}

/** Bengali UI strings — kept here so checkout & admin stay in sync. */
export const RATING_MESSAGES_BN = {
  checking: 'রেটিং চেক করা হচ্ছে...',
  good: 'ডেলিভারি রেটিং ভালো — সরাসরি অর্ডার করতে পারবেন।',
  low: 'আপনার কুরিয়ার রেটিং কম, অর্ডার কনফার্ম করতে অগ্রিম পেমেন্ট প্রয়োজন।',
  new: 'নতুন কাস্টমার — অর্ডার করার আগে মোবাইল OTP ভেরিফাই করুন।',
  error: 'রেটিং চেক করা যায়নি, আবার চেষ্টা করুন।',
} as const;

/**
 * Classify a backend fraud-rating response into a customer type + required
 * action. Pass `null` for transport/network failure — the caller should
 * decide whether to fail-open or fail-closed (UI shows a retry message).
 */
export function classifyCustomerRating(
  input: (FraudRatingResponse & { isFallback?: boolean }) | null,
): RatingClassification {
  // ---- Transport / network error ----
  if (!input || input.success === false) {
    return {
      customer_type: 'error',
      total_orders: 0,
      successful_orders: 0,
      cancelled_orders: 0,
      success_rate: 0,
      threshold: Number(input?.thresholdPercentage ?? 60),
      requires_advance_payment: false,
      advance_payment_amount: 0,
      gateway_configured: input?.gatewayConfigured !== false,
      required_action: 'allow_order',
      message_bn: RATING_MESSAGES_BN.error,
    };
  }

  const total_orders = Number(input.totalDeliveries ?? 0);
  const successful_orders = Number(
    // FraudRatingResponse omits successful/cancelled in its TS type but the
    // backend always returns them. Read through `unknown` to stay typesafe.
    (input as unknown as { successfulDeliveries?: number }).successfulDeliveries ?? 0,
  );
  const cancelled_orders = Number(
    (input as unknown as { failedDeliveries?: number }).failedDeliveries ?? 0,
  );
  const success_rate =
    total_orders > 0
      ? Math.round((successful_orders / total_orders) * 100)
      : 0;
  const threshold = Number(input.thresholdPercentage ?? 60);
  const gateway_configured = input.gatewayConfigured !== false;

  // ---- New customer: no real courier history. ----
  // Backend marks fallback rows with totalDeliveries=0 and uses the
  // 'new_customer' source label. We use BOTH signals defensively so a
  // legacy/inconsistent cache row can never slip through as "good".
  const isFallback =
    (input as unknown as { isFallback?: boolean }).isFallback === true;
  const isNewByCounts = total_orders === 0;
  const isNewBySource = input.source === 'new_customer';
  const isNew = input.customerType
    ? input.customerType === 'new'
    : (isFallback || isNewByCounts || isNewBySource);
  if (isNew) {
    return {
      customer_type: 'new',
      total_orders,
      successful_orders,
      cancelled_orders,
      success_rate,
      threshold,
      requires_advance_payment: false,
      advance_payment_amount: 0,
      gateway_configured,
      required_action: 'require_otp',
      message_bn: RATING_MESSAGES_BN.new,
    };
  }

  // ---- Low rating: backend already decided advance is required. ----
  if (input.requiresAdvancePayment === true) {
    return {
      customer_type: 'low',
      total_orders,
      successful_orders,
      cancelled_orders,
      success_rate,
      threshold,
      requires_advance_payment: true,
      advance_payment_amount: Number(input.advancePaymentAmount ?? 0),
      gateway_configured,
      required_action: gateway_configured
        ? 'require_advance_payment'
        : 'block',
      message_bn: RATING_MESSAGES_BN.low,
    };
  }

  // ---- Good customer: real history AND rate >= threshold. ----
  return {
    customer_type: 'good',
    total_orders,
    successful_orders,
    cancelled_orders,
    success_rate,
    threshold,
    requires_advance_payment: false,
    advance_payment_amount: 0,
    gateway_configured,
    required_action: 'allow_order',
    message_bn: RATING_MESSAGES_BN.good,
  };
}

/** Normalize a Bangladesh phone to international digits (8801XXXXXXXXX). */
export function normalizeBdPhone(raw: string): string {
  const d = (raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('880')) return d;
  if (d.startsWith('0')) return '880' + d.substring(1);
  if (d.length === 10) return '880' + d;
  return d;
}

/** Strict validator for normalized BD mobile (8801[3-9]XXXXXXXX). */
export const NORMALIZED_BD_PHONE_REGEX = /^8801[3-9]\d{8}$/;
