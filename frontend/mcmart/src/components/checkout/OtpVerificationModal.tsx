import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, CheckCircle, Phone, ShieldCheck, PhoneCall } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { normalizeBdPhone } from '@/lib/customerRating';
import { useCallCenterConfig } from '@/hooks/useCallCenterConfig';
import { useBrandingContact } from '@/hooks/useBrandingContact';
import { telHref, toLocalDisplay } from '@/lib/phone';

interface OtpVerificationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phone: string;
  /** Auto-send OTP when the modal opens (skips the manual send step). */
  autoSend?: boolean;
  /** Called after the OTP is verified. Receives the single-use token issued
   *  by the customer-auth function — checkout passes this to
   *  create-order-secure to prove the new customer's phone is verified. */
  onVerified: (token?: string | null) => void;
}

const useFallbackContactPhone = () => {
  const query = useBrandingContact();
  return { ...query, data: query.data?.contact_phone || null };
};

const OtpVerificationModal = ({ open, onOpenChange, phone, autoSend = false, onVerified }: OtpVerificationModalProps) => {
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [expiryMinutes, setExpiryMinutes] = useState(5);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const autoSendFiredRef = useRef(false);

  const { data: callConfig } = useCallCenterConfig();
  const { data: fallbackPhone } = useFallbackContactPhone();
  const supportPhone = (callConfig?.enabled && callConfig?.number) || fallbackPhone || '';

  useEffect(() => {
    if (open) {
      setOtpCode('');
      setOtpSent(false);
      setOtpVerified(false);
      setCountdown(0);
      autoSendFiredRef.current = false;
    }
  }, [open]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  // Auto-focus first input when OTP is sent
  useEffect(() => {
    if (otpSent && !otpVerified) {
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  }, [otpSent, otpVerified]);

  const handleSendOtp = async () => {
    if (countdown > 0) return;
    setOtpSending(true);
    try {
      const normalizedPhone = normalizeBdPhone(phone);
      if (!normalizedPhone) throw new Error('সঠিক ফোন নম্বর দিন');
      const { data, error } = await supabase.functions.invoke('mc-customer-auth', {
        body: { action: 'send-otp', phone: normalizedPhone },
      });
      const backendError = (data as any)?.error;
      const backendRetryAfter = Number((data as any)?.retry_after) || 0;
      if (error && !backendError) throw new Error('OTP পাঠাতে সমস্যা হয়েছে। আবার চেষ্টা করুন অথবা কল সেন্টারে কল করুন।');
      if (backendError) {
        if (backendRetryAfter > 0) {
          setOtpSent(true);
          setCountdown(backendRetryAfter);
        }
        throw new Error(backendError);
      }
      if (!data?.success) throw new Error('OTP পাঠাতে সমস্যা হয়েছে। আবার চেষ্টা করুন অথবা কল সেন্টারে কল করুন।');
      setOtpSent(true);
      const cooldown = data?.otp_resend_cooldown || 60;
      const expiry = data?.otp_expiry_minutes || 5;
      setResendCooldown(cooldown);
      setExpiryMinutes(expiry);
      setCountdown(cooldown);
      toast.success('OTP পাঠানো হয়েছে');
    } catch (err: any) {
      toast.error(err.message || 'OTP পাঠাতে সমস্যা হয়েছে');
    } finally {
      setOtpSending(false);
    }
  };

  // Auto-send when modal opens with autoSend=true (one-shot per open)
  useEffect(() => {
    if (open && autoSend && !autoSendFiredRef.current && !otpSent && !otpSending) {
      autoSendFiredRef.current = true;
      handleSendOtp();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, autoSend]);

  const handleDigitChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const newCode = otpCode.split('');
    while (newCode.length < 6) newCode.push('');
    newCode[index] = digit;
    const joined = newCode.join('');
    setOtpCode(joined);
    if (digit && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    setOtpCode(pasted);
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleVerifyOtp = async () => {
    const submitted = otpCode.replace(/\s/g, '').trim();
    if (submitted.length !== 6) {
      toast.error('৬ ডিজিটের OTP দিন');
      return;
    }
    setOtpVerifying(true);
    try {
      const normalizedPhone = normalizeBdPhone(phone);
      if (!normalizedPhone) throw new Error('সঠিক ফোন নম্বর দিন');
      const { data, error } = await supabase.functions.invoke('mc-customer-auth', {
        body: { action: 'verify-otp', phone: normalizedPhone, otp: submitted },
      });
      const backendError = (data as any)?.error;
      if (backendError) throw new Error('OTP কোড সঠিক নয় অথবা মেয়াদ শেষ হয়েছে।');
      if (error) throw new Error('OTP যাচাই করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      if (!data?.success) throw new Error('OTP কোড সঠিক নয় অথবা মেয়াদ শেষ হয়েছে।');

      setOtpVerified(true);
      const issuedToken = (data as any)?.otp_token || null;
      toast.success('ফোন নম্বর যাচাই সফল!');
      setTimeout(() => {
        onVerified(issuedToken);
        onOpenChange(false);
      }, 600);
    } catch (err: any) {
      toast.error(err.message || 'OTP যাচাই করা যায়নি');
    } finally {
      setOtpVerifying(false);
    }
  };

  const otpDigits = otpCode.padEnd(6, ' ').split('');
  // When autoSend is true we always render the input view (with a
  // sending-spinner overlay during the initial send) to avoid the
  // user ever seeing a manual "Send OTP" button.
  const showInputView = otpSent || autoSend;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[340px] sm:max-w-sm p-0 gap-0 overflow-hidden rounded-2xl border-0 shadow-xl">
        <div className="bg-primary px-5 py-5 text-center">
          <div className="mx-auto mb-3 w-14 h-14 rounded-full bg-primary-foreground/15 flex items-center justify-center backdrop-blur-sm">
            <ShieldCheck className="h-7 w-7 text-primary-foreground" />
          </div>
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-primary-foreground text-lg font-bold">
              মোবাইল নাম্বার ভেরিফাই করুন
            </DialogTitle>
            <DialogDescription className="text-primary-foreground/75 text-xs leading-relaxed">
              আপনার মোবাইল নাম্বারে ৬ ডিজিটের OTP পাঠানো হয়েছে।
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="px-5 py-5 space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-border/60">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Phone className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">ফোন নম্বর</p>
              <p className="text-sm font-semibold text-foreground tracking-wide">{phone}</p>
            </div>
          </div>

          {otpVerified ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center animate-in zoom-in-50 duration-300">
                <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
              <p className="text-sm font-semibold text-green-600 dark:text-green-400">যাচাই সফল!</p>
            </div>
          ) : showInputView ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-foreground mb-2.5 block text-center">
                  ৬ ডিজিটের OTP কোড দিন
                </label>
                <div className="flex justify-center gap-2" onPaste={handlePaste}>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <input
                      key={i}
                      ref={el => { inputRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      disabled={otpSending && !otpSent}
                      value={otpDigits[i]?.trim() || ''}
                      onChange={(e) => handleDigitChange(i, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(i, e)}
                      className={cn(
                        "w-11 h-12 text-center text-lg font-bold rounded-xl border-2 bg-background transition-all duration-200 outline-none",
                        "focus:border-primary focus:ring-2 focus:ring-primary/20",
                        otpDigits[i]?.trim() ? "border-primary/40 text-foreground" : "border-border text-muted-foreground"
                      )}
                    />
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground mt-2 text-center">
                  {otpSending && !otpSent
                    ? 'OTP পাঠানো হচ্ছে...'
                    : `OTP ${expiryMinutes} মিনিট পর মেয়াদ শেষ হবে`}
                </p>
              </div>

              <Button
                onClick={handleVerifyOtp}
                disabled={otpVerifying || otpSending || otpCode.replace(/\s/g, '').length !== 6}
                className="w-full h-11 text-sm font-semibold rounded-xl"
              >
                {otpVerifying ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> যাচাই হচ্ছে...</>
                ) : (
                  'ভেরিফাই করুন'
                )}
              </Button>

              <div className="text-center">
                {countdown > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    পুনরায় পাঠাতে <span className="font-semibold text-foreground">{Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}</span> অপেক্ষা করুন
                  </p>
                ) : (
                  <Button variant="link" size="sm" onClick={handleSendOtp} disabled={otpSending} className="text-xs h-auto p-0">
                    {otpSending ? (
                      <><Loader2 className="mr-1 h-3 w-3 animate-spin" /> পাঠানো হচ্ছে...</>
                    ) : (
                      'পুনরায় OTP পাঠান'
                    )}
                  </Button>
                )}
              </div>

              {supportPhone && (
                <div className="pt-2 border-t border-border/60 space-y-1.5 text-center">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    OTP না পেলে আমাদের কল সেন্টারে কল করে অর্ডার কনফার্ম করুন।
                  </p>
                  <a
                    href={telHref(supportPhone)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary/10 text-primary text-xs font-bold hover:bg-primary/15"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    কল করুন: {toLocalDisplay(supportPhone)}
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-6">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <p className="text-xs text-muted-foreground">OTP পাঠানো হচ্ছে...</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OtpVerificationModal;
