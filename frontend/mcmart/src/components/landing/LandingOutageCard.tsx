import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Phone, MessageCircle, RefreshCw, Home, AlertTriangle, ServerCrash } from 'lucide-react';
import { handleTrackedCallClick } from '@/lib/callTracking';

interface Props {
  onRetry: () => void;
  variant?: 'light' | 'dark';
  error?: any;
}

const isClientError = (err: any) => {
  const status = err?.status ?? err?.statusCode;
  return typeof status === 'number' && status >= 400 && status < 500;
};

const COUNTDOWN_SECONDS = 15;

/**
 * Production-safe fallback shown when Supabase REST is degraded or returns
 * an unrecoverable error. Differentiates 4xx (page not found — no auto retry,
 * direct user home) from 5xx / PGRST00x (temporary infra — auto countdown +
 * manual retry). Always logs the real Supabase error to the console.
 */
const LandingOutageCard = ({ onRetry, variant = 'light', error }: Props) => {
  const [contact, setContact] = useState<{ phone?: string; whatsapp?: string }>({});
  const clientErr = isClientError(error);
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const [retryCount, setRetryCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const firedRef = useRef(false);

  useEffect(() => {
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[LandingOutageCard] underlying error', {
        status: error?.status ?? error?.statusCode,
        code: error?.code,
        message: error?.message,
        hint: error?.hint,
        details: error?.details,
      });
    }
  }, [error]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase
          .from('branding')
          .select('contact_phone,whatsapp_number')
          .limit(1)
          .maybeSingle();
        if (!cancelled && data) {
          setContact({
            phone: data.contact_phone || undefined,
            whatsapp: data.whatsapp_number || undefined,
          });
        }
      } catch {
        // contact info is optional — degrade silently
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-retry countdown — only for 5xx / infra errors. Pauses when the tab
  // is hidden so users don't burn through retries while away.
  useEffect(() => {
    if (clientErr) return; // never auto-retry 4xx
    if (paused) return;
    if (secondsLeft <= 0) {
      if (!firedRef.current) {
        firedRef.current = true;
        setRetryCount((n) => n + 1);
        onRetry();
        // restart countdown after a brief grace period
        setTimeout(() => {
          firedRef.current = false;
          setSecondsLeft(COUNTDOWN_SECONDS);
        }, 800);
      }
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, clientErr, paused, onRetry]);

  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const handleManualRetry = () => {
    setSecondsLeft(COUNTDOWN_SECONDS);
    setRetryCount((n) => n + 1);
    onRetry();
  };

  const heading = clientErr ? 'পেজটি পাওয়া যায়নি' : 'সাময়িক টেকনিক্যাল সমস্যা';
  const body = clientErr
    ? 'দুঃখিত, আপনি যে পেজটি খুঁজছেন সেটি বর্তমানে নেই বা সরিয়ে ফেলা হয়েছে। হোমপেজে গিয়ে আমাদের অন্যান্য পণ্য দেখুন অথবা সরাসরি অর্ডার করুন।'
    : 'আমাদের সার্ভারে কিছু সময়ের জন্য সমস্যা হচ্ছে। কিছুক্ষণের মধ্যে স্বয়ংক্রিয়ভাবে আবার চেষ্টা করা হবে। অপেক্ষা করতে না চাইলে নিচের যেকোনো উপায়ে অর্ডার করুন।';

  const isDark = variant === 'dark';
  const wrap = isDark
    ? 'min-h-screen bg-black text-white'
    : 'min-h-screen bg-background text-foreground';
  const sub = isDark ? 'text-white/70' : 'text-muted-foreground';
  const card = isDark
    ? 'bg-white/[0.04] backdrop-blur-md border border-white/10'
    : 'bg-card border border-border';
  const primaryBtn = isDark
    ? 'bg-gradient-to-r from-[#d4af37] to-[#f5d271] text-black hover:opacity-95'
    : 'bg-primary text-primary-foreground hover:opacity-95';
  const ghostBtn = isDark
    ? 'border-white/20 text-white hover:bg-white/5'
    : 'border-border text-foreground hover:bg-muted';
  const iconWrap = isDark ? 'bg-white/5 text-white' : 'bg-muted text-foreground';

  const waLink = contact.whatsapp
    ? `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('আমি অর্ডার করতে চাই')}`
    : null;
  const telLink = contact.phone ? `tel:${contact.phone.replace(/\s+/g, '')}` : null;

  const progressPct = clientErr
    ? 0
    : Math.max(0, Math.min(100, ((COUNTDOWN_SECONDS - secondsLeft) / COUNTDOWN_SECONDS) * 100));

  return (
    <div className={`${wrap} flex flex-col items-center justify-center p-6 text-center`}>
      <div className={`${card} max-w-md w-full rounded-2xl p-6 sm:p-8 space-y-5 shadow-lg`}>
        <div className={`mx-auto h-14 w-14 rounded-full flex items-center justify-center ${iconWrap}`}>
          {clientErr ? <AlertTriangle className="h-7 w-7" /> : <ServerCrash className="h-7 w-7" />}
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-bold">{heading}</h1>
          <p className={`text-sm sm:text-base ${sub} leading-relaxed`}>{body}</p>
        </div>

        {/* Auto-retry countdown — only on 5xx */}
        {!clientErr && (
          <div className={`rounded-xl px-4 py-3 text-sm ${isDark ? 'bg-white/5' : 'bg-muted'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={sub}>
                {paused
                  ? 'ট্যাব নিষ্ক্রিয় — পুনরায় ফোকাস করলে চলবে'
                  : <>আবার চেষ্টা করা হবে <span className="font-bold tabular-nums">{secondsLeft}</span> সেকেন্ডে</>}
              </span>
              {retryCount > 0 && (
                <span className={`text-xs ${sub}`}>চেষ্টা: {retryCount}</span>
              )}
            </div>
            <div className={`mt-2 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-background'}`}>
              <div
                className={`h-full transition-all duration-1000 ease-linear ${isDark ? 'bg-[#d4af37]' : 'bg-primary'}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Primary CTA differs by error type */}
        <div className="flex flex-col gap-3">
          {clientErr ? (
            <Link
              to="/"
              className={`inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full font-bold transition ${primaryBtn}`}
            >
              <Home className="h-5 w-5" />
              হোমপেজে যান
            </Link>
          ) : (
            <button
              onClick={handleManualRetry}
              className={`inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full font-bold transition ${primaryBtn}`}
            >
              <RefreshCw className="h-5 w-5" />
              এখনই আবার চেষ্টা করুন
            </button>
          )}

          {waLink && (
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-[#25D366] text-white font-bold hover:opacity-95 transition"
            >
              <MessageCircle className="h-5 w-5" />
              WhatsApp এ অর্ডার করুন
            </a>
          )}
          {telLink && (
            <a
              href={telLink}
              onClick={() => {
                if (!contact.phone) return;
                const slug = typeof window !== 'undefined' && window.location.pathname.startsWith('/p/')
                  ? window.location.pathname.replace('/p/', '').split('/')[0]
                  : undefined;
                handleTrackedCallClick({
                  phoneNumber: contact.phone,
                  landingPageSlug: slug,
                  buttonLocation: 'outage_fallback_call_button',
                });
              }}
              className={`inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full font-bold border transition ${ghostBtn}`}
            >
              <Phone className="h-5 w-5" />
              ফোন করে অর্ডার করুন
              {contact.phone && <span className="font-normal text-sm opacity-90">({contact.phone})</span>}
            </a>
          )}
        </div>

        {/* Secondary action — for 5xx, give a way home; for 4xx, manual retry */}
        {clientErr ? (
          <button
            onClick={handleManualRetry}
            className={`inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full text-sm font-semibold border transition ${ghostBtn}`}
          >
            <RefreshCw className="h-4 w-4" />
            আবার চেষ্টা করুন
          </button>
        ) : (
          <Link
            to="/"
            className={`inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full text-sm font-semibold border transition ${ghostBtn}`}
          >
            <Home className="h-4 w-4" />
            হোমপেজে যান
          </Link>
        )}
      </div>
    </div>
  );
};

export default LandingOutageCard;
