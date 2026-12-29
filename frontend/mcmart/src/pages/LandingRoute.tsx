import { lazy, Suspense } from 'react';
import { useParams } from 'react-router-dom';
import ProstaGenixLandingPage from './ProstaGenixLandingPage';
import { usesSplitOfferDesign } from '@/lib/splitOfferContent';

/**
 * /p/:slug entry point, kept tiny so it ships with the first download.
 *
 * The main funnel (classic PROSTA page) renders straight away. Every other
 * design is its own chunk and loads only when its link is opened, so no
 * visitor downloads another page's code (e.g. the free-sample form's zod /
 * react-hook-form). Each page's hero image is already being fetched by the
 * preload script in index.html while its chunk loads.
 *
 * Routing rules themselves (redirects for unknown or switched-off slugs,
 * etc.) still live in the page components / LandingPage.
 */
const MAIN_SLUG = 'prosta-genix-plus';
const FREE_SAMPLE_SLUG = 'prosta-genix-plus-free-sample';
const LUXURY_SLUGS = new Set(['ultra-hot-premium-capsules']);

const SplitOfferLandingPage = lazy(() => import('./SplitOfferLandingPage'));
const LuxuryLandingPage = lazy(() => import('./LuxuryLandingPage'));
const FreeSampleLandingPage = lazy(() => import('./FreeSampleLandingPage'));
const LandingPage = lazy(() => import('./LandingPage'));

const Blank = ({ bg }: { bg: string }) => <div className="min-h-screen" style={{ background: bg }} />;

export const LandingFor = ({ slug }: { slug: string }) => {
  if (slug === MAIN_SLUG) return <ProstaGenixLandingPage />;
  if (usesSplitOfferDesign(slug)) {
    return (
      <Suspense fallback={<Blank bg="#f4f9e9" />}>
        <SplitOfferLandingPage pageSlug={slug} productSlug={slug} />
      </Suspense>
    );
  }
  if (LUXURY_SLUGS.has(slug)) {
    return (
      <Suspense fallback={<Blank bg="#000" />}>
        <LuxuryLandingPage />
      </Suspense>
    );
  }
  if (slug === FREE_SAMPLE_SLUG) {
    return (
      <Suspense fallback={<Blank bg="#faf8f5" />}>
        <FreeSampleLandingPage />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={<Blank bg="#faf8f5" />}>
      <LandingPage slug={slug} />
    </Suspense>
  );
};

const LandingRoute = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  // key: switching between two /p/ links remounts the page cleanly.
  return <LandingFor key={slug} slug={slug} />;
};

export default LandingRoute;
