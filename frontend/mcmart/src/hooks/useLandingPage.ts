import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { recordLandingEvent } from '@/lib/landingTelemetry';
import {
  readLandingCache,
  writeLandingCache,
  readLandingSectionsCache,
  writeLandingSectionsCache,
  HOMEPAGE_KEY,
} from '@/lib/landingCache';

export interface LandingSection {
  id: string;
  product_id: string;
  section_type: string;
  title: string | null;
  content: Record<string, any>;
  sort_order: number;
  is_active: boolean;
}

export interface LandingProduct {
  id: string;
  name_en: string;
  slug: string;
  description_en: string | null;
  price: number;
  compare_price: number | null;
  cost_price?: number | null;
  is_landing_product: boolean;
  landing_hero_image: string | null;
  images: { image_url: string; alt_text: string | null }[];
  free_shipping: boolean;
}

// ---- Debug-gated logger -------------------------------------------------
const isDebug = () => {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any).env?.DEV) return true;
    if (typeof localStorage !== 'undefined' && localStorage.getItem('debugLanding') === 'true') return true;
  } catch {
    /* ignore */
  }
  return false;
};
const dlog = (...args: any[]) => {
  if (isDebug()) {
    // eslint-disable-next-line no-console
    console.warn(...args);
  }
};

const isInfraOutage = (err: any): boolean => {
  const status = err?.status ?? err?.statusCode;
  if (status === 503 || status === 504) return true;
  const code = err?.code;
  if (code === 'PGRST000' || code === 'PGRST001' || code === 'PGRST002') return true;
  if (err?.message && /failed to fetch|networkerror/i.test(err.message)) return true;
  return false;
};

// ---- Hard timeout guard -------------------------------------------------
// The Supabase Data API can hang indefinitely during an infra outage (no
// response, no error). Without a cap the page waits forever and the visitor
// sees an endless spinner. Every public landing call is capped; on timeout we
// return a Supabase-shaped error so the existing cache/outage paths kick in.
export const LANDING_TIMEOUT_MS = 8000;

type SbResult<T> = { data: T | null; error: any };

export const isLandingTimeout = (err: any): boolean => err?.code === 'LANDING_TIMEOUT';

function withTimeout<T>(
  p: PromiseLike<SbResult<T>>,
  ms: number = LANDING_TIMEOUT_MS,
): Promise<SbResult<T>> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({
        data: null,
        error: {
          code: 'LANDING_TIMEOUT',
          status: 504,
          message: `Request timed out after ${ms}ms`,
        },
      });
    }, ms);
    Promise.resolve(p).then(
      (r) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(r as SbResult<T>);
      },
      (e) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ data: null, error: e });
      },
    );
  });
}

// RPC-first hooks: NO retries, NO refetches. Cache + RPC handle resilience.
const publicLandingQueryOptions = {
  retry: false as const,
  staleTime: 5 * 60_000,
  gcTime: 10 * 60_000,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  refetchOnMount: false as const,
};

// ---- Normalisers --------------------------------------------------------
const normalizeRpcRow = (row: any): LandingProduct | null => {
  if (!row || typeof row !== 'object') return null;
  const images = Array.isArray(row.images)
    ? row.images
        .slice()
        .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((i: any) => ({ image_url: i.image_url, alt_text: i.alt_text ?? null }))
    : [];
  return { ...row, images } as LandingProduct;
};

// ============================================================
// 1) Sections — RPC-first
// ============================================================
export const useLandingSections = (productId: string) => {
  return useQuery({
    queryKey: ['landing-sections', productId],
    enabled: !!productId,
    queryFn: async () => {
      // RPC-first
      const rpcStart = performance.now();
      const { data: rpcData, error: rpcErr } = await withTimeout(
        supabase.rpc('get_landing_page_sections', { _product_id: productId }),
      );
      const rpcMs = Math.round(performance.now() - rpcStart);

      if (!rpcErr && Array.isArray(rpcData)) {
        recordLandingEvent({ op: 'sections', source: 'rpc', outcome: 'success', durationMs: rpcMs });
        const sections = rpcData as unknown as LandingSection[];
        writeLandingSectionsCache(productId, sections);
        return sections;
      }

      if (rpcErr) {
        recordLandingEvent({
          op: 'sections',
          source: 'rpc',
          outcome: isInfraOutage(rpcErr) ? 'infra-fail' : 'client-fail',
          durationMs: rpcMs,
          status: (rpcErr as any)?.status ?? null,
          code: rpcErr?.code ?? null,
        });
        dlog('[landing] sections RPC failed, falling back', rpcErr);
      }

      // Secondary: REST
      try {
        const restStart = performance.now();
        const { data, error } = await withTimeout(
          supabase
            .from('landing_page_sections')
            .select('id,product_id,section_type,title,content,sort_order,is_active')
            .eq('product_id', productId)
            .eq('is_active', true)
            .order('sort_order'),
        );
        const restMs = Math.round(performance.now() - restStart);
        if (error) throw error;
        recordLandingEvent({ op: 'sections', source: 'rest', outcome: 'success', durationMs: restMs });
        const sections = (data || []) as LandingSection[];
        writeLandingSectionsCache(productId, sections);
        return sections;
      } catch (err: any) {
        recordLandingEvent({
          op: 'sections',
          source: 'rest',
          outcome: isInfraOutage(err) ? 'infra-fail' : 'client-fail',
          durationMs: 0,
          status: err?.status ?? null,
          code: err?.code ?? null,
        });
        // Last resort: cache
        const cached = readLandingSectionsCache<LandingSection[]>(productId);
        if (cached?.data?.length) {
          recordLandingEvent({ op: 'sections', source: 'cache', outcome: 'success', durationMs: 0 });
          dlog('[landing] serving stale sections cache', { productId, ageMs: cached.ageMs });
          return cached.data;
        }
        // Don't throw — sections are optional, page can still render with defaults
        return [] as LandingSection[];
      }
    },
    ...publicLandingQueryOptions,
    initialData: () => {
      if (!productId) return undefined;
      const cached = readLandingSectionsCache<LandingSection[]>(productId);
      return cached?.fresh ? cached.data : undefined;
    },
    initialDataUpdatedAt: () => {
      if (!productId) return undefined;
      const cached = readLandingSectionsCache<LandingSection[]>(productId);
      return cached?.fresh ? cached.savedAt : undefined;
    },
  });
};

// Kept for back-compat with admin code that still imports it.
export const useLandingSettings = () => {
  return useQuery({
    queryKey: ['landing-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'homepage_product')
        .maybeSingle();
      if (error) throw error;
      return (data?.value ?? null) as any;
    },
    ...publicLandingQueryOptions,
  });
};

// ============================================================
// 2) Homepage / list — RPC-first
// ============================================================
export const useLandingProducts = () => {
  return useQuery({
    queryKey: ['landing-products'],
    queryFn: async () => {
      // RPC-first
      const rpcStart = performance.now();
      const { data: rpcRow, error: rpcErr } = await withTimeout(
        supabase.rpc('get_landing_homepage_product'),
      );
      const rpcMs = Math.round(performance.now() - rpcStart);

      if (!rpcErr && rpcRow) {
        recordLandingEvent({ op: 'landing-products', source: 'rpc', outcome: 'success', durationMs: rpcMs });
        const norm = normalizeRpcRow(rpcRow);
        const result = norm ? [norm] : [];
        writeLandingCache(HOMEPAGE_KEY, result);
        return result;
      }

      if (rpcErr) {
        recordLandingEvent({
          op: 'landing-products',
          source: 'rpc',
          outcome: isInfraOutage(rpcErr) ? 'infra-fail' : 'client-fail',
          durationMs: rpcMs,
          status: (rpcErr as any)?.status ?? null,
          code: rpcErr?.code ?? null,
        });
        dlog('[landing] homepage RPC failed, falling back', rpcErr);
      }

      // Secondary: REST
      try {
        const restStart = performance.now();
        const { data: products, error } = await withTimeout(
          supabase
            .from('products')
            .select('id,name_en,slug,description_en,price,compare_price,is_landing_product,landing_hero_image,free_shipping')
            .eq('is_landing_product', true)
            .eq('is_active', true),
        );
        const restMs = Math.round(performance.now() - restStart);
        if (error) throw error;
        recordLandingEvent({ op: 'landing-products', source: 'rest', outcome: 'success', durationMs: restMs });
        const list = (products || []) as any[];
        if (list.length === 0) return [] as LandingProduct[];

        const ids = list.map((p) => p.id);
        const imagesByProduct = new Map<string, { image_url: string; alt_text: string | null; sort_order: number }[]>();
        try {
          const { data: imgs } = await supabase
            .from('product_images')
            .select('product_id,image_url,alt_text,sort_order')
            .in('product_id', ids);
          (imgs || []).forEach((row: any) => {
            const arr = imagesByProduct.get(row.product_id) || [];
            arr.push({ image_url: row.image_url, alt_text: row.alt_text, sort_order: row.sort_order ?? 0 });
            imagesByProduct.set(row.product_id, arr);
          });
        } catch {
          /* images optional */
        }
        const result = list.map((p) => ({
          ...p,
          images: (imagesByProduct.get(p.id) || []).sort((a, b) => a.sort_order - b.sort_order),
        })) as LandingProduct[];
        writeLandingCache(HOMEPAGE_KEY, result);
        return result;
      } catch (err: any) {
        recordLandingEvent({
          op: 'landing-products',
          source: 'rest',
          outcome: isInfraOutage(err) ? 'infra-fail' : 'client-fail',
          durationMs: 0,
          status: err?.status ?? null,
          code: err?.code ?? null,
        });
        const cached = readLandingCache<LandingProduct[]>(HOMEPAGE_KEY);
        if (cached?.data?.length) {
          recordLandingEvent({ op: 'landing-products', source: 'cache', outcome: 'success', durationMs: 0 });
          dlog('[landing] serving stale homepage cache', { ageMs: cached.ageMs });
          return cached.data;
        }
        throw err;
      }
    },
    ...publicLandingQueryOptions,
    initialData: () => {
      const cached = readLandingCache<LandingProduct[]>(HOMEPAGE_KEY);
      return cached?.fresh && cached.data.length ? cached.data : undefined;
    },
    initialDataUpdatedAt: () => {
      const cached = readLandingCache<LandingProduct[]>(HOMEPAGE_KEY);
      return cached?.fresh ? cached.savedAt : undefined;
    },
  });
};

export const useHomepageLandingProduct = () => {
  const { data: landingProducts, isLoading: productsLoading, error: productsError } = useLandingProducts();
  // RPC returns the chosen homepage product directly (single-element array).
  const homepageProduct =
    landingProducts && landingProducts.length > 0 ? landingProducts[0] : null;
  return {
    product: homepageProduct,
    settings: null,
    allProducts: landingProducts || [],
    isLoading: productsLoading,
    error: productsError,
  };
};

// ============================================================
// 3) Product by slug — RPC-first
// ============================================================
export const useLandingProductBySlug = (slug: string) => {
  return useQuery({
    queryKey: ['landing-product-slug', slug],
    enabled: !!slug,
    queryFn: async () => {
      // RPC-first
      const rpcStart = performance.now();
      const { data: rpcRow, error: rpcErr } = await withTimeout(
        supabase.rpc('get_landing_product_by_slug', { _slug: slug }),
      );
      const rpcMs = Math.round(performance.now() - rpcStart);

      if (!rpcErr) {
        recordLandingEvent({
          op: 'product-by-slug',
          source: 'rpc',
          outcome: 'success',
          durationMs: rpcMs,
          slug,
        });
        const norm = normalizeRpcRow(rpcRow);
        if (norm) writeLandingCache(slug, norm);
        return norm;
      }

      recordLandingEvent({
        op: 'product-by-slug',
        source: 'rpc',
        outcome: isInfraOutage(rpcErr) ? 'infra-fail' : 'client-fail',
        durationMs: rpcMs,
        status: (rpcErr as any)?.status ?? null,
        code: rpcErr?.code ?? null,
        slug,
      });
      dlog('[landing] slug RPC failed, falling back', { slug, err: rpcErr });

      // Secondary: REST
      try {
        const restStart = performance.now();
        const { data: row, error } = await withTimeout(
          supabase
            .from('products')
            .select('id,name_en,slug,description_en,price,compare_price,cost_price,is_active,is_landing_product,landing_hero_image,free_shipping')
            .eq('slug', slug)
            .maybeSingle(),
        );
        const restMs = Math.round(performance.now() - restStart);
        if (error) throw error;

        recordLandingEvent({ op: 'product-by-slug', source: 'rest', outcome: 'success', durationMs: restMs, slug });

        if (!row) return null;
        if (!row.is_active || !row.is_landing_product) return null;

        let images: { image_url: string; alt_text: string | null; sort_order?: number }[] = [];
        try {
          const { data: imgs } = await supabase
            .from('product_images')
            .select('image_url,alt_text,sort_order')
            .eq('product_id', row.id);
          images = (imgs || [])
            .slice()
            .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        } catch {
          /* non-fatal */
        }
        const result = { ...row, images } as LandingProduct;
        writeLandingCache(slug, result);
        return result;
      } catch (err: any) {
        recordLandingEvent({
          op: 'product-by-slug',
          source: 'rest',
          outcome: isInfraOutage(err) ? 'infra-fail' : 'client-fail',
          durationMs: 0,
          status: err?.status ?? null,
          code: err?.code ?? null,
          slug,
        });
        const cached = readLandingCache<LandingProduct>(slug);
        if (cached?.data) {
          recordLandingEvent({ op: 'product-by-slug', source: 'cache', outcome: 'success', durationMs: 0, slug });
          dlog('[landing] serving stale slug cache', { slug, ageMs: cached.ageMs });
          return cached.data;
        }
        throw err;
      }
    },
    ...publicLandingQueryOptions,
    initialData: () => {
      if (!slug) return undefined;
      const cached = readLandingCache<LandingProduct>(slug);
      return cached?.fresh ? cached.data : undefined;
    },
    initialDataUpdatedAt: () => {
      if (!slug) return undefined;
      const cached = readLandingCache<LandingProduct>(slug);
      return cached?.fresh ? cached.savedAt : undefined;
    },
  });
};
