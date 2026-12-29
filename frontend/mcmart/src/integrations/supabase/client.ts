// The storefront talks to the Laravel backend on its own domain (same URLs as Supabase had).
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || window.location.origin;

export const supabase = createClient<Database>(url, 'public-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true },
});
