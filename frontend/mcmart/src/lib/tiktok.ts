/**
 * TikTok Pixel + Events API client helper.
 *
 * Mirrors src/lib/metaPixel.ts:
 *  - Browser path fires `ttq.track` synchronously when ttq exists.
 *  - Server EAPI path fires via `tiktok-events-api` edge function.
 *  - Both paths share an `event_id` for deduplication.
 *
 * Production-domain guarded — never sends events from preview/localhost.
 */

import { supabase } from '@/integrations/supabase/client';
import { getDeviceId } from '@/lib/deviceId';
import { canRunTracking } from '@/lib/trackingGuard';

declare global {
  interface Window {
    ttq: any;
    TiktokAnalyticsObject: any;
  }
}

export interface TikTokTrackingPublicConfig {
  pixel_id: string;
  pixel_enabled: boolean;
  events_api_enabled: boolean;
  debug_enabled: boolean;
  test_event_code?: string;
}

export interface TikTokUserData {
  email?: string;
  phone?: string;
  external_id?: string;
}

export interface TikTokTrackOptions {
  eventId?: string;
  userData?: TikTokUserData;
  eventSourceUrl?: string;
}

let _config: TikTokTrackingPublicConfig | null = null;
let _pixelInjected = false;

export function setTikTokConfig(cfg: TikTokTrackingPublicConfig | null): void {
  _config = cfg;
  if (cfg?.pixel_enabled && cfg.pixel_id) {
    bootstrapTikTokPixel(cfg.pixel_id);
  }
}

function debug(...args: any[]) {
  if (_config?.debug_enabled) console.log('[TikTok]', ...args);
}

/**
 * Inject TikTok pixel script and call ttq.load(pixelId). Idempotent.
 */
export function bootstrapTikTokPixel(pixelId: string): void {
  if (typeof window === 'undefined') return;
  if (!canRunTracking()) {
    if (typeof console !== 'undefined') {
      console.info('[TikTok] Tracking disabled on non-production host:', window.location.hostname);
    }
    return;
  }
  if (!pixelId) return;
  if (_pixelInjected) {
    // Already loaded — make sure this pixel is registered
    try { window.ttq?.load?.(pixelId); window.ttq?.page?.(); } catch { /* ignore */ }
    return;
  }
  _pixelInjected = true;

  // Standard TikTok pixel snippet (transcribed from official events.js loader)
  /* eslint-disable */
  (function (w: any, d: any, t: any) {
    w.TiktokAnalyticsObject = t;
    var ttq = w[t] = w[t] || [];
    ttq.methods = [
      'page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once',
      'ready', 'alias', 'group', 'enableCookie', 'disableCookie',
      'holdConsent', 'revokeConsent', 'grantConsent',
    ];
    ttq.setAndDefer = function (t: any, e: any) {
      t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); };
    };
    for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
    ttq.instance = function (t: any) {
      var e = ttq._i[t] || [];
      for (var n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]);
      return e;
    };
    ttq.load = function (e: any, n: any) {
      var r = 'https://analytics.tiktok.com/i18n/pixel/events.js';
      var o = n && n.partner;
      ttq._i = ttq._i || {};
      ttq._i[e] = [];
      ttq._i[e]._u = r;
      ttq._t = ttq._t || {};
      ttq._t[e] = +new Date();
      ttq._o = ttq._o || {};
      ttq._o[e] = n || {};
      var s = d.createElement('script');
      s.type = 'text/javascript';
      s.async = !0;
      s.src = r + '?sdkid=' + e + '&lib=' + t;
      var u = d.getElementsByTagName('script')[0];
      u.parentNode.insertBefore(s, u);
    };
    ttq.load(pixelId);
    ttq.page();
  })(window, document, 'ttq');
  /* eslint-enable */

  debug('Pixel injected', pixelId);
}

/**
 * Fire a TikTok event on browser + (optionally) server EAPI with shared event_id.
 * Never throws — caller can ignore errors safely.
 */
export async function trackTikTokEvent(
  eventName: string,
  properties?: Record<string, any>,
  options?: TikTokTrackOptions,
): Promise<void> {
  if (!canRunTracking()) return;

  const eventId = options?.eventId || crypto.randomUUID();

  // 1. Browser pixel
  if (_config?.pixel_enabled && typeof window !== 'undefined' && window.ttq?.track) {
    try {
      window.ttq.track(eventName, properties || {}, { event_id: eventId });
      debug('Browser event', eventName, { eventId, properties });
    } catch (err) {
      debug('Browser event error', err);
    }
  }

  // 2. Server EAPI
  if (!_config?.events_api_enabled) return;

  try {
    const deviceId = typeof window !== 'undefined' ? getDeviceId() : undefined;
    const eventSourceUrl =
      options?.eventSourceUrl ||
      (typeof window !== 'undefined' ? window.location.href : undefined);
    const payload = {
      event_name: eventName,
      event_id: eventId,
      event_source_url: eventSourceUrl,
      event_time: Math.floor(Date.now() / 1000),
      properties: properties || {},
      user_data: {
        email: options?.userData?.email,
        phone: options?.userData?.phone,
        external_id: options?.userData?.external_id || deviceId,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      },
    };
    const { error } = await supabase.functions.invoke('mc-tiktok', { body: payload });
    if (error) debug('EAPI error', error);
    else debug('EAPI sent', eventName, eventId);
  } catch (err) {
    debug('EAPI exception', err);
  }
}
