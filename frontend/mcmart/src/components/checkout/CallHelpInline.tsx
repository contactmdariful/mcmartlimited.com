import { PhoneCall } from 'lucide-react';
import { useCallCenterConfig } from '@/hooks/useCallCenterConfig';
import { telHrefForCall, normalizeCallNumber } from '@/lib/callPhone';
import { handleTrackedCallClick } from '@/lib/callTracking';

/**
 * Inline call-help row for checkout. Renders only when Call Center is enabled
 * and `checkout` (or `all`) is included in the configured `showPages`.
 */
const CallHelpInline = () => {
  const { data: cfg } = useCallCenterConfig();
  if (!cfg || !cfg.enabled) return null;
  if (!cfg.showPages.includes('checkout') && !cfg.showPages.includes('all')) return null;

  const tel = telHrefForCall(cfg.number);
  const norm = normalizeCallNumber(cfg.number);
  if (!tel || !norm.valid) return null;

  return (
    <a
      href={tel}
      onClick={() => {
        try {
          const slug = typeof window !== 'undefined' && window.location.pathname.startsWith('/p/')
            ? window.location.pathname.replace('/p/', '').split('/')[0]
            : 'checkout';
          handleTrackedCallClick({
            phoneNumber: norm.clean,
            landingPageSlug: slug,
            buttonLocation: 'checkout_help_call_button',
          });
        } catch { /* ignore */ }
      }}
      className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors"
    >
      <PhoneCall className="h-4 w-4 text-primary shrink-0" />
      <span className="flex-1">
        অর্ডার করতে সমস্যা হলে কল করুন{' '}
        <span className="font-semibold text-primary">{norm.clean}</span>
      </span>
    </a>
  );
};

export default CallHelpInline;
