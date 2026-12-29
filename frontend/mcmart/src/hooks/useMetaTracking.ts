import { useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useMetaTrackingConfig } from './useMetaTrackingConfig';
import {
  initMetaPixel,
  setMetaConfig,
  trackMetaEvent,
  initScrollDepthTracking,
  initTimeOnPageTracking,
  type TrackEventOptions,
} from '@/lib/metaPixel';

/**
 * Hook that initialises Meta Pixel & provides a stable `trackEvent` function.
 * Automatically fires PageView on route changes, plus scroll & time tracking.
 *
 * Pixel script is bootstrapped early via `bootstrapMetaPixelEarly()` (called from
 * MetaTrackingInit on app mount). This hook activates server CAPI once DB config
 * loads, and ensures every PageView has an eventID for browser↔server deduplication.
 */
export const useMetaTracking = () => {
  const { data: config } = useMetaTrackingConfig();
  const location = useLocation();
  const prevPathRef = useRef<string>('');
  const initialPageViewFiredRef = useRef(false);

  // Push DB config into the pixel module whenever it loads/changes.
  useEffect(() => {
    if (!config) {
      setMetaConfig(null);
      return;
    }

    setMetaConfig(config);

    // Re-init pixel with DB pixel_id (idempotent) — supports advanced matching later.
    if (config.browser_pixel_enabled && config.pixel_id) {
      initMetaPixel(config.pixel_id);
    }
  }, [config]);

  // Fire initial PageView IMMEDIATELY — no idle delay, no config wait.
  // Browser path fires sync via fbq, CAPI path fires async with same event_id.
  useEffect(() => {
    if (initialPageViewFiredRef.current) return;
    initialPageViewFiredRef.current = true;
    prevPathRef.current = location.pathname + location.search;
    trackMetaEvent('PageView');
  }, []);

  // PageView on subsequent route changes (SPA navigation).
  useEffect(() => {
    if (!initialPageViewFiredRef.current) return;

    const currentPath = location.pathname + location.search;
    if (currentPath === prevPathRef.current) return;
    prevPathRef.current = currentPath;

    trackMetaEvent('PageView');
  }, [location.pathname, location.search]);

  // Scroll depth tracking — reset on route change
  useEffect(() => {
    const cleanup = initScrollDepthTracking();
    return cleanup;
  }, [location.pathname]);

  // Time on page tracking — reset on route change
  useEffect(() => {
    const cleanup = initTimeOnPageTracking();
    return cleanup;
  }, [location.pathname]);

  const trackEvent = useCallback(
    (eventName: string, customData?: Record<string, any>, options?: TrackEventOptions) => {
      trackMetaEvent(eventName, customData, options);
    },
    [],
  );

  return { trackEvent };
};
