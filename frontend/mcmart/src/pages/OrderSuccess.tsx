import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import OrderSuccessView from '@/components/checkout/OrderSuccessView';
import { trackPurchaseClient } from '@/lib/tracking';

interface OrderData {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: Array<{ productName: string; size: string; quantity: number; price: number; image?: string }>;
  subtotal: number;
  shippingCost: number;
  total: number;
  shippingZone: 'inside_dhaka' | 'outside_dhaka';
}

const OrderSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orderNumber = searchParams.get('order');
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const purchaseFiredRef = useRef(false);

  // Fire fallback Purchase as soon as we know the order — covers refresh / closed-tab cases.
  // Same eventId (`purchase:{orderNumber}`) Meta/GA4/TikTok dedupes against the
  // checkout-time event so duplicates collapse into one conversion.
  const fireFallbackPurchase = (data: OrderData) => {
    if (purchaseFiredRef.current) return;
    purchaseFiredRef.current = true;
    trackPurchaseClient({
      order_number: data.orderNumber,
      value: data.total,
      shipping: data.shippingCost,
      items: data.items.map((i) => ({
        product_id: (i as any).productId || data.orderNumber,
        product_name: i.productName,
        price: i.price,
        quantity: i.quantity,
      })),
      user_data: {
        name: data.customerName,
        phone: data.customerPhone,
      },
    });
  };

  useEffect(() => {
    if (!orderNumber) {
      navigate('/', { replace: true });
      return;
    }

    const cached = sessionStorage.getItem(`order_success_${orderNumber}`);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setOrderData(parsed);
        setLoading(false);
        sessionStorage.removeItem(`order_success_${orderNumber}`);
        fireFallbackPurchase(parsed);
        return;
      } catch {}
    }

    const fetchOrder = async () => {
      try {
        const { data: order } = await supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('order_number', orderNumber)
          .single();

        if (order) {
          const data: OrderData = {
            orderNumber: order.order_number,
            customerName: order.customer_name,
            customerPhone: order.customer_phone,
            customerAddress: order.customer_address,
            items: (order.order_items || []).map((item: any) => ({
              productName: item.product_name,
              size: item.size || '',
              quantity: item.quantity,
              price: item.product_price,
            })),
            subtotal: order.subtotal,
            shippingCost: order.shipping_cost,
            total: order.total,
            shippingZone: order.shipping_zone as 'inside_dhaka' | 'outside_dhaka',
          };
          setOrderData(data);
          fireFallbackPurchase(data);
        }
      } catch {}
      setLoading(false);
    };

    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderNumber, navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-background to-primary/5">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-background to-primary/5 text-muted-foreground">
        অর্ডার খুঁজে পাওয়া যায়নি।
      </div>
    );
  }

  return (
    <OrderSuccessView
      orderNumber={orderData.orderNumber}
      customerName={orderData.customerName}
      customerPhone={orderData.customerPhone}
      customerAddress={orderData.customerAddress}
      items={orderData.items}
      subtotal={orderData.subtotal}
      shippingCost={orderData.shippingCost}
      total={orderData.total}
      shippingZone={orderData.shippingZone}
    />
  );
};

export default OrderSuccess;
