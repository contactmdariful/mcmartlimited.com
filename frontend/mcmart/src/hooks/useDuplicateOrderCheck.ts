import { supabase } from '@/integrations/supabase/client';

export interface DuplicateOrder {
  productName: string;
  orderNumber: string;
  status: string;
  type: 'active' | 'failed';
}

const formatPhone = (phone: string): string => {
  let f = phone.replace(/\D/g, '');
  if (f.startsWith('880')) { /* ok */ }
  else if (f.startsWith('0')) f = '880' + f.substring(1);
  else f = '880' + f;
  return f;
};

const queryOrders = async (
  phone: string,
  productIds: string[],
  statuses: string[],
  type: 'active' | 'failed'
): Promise<DuplicateOrder[]> => {
  const { data: orders, error } = await supabase
    .from('orders')
    .select('id, order_number, status')
    .eq('customer_phone', phone)
    .in('status', statuses as any)
    .eq('is_deleted', false);

  if (error || !orders || orders.length === 0) return [];

  const { data: orderItems, error: itemsError } = await supabase
    .from('order_items')
    .select('order_id, product_id, product_name')
    .in('order_id', orders.map(o => o.id))
    .in('product_id', productIds);

  if (itemsError || !orderItems || orderItems.length === 0) return [];

  const orderMap = new Map(orders.map(o => [o.id, o]));
  const duplicates: DuplicateOrder[] = [];
  const seen = new Set<string>();

  for (const item of orderItems) {
    const order = orderMap.get(item.order_id);
    if (!order) continue;
    const key = `${item.product_id}_${order.order_number}`;
    if (seen.has(key)) continue;
    seen.add(key);
    duplicates.push({
      productName: item.product_name,
      orderNumber: order.order_number,
      status: order.status,
      type,
    });
  }

  return duplicates;
};

export const checkDuplicateOrders = async (
  phone: string,
  productIds: string[]
): Promise<DuplicateOrder[]> => {
  if (!phone || productIds.length === 0) return [];

  const formattedPhone = formatPhone(phone);

  const [active, failed] = await Promise.all([
    queryOrders(formattedPhone, productIds, ['pending', 'confirmed', 'shipped'], 'active'),
    queryOrders(formattedPhone, productIds, ['cancelled', 'returned'], 'failed'),
  ]);

  return [...active, ...failed];
};
