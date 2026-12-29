import { supabase } from '@/integrations/supabase/client';

/**
 * Shared loader for the `get_public_tracking_config` RPC (Meta / TikTok /
 * Google public config — never contains server secrets).
 *
 * Before this existed, five places (Meta pixel, useMetaTrackingConfig,
 * TikTok, Google, GTM debug overlay) each called the RPC on every page load,
 * which was ~7k RPC calls + ~5k CORS preflights a day.
 *
 * Rules:
 *  - One in-flight request per tab; every caller shares it.
 *  - A successful result is reused for 5 minutes (memory + localStorage),
 *    so repeat page views inside that window make no request at all.
 *  - If a refresh fails, the last good copy (up to 24h old) is used so
 *    tracking keeps working during a Supabase hiccup; otherwise null,
 *    exactly as the callers handled failures before.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- callers read untyped meta/tiktok/google blocks
export type PublicTrackingConfig = Record<string, any>;

const STORAGE_KEY = 'public_tracking_config_v1';
const FRESH_MS = 5 * 60 * 1000;
const MAX_STALE_MS = 24 * 60 * 60 * 1000;

interface Entry {
  v: 1;
  savedAt: number;
  data: PublicTrackingConfig;
}

let memory: Entry | null = null;
let inflight: Promise<PublicTrackingConfig | null> | null = null;

function readStorage(): Entry | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as Entry;
    if (!entry || entry.v !== 1 || !entry.data || typeof entry.data !== 'object') return null;
    if (typeof entry.savedAt !== 'number' || entry.savedAt > Date.now()) return null;
    return entry;
  } catch {
    return null;
  }
}

function writeStorage(entry: Entry): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
  } catch {
    /* quota / private mode — memory copy still works */
  }
}

const isFresh = (e: Entry | null) => !!e && Date.now() - e.savedAt < FRESH_MS;

export function getPublicTrackingConfig(): Promise<PublicTrackingConfig | null> {
  if (isFresh(memory)) return Promise.resolve(memory!.data);

  const stored = readStorage();
  if (isFresh(stored)) {
    memory = stored;
    return Promise.resolve(stored!.data);
  }

  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const { data, error } = await supabase.rpc('get_public_tracking_config');
      if (error || !data || typeof data !== 'object') throw error ?? new Error('empty');
      const entry: Entry = { v: 1, savedAt: Date.now(), data: data as PublicTrackingConfig };
      memory = entry;
      writeStorage(entry);
      return entry.data;
    } catch {
      const fallback = memory ?? stored;
      if (fallback && Date.now() - fallback.savedAt < MAX_STALE_MS) return fallback.data;
      return null;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

/** Drop the cached copy (e.g. right after an admin saves tracking settings). */
export function clearPublicTrackingConfigCache(): void {
  memory = null;
  try {
    if (typeof window !== 'undefined') window.localStorage?.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
