import { useQuery } from '@tanstack/react-query';
import { getPublicTrackingConfig } from '@/lib/publicTrackingConfig';
import type { MetaTrackingPublicConfig } from '@/lib/metaPixel';

/**
 * Public Meta tracking config — fetched via the `get_public_tracking_config`
 * RPC so it stays available even when the REST endpoint for `site_settings`
 * is degraded. Never returns the CAPI access token (server-side only).
 */
export const useMetaTrackingConfig = () => {
  return useQuery<MetaTrackingPublicConfig | null>({
    queryKey: ['meta-tracking-config'],
    retry: false,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    queryFn: async () => {
      try {
        const data = await getPublicTrackingConfig();
        if (!data) return null;
        const meta = (data as any)?.meta;
        if (!meta) return null;
        return {
          pixel_id: meta.pixel_id || '',
          browser_pixel_enabled: meta.browser_pixel_enabled ?? false,
          server_capi_enabled: meta.server_capi_enabled ?? false,
          debug_enabled: meta.debug_enabled ?? false,
          test_event_code: meta.test_event_code || '',
          site_url: meta.site_url || '',
        };
      } catch {
        return null;
      }
    },
  });
};
