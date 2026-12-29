import { useEffect, useState } from 'react';
import { useHomepageLandingProduct } from '@/hooks/useLandingPage';
import { HOMEPAGE_KEY, readLandingCache } from '@/lib/landingCache';
import { LandingFor } from '@/pages/LandingRoute';
import type { LandingProduct } from '@/hooks/useLandingPage';

// Main funnel; also the fallback if the homepage choice can't be loaded.
const MAIN_SLUG = 'prosta-genix-plus';
// A first-time visitor waits at most this long for the homepage choice.
const CHOICE_TIMEOUT_MS = 2500;

const Blank = () => <div className="min-h-screen" style={{ background: '#f8f7f3' }} />;

/**
 * The homepage shows ONLY the product chosen in Admin → Landing Pages →
 * "Show on Homepage". Other landing pages stay on their own /p/<slug> links.
 *
 * Returning visitors paint instantly from the last known choice (browser
 * copy, even if older than its 5-minute freshness), then follow the live
 * answer. First-time visitors see a plain background until the choice
 * arrives, so they never get a flash of a different product's page; if the
 * database doesn't answer in time they get the main funnel.
 */
const HomepageLandingRoute = () => {
  const { product, isLoading } = useHomepageLandingProduct();
  const [cachedSlug] = useState<string | null>(
    () => readLandingCache<LandingProduct[]>(HOMEPAGE_KEY)?.data?.[0]?.slug ?? null,
  );
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), CHOICE_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, []);

  const slug = product?.slug ?? cachedSlug;
  if (slug) return <LandingFor key={slug} slug={slug} />;
  if (isLoading && !timedOut) return <Blank />;
  return <LandingFor slug={MAIN_SLUG} />;
};

export default HomepageLandingRoute;
