// Order submission goes to the backend region that sits next to the
// database. Without pinning, the order function runs in the region nearest
// the visitor and every one of its database checks pays a cross-region trip,
// which made "Order submit" take 5-7 seconds.
import { FunctionRegion } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export const ORDER_FUNCTION_REGION = FunctionRegion.ApSoutheast1;

export function submitOrder(body: Record<string, unknown>) {
  return supabase.functions.invoke('mc-create-order', { body, region: ORDER_FUNCTION_REGION });
}

let warmed = false;
/** Wake the order function while the visitor is still typing, so the real
 *  submit does not wait for it to start. Sent at most once per page load. */
export function warmOrderFunction() {
  if (warmed) return;
  warmed = true;
  supabase.functions
    .invoke('mc-create-order', { method: 'GET', region: ORDER_FUNCTION_REGION })
    .catch(() => {});
}

const checkedPhones = new Set<string>();
/** Look up the customer's courier delivery history as soon as a valid phone
 *  is entered. The backend keeps the result for a few hours, so the submit
 *  reads it instantly instead of waiting on the courier services. */
export function prefetchCustomerCheck(phone: string) {
  const digits = (phone || '').replace(/\D/g, '');
  if (!/^(?:880|0)?1[3-9]\d{8}$/.test(digits) || checkedPhones.has(digits)) return;
  checkedPhones.add(digits);
  supabase.functions
    .invoke('mc-courier-check', { body: { phone: digits }, region: ORDER_FUNCTION_REGION })
    .catch(() => {});
}
