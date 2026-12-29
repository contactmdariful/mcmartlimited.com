import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Phone, MessageCircle, Clock, AlertTriangle, ShieldAlert } from 'lucide-react';
import { useFooterSettings } from '@/hooks/useFooterSettings';
import { telHref, waHref, toLocalDisplay } from '@/lib/phone';

interface OrderLimitModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: 'ORDER_COOLDOWN' | 'CUSTOMER_BLOCKED';
  message?: string;
  /** Preferred: precise retry window from edge function (`retry_after_seconds`). */
  retrySeconds?: number;
  /** Legacy fallback when only the admin window in hours is known. */
  timeWindowHours?: number;
}

const OrderLimitModal = ({ open, onOpenChange, type, message, retrySeconds, timeWindowHours }: OrderLimitModalProps) => {
  const { data: footerSettings } = useFooterSettings();
  const [remainingTime, setRemainingTime] = useState('');
  // Recompute the expiry whenever the modal is opened with new retry data so
  // repeated rejections always show the current countdown (not the first one).
  const [expiryTime, setExpiryTime] = useState(0);

  useEffect(() => {
    if (!open || type !== 'ORDER_COOLDOWN') return;
    if (retrySeconds && retrySeconds > 0) {
      setExpiryTime(Date.now() + retrySeconds * 1000);
    } else if (timeWindowHours && timeWindowHours > 0) {
      setExpiryTime(Date.now() + timeWindowHours * 60 * 60 * 1000);
    }
  }, [open, type, retrySeconds, timeWindowHours]);

  const contactRaw = footerSettings?.whatsapp_number || footerSettings?.contact_phone || '';
  const displayPhone = toLocalDisplay(contactRaw);
  const tel = telHref(contactRaw);

  useEffect(() => {
    if (!expiryTime || type !== 'ORDER_COOLDOWN') return;

    const updateTimer = () => {
      const diff = expiryTime - Date.now();
      if (diff <= 0) {
        setRemainingTime('00:00:00');
        return;
      }
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setRemainingTime(
        `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
      );
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [expiryTime, type]);

  const isBlocked = type === 'CUSTOMER_BLOCKED';
  const whatsappMessage = isBlocked
    ? 'আমার অ্যাকাউন্ট ব্লক হয়ে গেছে। অর্ডার করতে চাই।'
    : 'আমার অর্ডার লিমিট শেষ হয়ে গেছে। আরেকটি অর্ডার করতে চাই।';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 gap-0 rounded-2xl overflow-hidden border-0" aria-describedby="order-limit-desc">
        <DialogTitle className="sr-only">
          {isBlocked ? 'অ্যাকাউন্ট ব্লক করা হয়েছে' : 'অর্ডার সীমা পূর্ণ হয়েছে'}
        </DialogTitle>
        <DialogDescription id="order-limit-desc" className="sr-only">
          {isBlocked ? 'আপনার অ্যাকাউন্ট ব্লক করা হয়েছে' : 'অর্ডার লিমিট শেষ হয়েছে'}
        </DialogDescription>
        {/* Header */}
        <div className={`px-6 py-5 text-center ${isBlocked ? 'bg-gradient-to-b from-red-50 to-white' : 'bg-gradient-to-b from-amber-50 to-white'}`}>
          <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-3 ${isBlocked ? 'bg-red-100' : 'bg-amber-100'}`}>
            {isBlocked ? (
              <ShieldAlert className="h-8 w-8 text-red-600" />
            ) : (
              <AlertTriangle className="h-8 w-8 text-amber-600" />
            )}
          </div>
          <h3 className="text-xl font-bold text-[#1a1a1a]">
            {isBlocked ? 'অ্যাকাউন্ট ব্লক করা হয়েছে' : 'অর্ডার সীমা পূর্ণ হয়েছে'}
          </h3>
          <p className="text-sm text-[#666] mt-1.5 leading-relaxed">
            {message || (isBlocked 
              ? 'আপনার অ্যাকাউন্ট ব্লক করা হয়েছে। সরাসরি যোগাযোগ করুন।'
              : 'আপনি নির্ধারিত সময়ের মধ্যে সর্বোচ্চ অর্ডার সংখ্যায় পৌঁছে গেছেন।'
            )}
          </p>
        </div>

        {/* Countdown Timer */}
        {type === 'ORDER_COOLDOWN' && remainingTime && (
          <div className="mx-6 -mt-1 mb-4">
            <div className="bg-[#1a1a1a] rounded-xl p-4 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-medium text-amber-400 uppercase tracking-wider">পুনরায় অর্ডার করতে অপেক্ষা করুন</span>
              </div>
              <div className="font-mono text-3xl font-bold text-white tracking-[0.2em]">
                {remainingTime}
              </div>
              <div className="flex justify-center gap-8 mt-1">
                <span className="text-[10px] text-gray-400">ঘন্টা</span>
                <span className="text-[10px] text-gray-400">মিনিট</span>
                <span className="text-[10px] text-gray-400">সেকেন্ড</span>
              </div>
            </div>
          </div>
        )}

        {/* Contact Section */}
        <div className="px-6 pb-6 space-y-3">
          <div className="text-center">
            <p className="text-sm font-semibold text-[#333] mb-1">
              এখনই অর্ডার করতে চান?
            </p>
            <p className="text-xs text-[#888]">
              সরাসরি আমাদের সাথে যোগাযোগ করুন
            </p>
          </div>

          {tel && (
            <a
              href={tel}
              className="flex items-center justify-center gap-2.5 w-full h-12 rounded-xl bg-[#1f7a4c] text-white font-semibold text-base hover:bg-[#1a6b42] active:scale-[0.98] transition-all"
            >
              <Phone className="h-5 w-5" />
              কল করুন — {displayPhone}
            </a>
          )}

          {waHref(contactRaw, whatsappMessage) && (
            <a
              href={waHref(contactRaw, whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2.5 w-full h-12 rounded-xl bg-[#25D366] text-white font-semibold text-base hover:bg-[#20bd5a] active:scale-[0.98] transition-all"
            >
              <MessageCircle className="h-5 w-5" />
              WhatsApp এ মেসেজ করুন
            </a>
          )}

          <button
            onClick={() => onOpenChange(false)}
            className="w-full text-center text-sm text-[#999] hover:text-[#666] py-2 transition-colors"
          >
            বন্ধ করুন
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OrderLimitModal;
