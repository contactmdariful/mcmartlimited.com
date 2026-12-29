/**
 * BrandedLoader — Suspense fallback. Intentionally shows no spinner: just the
 * page background, so screens appear without a loading indicator.
 */
const BrandedLoader = () => <div className="min-h-screen" style={{ background: "#faf8f5" }} />;

export default BrandedLoader;
