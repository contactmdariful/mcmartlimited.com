import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Banner, SiteSettings, ShippingRates, SiteInfo } from '@/types/database';
import { DEFAULT_SHIPPING_RATES } from '@/lib/shipping';
import { getPublicSiteSetting } from '@/lib/publicSiteSettings';

export const useBanners = () => {
  return useQuery({
    queryKey: ['banners'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('banners')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      return data as Banner[];
    },
  });
};

export const useShippingRates = () => {
  return useQuery({
    queryKey: ['shipping-rates'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const data = await getPublicSiteSetting('shipping_rates');
      
      if (!data?.value) {
        return DEFAULT_SHIPPING_RATES;
      }
      const raw = data.value as unknown as Partial<ShippingRates>;
      return {
        inside_dhaka: typeof raw.inside_dhaka === 'number' && Number.isFinite(raw.inside_dhaka)
          ? Math.max(0, raw.inside_dhaka)
          : DEFAULT_SHIPPING_RATES.inside_dhaka,
        outside_dhaka: typeof raw.outside_dhaka === 'number' && Number.isFinite(raw.outside_dhaka)
          ? Math.max(0, raw.outside_dhaka)
          : DEFAULT_SHIPPING_RATES.outside_dhaka,
      };
    },
  });
};

export const useSiteInfo = () => {
  return useQuery({
    queryKey: ['site-info'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const data = await getPublicSiteSetting('site_info');
      
      if (!data) {
        return {
          name_en: 'MC Mart Limited',
          name_bn: 'এমসি মার্ট লিমিটেড',
          phone: '',
          email: '',
          address: '',
        };
      }
      
      return data.value as unknown as SiteInfo;
    },
  });
};

export interface AdvancePaymentConfig {
  is_enabled: boolean;
  threshold_percentage: number;
  payment_type: 'shipping' | 'full';
}

export const useAdvancePaymentConfig = () => {
  return useQuery({
    queryKey: ['advance-payment-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('key', 'advance_payment_config')
        .maybeSingle();

      if (error) throw error;
      
      if (!data) {
        return {
          is_enabled: false,
          threshold_percentage: 60,
          payment_type: 'shipping' as const,
        };
      }
      
      return data.value as unknown as AdvancePaymentConfig;
    },
  });
};

export interface PaymentGatewayConfig {
  is_enabled: boolean;
  is_sandbox: boolean;
  uddoktapay_api_key: string;
  uddoktapay_api_url: string;
}

export const usePaymentGatewayConfig = () => {
  return useQuery({
    queryKey: ['payment-gateway-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('key', 'payment_gateway_public')
        .maybeSingle();

      if (error) throw error;
      
      if (!data) {
        return {
          is_enabled: false,
          is_sandbox: true,
          uddoktapay_api_key: '',
          uddoktapay_api_url: 'https://sandbox.uddoktapay.com/api',
        };
      }
      
      return data.value as unknown as PaymentGatewayConfig;
    },
  });
};

export interface OrderLimitConfig {
  is_enabled: boolean;
  time_window_hours: number;
  max_orders: number;
}

export const useOrderLimitConfig = () => {
  return useQuery({
    queryKey: ['order-limit-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('key', 'order_limit_config')
        .maybeSingle();

      if (error) throw error;
      
      if (!data) {
        return {
          is_enabled: true,
          time_window_hours: 24,
          max_orders: 1,
        };
      }
      
      return data.value as unknown as OrderLimitConfig;
    },
  });
};

export const useCheckoutOtpConfig = () => {
  return useQuery({
    queryKey: ['checkout-otp-config'],
    queryFn: async () => {
      const data = await getPublicSiteSetting('checkout_otp_config');
      
      if (!data) {
        return true; // default: OTP enabled
      }
      
      const config = data.value as unknown as { checkout_otp_enabled?: boolean };
      return config.checkout_otp_enabled ?? true;
    },
  });
};
