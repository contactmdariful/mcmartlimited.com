import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface BrandingContact {
  contact_phone?: string | null;
  whatsapp_number?: string | null;
}

/**
 * Store contact numbers from `branding`. Shared by the checkout phone-rating
 * notice and the OTP modal so a page sends one request instead of two.
 */
export const useBrandingContact = () =>
  useQuery({
    queryKey: ['branding-contact'],
    staleTime: 10 * 60 * 1000,
    queryFn: async (): Promise<BrandingContact> => {
      const { data } = await supabase
        .from('branding')
        .select('contact_phone, whatsapp_number')
        .maybeSingle();
      return data || {};
    },
  });
