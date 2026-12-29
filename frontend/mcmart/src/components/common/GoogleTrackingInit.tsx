import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getPublicTrackingConfig } from '@/lib/publicTrackingConfig';
import { initGtm, setGoogleConfig, type GoogleTrackingPublicConfig } from '@/lib/gtm';
import { canRunTracking } from '@/lib/trackingGuard';

/**
 * Loads `site_settings.google_tracking_config` once, calls setGoogleConfig +
 * initGtm so GA4/GTM events from anywhere in the app have valid config.
 *
 * - Production-domain guarded — script never injects on preview/localhost.
 * - Fails silently if the row doesn't exist (no console errors).
 * - Pushes a `page_view` to dataLayer on SPA route changes (when GTM enabled).
 */
const GoogleTrackingInit = () => {
  const location = useLocation();

  useEffect(() => {
    if (!canRunTracking()) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await getPublicTrackingConfig();
        if (cancelled) return;
        const cfg = ((data as any)?.google as GoogleTrackingPublicConfig) || null;
        if (!cfg) return;
        setGoogleConfig(cfg);
        if (cfg.gtm_enabled && cfg.gtm_container_id) {
          initGtm(cfg.gtm_container_id);
        }
      } catch {
        /* fail-safe — site must continue to work */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // SPA route-change page_view push (GTM picks this up via History Change trigger
  // OR a custom `page_view` event tag).
  useEffect(() => {
    if (!canRunTracking()) return;
    if (typeof window === 'undefined') return;
    if (!Array.isArray((window as any).dataLayer)) return;
    (window as any).dataLayer.push({
      event: 'page_view',
      page_location: window.location.href,
      page_path: location.pathname + location.search,
    });
  }, [location.pathname, location.search]);

  return null;
};

export default GoogleTrackingInit;
