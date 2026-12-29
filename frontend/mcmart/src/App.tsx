import { lazy, Suspense } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import ScrollToTop from "@/components/common/ScrollToTop";

// Eager-load toasters so refs work correctly
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
const DynamicFavicon = lazy(() => import("@/components/common/DynamicFavicon"));
const WhatsAppFloatingButton = lazy(() => import("@/components/common/WhatsAppFloatingButton"));
const CallFloatingButton = lazy(() => import("@/components/common/CallFloatingButton"));

const lazyRetry = (fn: () => Promise<any>) =>
  lazy(() => fn().catch(() => new Promise<any>((resolve) => setTimeout(() => resolve(fn()), 1500))));

// Public landing/funnel routes
// Landing pages are where ads send visitors: the tiny /p/:slug router ships
// with the first download (main PROSTA page included); other designs load
// as their own small chunks.
import LandingRoute from "./pages/LandingRoute";
import HomepageLandingRoute from "./components/common/HomepageLandingRoute";
const TrackOrder = lazyRetry(() => import("./pages/TrackOrder"));
const PaymentSuccess = lazyRetry(() => import("./pages/PaymentSuccess"));
const PaymentCancel = lazyRetry(() => import("./pages/PaymentCancel"));
const OrderSuccess = lazyRetry(() => import("./pages/OrderSuccess"));
const NotFound = lazyRetry(() => import("./pages/NotFound"));

import MetaTrackingInit from "@/components/common/MetaTrackingInit";
import GoogleTrackingInit from "@/components/common/GoogleTrackingInit";
import TikTokTrackingInit from "@/components/common/TikTokTrackingInit";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

import BrandedLoader from "@/components/common/BrandedLoader";
const PageLoader = BrandedLoader;

const App = () => (
  <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ThemeProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <Suspense fallback={null}>
              <DynamicFavicon />
            </Suspense>
            <BrowserRouter>
              <ScrollToTop />
              <MetaTrackingInit />
              <GoogleTrackingInit />
              <TikTokTrackingInit />
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* Public routes */}
                  <Route path="/" element={<HomepageLandingRoute />} />
                  <Route path="/p/:slug" element={<LandingRoute />} />
                  <Route path="/order-success" element={<OrderSuccess />} />
                  <Route path="/track-order" element={<TrackOrder />} />
                  <Route path="/payment-success" element={<PaymentSuccess />} />
                  <Route path="/payment-cancel" element={<PaymentCancel />} />

                  {/* Redirect removed storefront routes */}
                  <Route path="/home" element={<Navigate to="/" replace />} />
                  <Route path="/shop" element={<Navigate to="/" replace />} />
                  <Route path="/cart" element={<Navigate to="/" replace />} />
                  <Route path="/checkout" element={<Navigate to="/" replace />} />
                  <Route path="/product/:slug" element={<Navigate to="/" replace />} />
                  <Route path="/my-orders" element={<Navigate to="/" replace />} />
                  <Route path="/customer/login" element={<Navigate to="/" replace />} />
                  <Route path="/page/:slug" element={<Navigate to="/" replace />} />

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
              <Suspense fallback={null}>
                <WhatsAppFloatingButton />
                <CallFloatingButton />
              </Suspense>
            </BrowserRouter>
          </TooltipProvider>
        </ThemeProvider>
      </LanguageProvider>
  </QueryClientProvider>
);

export default App;
