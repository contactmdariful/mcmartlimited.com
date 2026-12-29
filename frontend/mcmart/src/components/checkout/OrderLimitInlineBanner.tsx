import { useEffect, useState } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

interface Props {
  /** Unix epoch ms when the cooldown ends. Pass 0/null to hide. */
  expiresAt: number | null;
  /** Optional Bengali message shown above the timer. */
  message?: string;
  /** Called once the countdown reaches 00:00:00 so the parent can re-enable submit. */
  onExpire?: () => void;
}

function format(diffMs: number): string {
  if (diffMs <= 0) return '00:00:00';
  const s = Math.floor(diffMs / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/**
 * Inline banner rendered directly on the checkout form when the secure order
 * function returns ORDER_LIMIT_EXCEEDED. Complements the modal — the banner
 * stays visible after the modal is dismissed so the customer always sees the
 * remaining cooldown time without re-submitting.
 */
const OrderLimitInlineBanner = ({ expiresAt, message, onExpire }: Props) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  useEffect(() => {
    if (!expiresAt) return;
    if (now >= expiresAt) onExpire?.();
  }, [now, expiresAt, onExpire]);

  if (!expiresAt) return null;
  const diff = expiresAt - now;
  const expired = diff <= 0;

  return (
    <div
      role="alert"
      aria-live="polite"
      className="rounded-xl border border-amber-300 bg-amber-50 p-3 sm:p-4 flex items-start gap-3"
    >
      <div className="shrink-0 w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center">
        <AlertTriangle className="h-5 w-5 text-amber-600" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-amber-900 leading-snug">
          {message ||
            'এই নাম্বার দিয়ে নির্ধারিত সময়ের মধ্যে অর্ডার করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'}
        </p>
        <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#1a1a1a] px-3 py-1.5">
          <Clock className="h-3.5 w-3.5 text-amber-400" />
          <span className="font-mono text-base font-bold text-white tracking-[0.15em]">
            {format(diff)}
          </span>
        </div>
        {expired && (
          <p className="mt-2 text-xs font-semibold text-emerald-700">
            এখন আবার অর্ডার করতে পারবেন।
          </p>
        )}
      </div>
    </div>
  );
};

export default OrderLimitInlineBanner;
