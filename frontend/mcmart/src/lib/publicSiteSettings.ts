import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

/**
 * Batches the public `site_settings` reads made on every storefront page
 * (site_info, theme_config, call_center_config, whatsapp_widget_config,
 * shipping_rates, checkout_otp_config) into ONE request.
 *
 * Before: each hook sent its own GET (+ its own CORS preflight), ~6 GET and
 * ~5 OPTIONS per page view. Now hooks that mount together share one GET.
 *
 * Rules:
 *  - Only the keys below, and only outside /admin. Admin screens keep their
 *    original per-key reads so a save is always shown fresh.
 *  - The batch result is kept in memory for 60s (well under the hooks'
 *    react-query staleTime), never in localStorage — shipping rates and OTP
 *    config must be current on every page load.
 *  - If the batch request fails, the hook falls back to its original
 *    single-key read, so behaviour on errors is unchanged.
 */

export const PUBLIC_SETTING_KEYS = [
  'site_info',
  'theme_config',
  'call_center_config',
  'whatsapp_widget_config',
  'shipping_rates',
  'checkout_otp_config',
] as const;

export type PublicSettingKey = (typeof PUBLIC_SETTING_KEYS)[number];

/** Same shape the hooks got from `.select('value').maybeSingle()`. */
export type SettingRow = { value: Json } | null;

const MEMORY_MS = 60 * 1000;

let cache: { at: number; rows: Map<string, Json> } | null = null;
let inflight: Promise<Map<string, Json>> | null = null;

const isAdminPath = () =>
  typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

async function fetchSingle(key: string): Promise<SettingRow> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  return data ? { value: data.value } : null;
}

function loadBatch(): Promise<Map<string, Json>> {
  if (cache && Date.now() - cache.at < MEMORY_MS) return Promise.resolve(cache.rows);
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('key, value')
        .in('key', [...PUBLIC_SETTING_KEYS]);
      if (error || !Array.isArray(data)) throw error ?? new Error('bad batch response');
      const rows = new Map<string, Json>();
      for (const r of data) rows.set(r.key, r.value);
      cache = { at: Date.now(), rows };
      return rows;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

export async function getPublicSiteSetting(key: PublicSettingKey): Promise<SettingRow> {
  if (isAdminPath()) return fetchSingle(key);
  try {
    const rows = await loadBatch();
    return rows.has(key) ? { value: rows.get(key) as Json } : null;
  } catch {
    return fetchSingle(key);
  }
}
