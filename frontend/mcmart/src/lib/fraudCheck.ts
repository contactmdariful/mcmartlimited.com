import { supabase } from '@/integrations/supabase/client';

export interface FraudRatingResponse {
  success: boolean;
  rating?: number;
  totalDeliveries?: number;
  source?: 'courier' | 'internal' | 'new_customer';
  message?: string;
  requiresAdvancePayment?: boolean;
  advancePaymentType?: 'shipping' | 'full' | null;
  advancePaymentAmount?: number;
  thresholdPercentage?: number;
  decisionReason?: string;
  gatewayConfigured?: boolean;
  /** Coarse verdict returned to public (non-staff) callers instead of raw counts. */
  customerType?: 'new' | 'good' | 'low';
  isFallback?: boolean;
}

/**
 * Calls the courier history function to get a fraud rating + advance-payment
 * decision. Returns null on any failure (caller should treat as "no advance
 * payment required" so checkout never breaks).
 */
export async function getFraudRating(args: {
  phone: string;
  orderTotal: number;
  shippingCost: number;
}): Promise<FraudRatingResponse | null> {
  try {
    // Check if fraud feature is enabled (public-safe RPC; no credentials exposed)
    const { data: enabledFlag } = await supabase.rpc('get_fraud_check_enabled');
    if (enabledFlag === false) return null;

    const { data, error } = await supabase.functions.invoke('mc-courier-check', {
      body: {
        phone: args.phone,
        orderTotal: args.orderTotal,
        shippingCost: args.shippingCost,
      },
    });
    if (error) {
      console.warn('Fraud rating check failed:', error);
      return null;
    }
    return data as FraudRatingResponse;
  } catch (err) {
    console.warn('Fraud rating check error:', err);
    return null;
  }
}

export type AdvancePaymentErrorCode =
  | 'GATEWAY_NOT_CONFIGURED'
  | 'GATEWAY_ERROR'
  | 'NETWORK_ERROR';

export interface AdvancePaymentResult {
  paymentUrl: string | null;
  errorCode?: AdvancePaymentErrorCode;
  errorMessage?: string;
}

/**
 * Initiate UddoktaPay flow for an order requiring advance payment.
 * Returns a structured result so callers can distinguish "gateway not
 * configured" from generic gateway errors and react accordingly.
 */
export async function createAdvancePayment(args: {
  orderId: string;
  orderNumber: string;
  amount: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
}): Promise<AdvancePaymentResult> {
  try {
    const origin = window.location.origin;
    const { data, error } = await supabase.functions.invoke('uddoktapay', {
      body: {
        action: 'create',
        order_id: args.orderId,
        amount: args.amount,
        customer_name: args.customerName,
        customer_phone: args.customerPhone,
        customer_email: args.customerEmail || `${args.customerPhone}@mcmartlimited.com`,
        // Pass both order number AND invoice_id placeholder. UddoktaPay appends
        // invoice_id automatically to the redirect URL — keeping `order` as a
        // fallback lets PaymentSuccess verify even if invoice_id is missing.
        redirect_url: `${origin}/payment-success?order=${encodeURIComponent(args.orderNumber)}`,
        cancel_url: `${origin}/payment-cancel`,
      },
    });

    if (error) {
      console.error('Failed to create advance payment:', error);
      return { paymentUrl: null, errorCode: 'NETWORK_ERROR', errorMessage: error.message };
    }

    if (!data?.success || !data?.payment_url) {
      const msg = String(data?.message || '');
      const isNotConfigured =
        /not enabled/i.test(msg) ||
        /api key not configured/i.test(msg) ||
        /not configured/i.test(msg);
      return {
        paymentUrl: null,
        errorCode: isNotConfigured ? 'GATEWAY_NOT_CONFIGURED' : 'GATEWAY_ERROR',
        errorMessage: msg || 'Failed to create payment',
      };
    }

    return { paymentUrl: data.payment_url as string };
  } catch (err) {
    console.error('Advance payment error:', err);
    return {
      paymentUrl: null,
      errorCode: 'NETWORK_ERROR',
      errorMessage: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

/**
 * Admin helper: validate UddoktaPay credentials WITHOUT enabling the gateway.
 * Returns { ok, message } so admin can show a green/red toast in Settings.
 */
export async function testPaymentGatewayConnection(args: {
  apiKey: string;
  apiUrl: string;
}): Promise<{ ok: boolean; message: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('uddoktapay', {
      body: { action: 'test', api_key: args.apiKey, api_url: args.apiUrl },
    });
    if (error) return { ok: false, message: error.message };
    return { ok: !!data?.success, message: String(data?.message || (data?.success ? 'OK' : 'Unknown error')) };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Network error' };
  }
}
