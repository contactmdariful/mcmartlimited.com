import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { getPublicSiteSetting } from '@/lib/publicSiteSettings';

export type CallShowPage = 'landing' | 'checkout' | 'thank_you' | 'all';
export type CallPosition = 'bottom-right' | 'bottom-left';
export type CallDesktopMode = 'floating' | 'header_footer' | 'hidden';

export interface CallCenterConfig {
  enabled: boolean;
  number: string;
  label: string;
  subtitle: string;
  position: CallPosition;
  mobileOnly: boolean;
  desktopMode: CallDesktopMode;
  showPages: CallShowPage[];
}

export const DEFAULT_CALL_CONFIG: CallCenterConfig = {
  enabled: false,
  number: '',
  label: 'Call Now',
  subtitle: 'কথা বলতে কল করুন',
  position: 'bottom-right',
  mobileOnly: false,
  desktopMode: 'floating',
  showPages: ['landing', 'checkout', 'thank_you'],
};

const SETTINGS_KEY = 'call_center_config' as const;

const sanitize = (raw: any): CallCenterConfig => {
  if (!raw || typeof raw !== 'object') return DEFAULT_CALL_CONFIG;
  return {
    enabled: !!raw.enabled,
    number: typeof raw.number === 'string' ? raw.number : '',
    label: typeof raw.label === 'string' && raw.label ? raw.label : DEFAULT_CALL_CONFIG.label,
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : DEFAULT_CALL_CONFIG.subtitle,
    position: raw.position === 'bottom-left' ? 'bottom-left' : 'bottom-right',
    mobileOnly: !!raw.mobileOnly,
    desktopMode:
      raw.desktopMode === 'hidden' || raw.desktopMode === 'header_footer'
        ? raw.desktopMode
        : 'floating',
    showPages: Array.isArray(raw.showPages) && raw.showPages.length
      ? raw.showPages.filter((p: any): p is CallShowPage =>
          p === 'landing' || p === 'checkout' || p === 'thank_you' || p === 'all',
        )
      : DEFAULT_CALL_CONFIG.showPages,
  };
};

export const useCallCenterConfig = () =>
  useQuery({
    queryKey: ['call-center-config'],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<CallCenterConfig> => {
      const data = await getPublicSiteSetting(SETTINGS_KEY);
      return sanitize(data?.value);
    },
  });

export const useSaveCallCenterConfig = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (cfg: CallCenterConfig) => {
      const value = sanitize(cfg) as unknown as Json;
      const { data: existing } = await supabase
        .from('site_settings')
        .select('id')
        .eq('key', SETTINGS_KEY)
        .maybeSingle();
      if (existing) {
        const { error } = await supabase
          .from('site_settings')
          .update({ value })
          .eq('key', SETTINGS_KEY);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('site_settings')
          .insert({ key: SETTINGS_KEY, value });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['call-center-config'] });
    },
  });
};
