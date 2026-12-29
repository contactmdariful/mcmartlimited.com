import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { Phone, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCallCenterConfig } from '@/hooks/useCallCenterConfig';
import { telHrefForCall, normalizeCallNumber } from '@/lib/callPhone';
import { getPublicSiteSetting } from '@/lib/publicSiteSettings';
import { handleTrackedCallClick, type CallButtonLocation } from '@/lib/callTracking';

interface WhatsAppWidgetConfig {
  enabled: boolean;
  auto_open_delay: number;
}

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState<boolean>(
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false,
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return isMobile;
};

const matchesPage = (showPages: string[], pathname: string): boolean => {
  if (showPages.includes('all')) return true;
  // Never show on admin routes.
  if (pathname.startsWith('/admin')) return false;

  const isCheckout = pathname.includes('/checkout');
  const isThankYou =
    pathname.includes('/order-success') ||
    pathname.includes('/thank-you') ||
    pathname.includes('/payment-success');
  // Treat everything else public-facing as "landing".
  const isLanding = !isCheckout && !isThankYou;

  if (isCheckout && showPages.includes('checkout')) return true;
  if (isThankYou && showPages.includes('thank_you')) return true;
  if (isLanding && showPages.includes('landing')) return true;
  return false;
};

const CallFloatingButton = () => {
  const { data: cfg } = useCallCenterConfig();
  const { pathname } = useLocation();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  // Detect WhatsApp visibility for stacking offset.
  const { data: waCfg } = useQuery({
    queryKey: ['whatsapp-widget-config'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const data = await getPublicSiteSetting('whatsapp_widget_config');
      return (data?.value as unknown as WhatsAppWidgetConfig | null) ?? null;
    },
  });

  if (!cfg || !cfg.enabled) return null;
  const norm = normalizeCallNumber(cfg.number);
  const tel = telHrefForCall(cfg.number);
  if (!tel || !norm.valid) return null;

  // Mobile-only enforcement
  if (cfg.mobileOnly && !isMobile) return null;
  // Desktop mode
  if (!isMobile && cfg.desktopMode === 'hidden') return null;
  if (!isMobile && cfg.desktopMode === 'header_footer') return null;

  if (!matchesPage(cfg.showPages, pathname)) return null;

  // Stack above WhatsApp button when WhatsApp is enabled (default cfg.enabled = true).
  const waVisible = waCfg ? waCfg.enabled !== false : true;
  const stackOffset = waVisible ? (isMobile ? 72 : 76) : 0;
  const baseBottom = isMobile ? 80 : 24; // Tailwind bottom-20 / md:bottom-6

  const sideClass = cfg.position === 'bottom-left' ? 'left-4 md:left-6' : 'right-4 md:right-6';
  const popoverSide = cfg.position === 'bottom-left' ? 'right' : 'left';

  const fireCallTracking = (location: CallButtonLocation = 'floating_call_button') => {
    try {
      const slug = pathname.startsWith('/p/') ? pathname.replace('/p/', '').split('/')[0] : pathname;
      handleTrackedCallClick({
        phoneNumber: norm.clean,
        landingPageSlug: slug,
        buttonLocation: location,
      });
    } catch { /* ignore */ }
  };

  const button = (
    <button
      aria-label={cfg.label || 'Call Now'}
      data-floating-contact
      className={`fixed z-50 ${sideClass} flex items-center justify-center w-14 h-14 rounded-full shadow-lg hover:scale-110 active:scale-95 transition-transform duration-200 bg-primary text-primary-foreground`}
      style={{ bottom: baseBottom + stackOffset }}
      onClick={isMobile ? () => fireCallTracking('floating_call_button') : (e) => e.preventDefault()}
    >
      <span
        className="absolute inset-0 rounded-full animate-ping opacity-20 bg-primary"
        style={{ animationDuration: '4s', willChange: 'transform, opacity' }}
      />
      <Phone className="h-6 w-6 relative z-10" fill="currentColor" strokeWidth={0} />
    </button>
  );

  // Mobile → direct dialer; desktop → small popover.
  if (isMobile) {
    return (
      <a href={tel} aria-label={cfg.label || 'Call Now'} onClick={() => fireCallTracking('floating_call_button')}>
        {button}
      </a>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{button}</PopoverTrigger>
      <PopoverContent side="top" align={popoverSide === 'left' ? 'end' : 'start'} className="w-64">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">{cfg.label || 'Call Now'}</p>
              {cfg.subtitle && <p className="text-xs text-muted-foreground">{cfg.subtitle}</p>}
            </div>
            <button
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <a
            href={tel}
            onClick={() => fireCallTracking('floating_call_popover')}
            className="block text-base font-semibold text-primary hover:underline break-all"
          >
            {norm.clean}
          </a>
          <p className="text-xs text-muted-foreground">
            Tap the number to call (works on mobile and supported desktops).
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default CallFloatingButton;
