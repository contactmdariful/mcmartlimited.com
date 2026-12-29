import { Loader2, BadgeCheck, AlertTriangle, PhoneCall, ShieldCheck, RotateCw } from 'lucide-react';
import type { PhoneRatingState } from '@/hooks/usePhoneRatingCheck';
import { useBrandingContact } from '@/hooks/useBrandingContact';
import { telHref, waHref, toLocalDisplay } from '@/lib/phone';

interface Props {
  state: PhoneRatingState;
}


const PhoneRatingNotice = ({ state }: Props) => {
  const { data: branding } = useBrandingContact();

  if (state.status === 'idle') return null;

  if (state.status === 'checking') {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1.5">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>রেটিং চেক করা হচ্ছে...</span>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="flex items-center gap-2 mt-1.5 px-2.5 py-1.5 rounded-md bg-muted border border-border">
        <RotateCw className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        <span className="text-xs text-muted-foreground">
          রেটিং চেক করা যায়নি, আবার চেষ্টা করুন।
        </span>
      </div>
    );
  }

  if (state.status === 'good') {
    return (
      <div className="flex items-center gap-2 mt-1.5 px-2.5 py-1.5 rounded-md bg-primary/5 border border-primary/20">
        <BadgeCheck className="h-4 w-4 text-primary shrink-0" />
        <span className="text-xs font-semibold text-primary">
          ডেলিভারি রেটিং ভালো — সরাসরি অর্ডার করতে পারবেন।
        </span>
      </div>
    );
  }

  if (state.status === 'new') {
    return (
      <div className="mt-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/30">
        <div className="flex items-start gap-2">
          <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-foreground leading-relaxed">
            <p className="font-bold text-amber-700 dark:text-amber-300">নতুন কাস্টমার</p>
            <p className="mt-0.5 text-muted-foreground">
              অর্ডার কনফার্ম করার সময় মোবাইল OTP ভেরিফিকেশন লাগতে পারে।
            </p>
          </div>
        </div>
      </div>
    );
  }

  // status === 'low'
  if (state.gatewayConfigured) {
    return (
      <div className="mt-2 p-3 rounded-lg bg-destructive/5 border border-destructive/30">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-foreground leading-relaxed">
            <p className="font-bold text-destructive">অগ্রিম পেমেন্ট প্রয়োজন</p>
            <p className="mt-0.5">
              আপনার কুরিয়ার রেটিং কম হওয়ায় অর্ডার কনফার্ম করতে{' '}
              <span className="font-bold text-destructive">৳{state.advanceAmount}</span>{' '}
              অগ্রিম পেমেন্ট প্রয়োজন। অর্ডার সাবমিট করার পরে পেমেন্ট পেইজে রিডাইরেক্ট হবে।
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Low rating + gateway NOT configured → contact instruction
  const phone = branding?.contact_phone || branding?.whatsapp_number;
  return (
    <div className="mt-2 p-3 rounded-lg bg-destructive/10 border border-destructive/40">
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-foreground leading-relaxed flex-1">
          <p className="font-bold text-destructive">অগ্রিম পেমেন্ট প্রয়োজন</p>
          <p className="mt-0.5">
            আপনার ডেলিভারি রেটিং কম। অর্ডার কনফার্ম করতে সরাসরি আমাদের সাথে যোগাযোগ করুন।
          </p>
          {phone && (
            <div className="flex flex-wrap gap-2 mt-2">
              <a
                href={telHref(phone)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-destructive text-destructive-foreground text-xs font-semibold"
              >
                <PhoneCall className="h-3.5 w-3.5" /> কল করুন {toLocalDisplay(phone)}
              </a>
              {branding?.whatsapp_number && (
                <a
                  href={waHref(branding.whatsapp_number, 'আমার কুরিয়ার রেটিং কম, অর্ডার কনফার্ম করতে চাই।')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold"
                >
                  WhatsApp
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PhoneRatingNotice;
