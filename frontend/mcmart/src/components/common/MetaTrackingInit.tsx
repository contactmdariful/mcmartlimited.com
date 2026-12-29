import { useEffect } from 'react';
import { useMetaTracking } from '@/hooks/useMetaTracking';
import { bootstrapMetaPixelEarly } from '@/lib/metaPixel';

/**
 * Invisible component that initialises Meta Pixel tracking at the App level.
 * Placed inside BrowserRouter so useLocation() works.
 *
 * Bootstraps the Pixel script as soon as the app mounts (production hosts only),
 * then `useMetaTracking` activates server CAPI once DB config loads.
 */
const MetaTrackingInit = () => {
  useEffect(() => {
    bootstrapMetaPixelEarly();
  }, []);
  useMetaTracking();
  return null;
};

export default MetaTrackingInit;
