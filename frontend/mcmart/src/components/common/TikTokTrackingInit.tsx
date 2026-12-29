import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { getPublicTrackingConfig } from '@/lib/publicTrackingConfig';
import {
  setTikTokConfig,
  trackTikTokEvent,
  type TikTokTrackingPublicConfig,
} from '@/lib/tiktok';
import { canRunTracking } from '@/lib/trackingGuard';

/**
 * Loads `site_settings.tiktok_tracking_config`, bootstraps the TikTok pixel
 * (when enabled), and fires `Pageview` on every route change.
 *
 * Production-domain guarded — does nothing on preview/localhost.
 */
const TikTokTrackingInit = () => {
  const location = useLocation();
  const initialPageviewFiredRef = useRef(false);
  const prevPathRef = useRef('');

  useEffect(() => {
    if (!canRunTracking()) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await getPublicTrackingConfig();
        if (cancelled) return;
        const cfg = ((data as any)?.tiktok as TikTokTrackingPublicConfig) || null;
        if (!cfg) return;
        setTikTokConfig(cfg);
      } catch {
        /* fail-safe */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Initial Pageview (after first paint).
  useEffect(() => {
    if (initialPageviewFiredRef.current) return;
    initialPageviewFiredRef.current = true;
    prevPathRef.current = location.pathname + location.search;
    // Fire on next tick so config has a chance to load; trackTikTokEvent
    // is fail-safe if pixel not yet enabled.
    setTimeout(() => {
      void trackTikTokEvent('Pageview');
    }, 50);
  }, []);

  // SPA route-change Pageview.
  useEffect(() => {
    if (!initialPageviewFiredRef.current) return;
    const current = location.pathname + location.search;
    if (current === prevPathRef.current) return;
    prevPathRef.current = current;
    void trackTikTokEvent('Pageview');
  }, [location.pathname, location.search]);

  return null;
};

export default TikTokTrackingInit;
