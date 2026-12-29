import { AlertTriangle, Info, Phone as PhoneIcon, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { DuplicateOrder } from '@/hooks/useDuplicateOrderCheck';
import { useFooterSettings } from '@/hooks/useFooterSettings';
import { telHref, waHref } from '@/lib/phone';

interface DuplicateOrderWarningProps {
  duplicates: DuplicateOrder[];
  /** Optional override. If omitted, uses admin WhatsApp/contact settings. */
  contactPhone?: string;
}

const statusBengali: Record<string, string> = {
  pending: 'পেন্ডিং',
  confirmed: 'কনফার্মড',
  shipped: 'শিপড',
  cancelled: 'ক্যান্সেলড',
  returned: 'রিটার্নড',
};

const DuplicateOrderWarning = ({ duplicates, contactPhone }: DuplicateOrderWarningProps) => {
  const { data: footerSettings } = useFooterSettings();
  const raw = contactPhone || footerSettings?.whatsapp_number || footerSettings?.contact_phone || '';
  const tel = telHref(raw);
  const wa = waHref(raw, 'আমি আমার অর্ডার সম্পর্কে জানতে চাই।');

  if (duplicates.length === 0) return null;

  const activeDuplicates = duplicates.filter(d => d.type === 'active');
  const failedDuplicates = duplicates.filter(d => d.type === 'failed');

  return (
    <div className="mt-2 space-y-2">
      {activeDuplicates.length > 0 && (
        <div className="p-3 bg-destructive/5 border border-destructive/30 rounded-xl space-y-2.5">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="space-y-1.5 text-sm">
              <p className="font-bold text-destructive">⚠️ ডুপ্লিকেট অর্ডার সতর্কতা!</p>
              <p className="text-destructive/80">এই নম্বরে ইতিমধ্যে একই প্রোডাক্টের অর্ডার চলমান আছে:</p>
              <ul className="space-y-1.5">
                {activeDuplicates.map((d, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-1.5 text-foreground">
                    <span className="w-1.5 h-1.5 rounded-full bg-destructive shrink-0" />
                    <span className="font-semibold">{d.productName}</span>
                    <span className="text-muted-foreground">— #{d.orderNumber}</span>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-destructive/10 text-destructive text-xs font-semibold">
                      {statusBengali[d.status] || d.status}
                    </span>
                  </li>
                ))}
              </ul>
              {(tel || wa) && (
                <p className="text-destructive/80 leading-relaxed">
                  একই প্রোডাক্ট আবার অর্ডার করলে <strong>ডুপ্লিকেট ডেলিভারি, রিটার্ন রিস্ক ও অতিরিক্ত খরচ</strong> হতে পারে।
                  আবার অর্ডার করতে চাইলে আগে আমাদের সাথে যোগাযোগ করুন:
                </p>
              )}
            </div>
          </div>
          {(tel || wa) && (
            <div className="flex gap-2 pl-7">
              {tel && (
                <Button type="button" size="sm" variant="outline" className="rounded-full text-xs h-8" asChild>
                  <a href={tel}>
                    <PhoneIcon className="h-3.5 w-3.5 mr-1" /> কল করুন
                  </a>
                </Button>
              )}
              {wa && (
                <Button type="button" size="sm" className="bg-green-600 hover:bg-green-700 text-white rounded-full text-xs h-8" asChild>
                  <a href={wa} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-3.5 w-3.5 mr-1" /> WhatsApp
                  </a>
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {failedDuplicates.length > 0 && (
        <div className="p-3 bg-[#f0f7f2] border border-[#1f7a4c]/20 rounded-xl space-y-1.5">
          <div className="flex items-start gap-2">
            <Info className="h-5 w-5 text-[#1f7a4c] shrink-0 mt-0.5" />
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold text-[#166534]">আপনার পূর্বের অর্ডার সম্পূর্ণ হয়নি</p>
              <p className="text-[#166534]/80 leading-relaxed">
                এবার নিশ্চিন্তে অর্ডার করুন — পণ্য হাতে পেয়ে টাকা দিন। আমরা আপনার সেবায় প্রস্তুত। 🙏
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DuplicateOrderWarning;
