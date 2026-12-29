/**
 * Production-domain guard for Facebook/Meta tracking.
 *
 * Tracking (browser pixel + server CAPI) must only run on the official
 * production domain. Preview/staging/localhost are explicitly excluded so
 * Meta Events Manager never receives data from non-production hosts.
 */

export const ALLOWED_TRACKING_HOSTS = [
  'mcmartlimited.com',
  'www.mcmartlimited.com',
];

export function canRunTracking(): boolean {
  if (typeof window === 'undefined') return false;
  return ALLOWED_TRACKING_HOSTS.includes(window.location.hostname);
}
