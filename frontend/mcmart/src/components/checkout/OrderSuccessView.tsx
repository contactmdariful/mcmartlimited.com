import { Link } from 'react-router-dom';
import { Copy, Check, Truck, PhoneCall } from 'lucide-react';
import Confetti from '@/components/common/Confetti';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCallCenterConfig } from '@/hooks/useCallCenterConfig';
import { telHrefForCall, normalizeCallNumber } from '@/lib/callPhone';
import { handleTrackedCallClick } from '@/lib/callTracking';
import './OrderSuccess.css';

interface OrderItem {
  productName: string;
  size: string;
  quantity: number;
  price: number;
  image?: string;
}

interface OrderSuccessViewProps {
  orderNumber: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  items?: OrderItem[];
  subtotal?: number;
  shippingCost?: number;
  total?: number;
  shippingZone?: 'inside_dhaka' | 'outside_dhaka';
}

const bn = (n: number) => `৳${Number(n || 0).toLocaleString('en-US')}`;

/** Show the hotline like 09644-840035 for readability (dialling uses the clean number). */
const prettyPhone = (clean: string) =>
  /^0\d{10}$/.test(clean) ? `${clean.slice(0, 5)}-${clean.slice(5)}` : clean;

const Leaf = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
    <path d="M10 110 C 20 40, 70 10, 112 8 C 108 52, 78 100, 10 110 Z" fill="#5cb83a" />
    <path d="M10 110 C 40 80, 70 45, 108 12" stroke="#3f9425" strokeWidth="3" fill="none" />
    <path d="M30 108 C 26 70, 40 40, 60 22 C 70 50, 60 88, 30 108 Z" fill="#7fcf4f" opacity=".75" />
  </svg>
);

const OrderSuccessView = ({
  orderNumber,
  customerPhone,
  items = [],
  shippingCost = 0,
  total = 0,
  shippingZone = 'inside_dhaka',
}: OrderSuccessViewProps) => {
  const [copied, setCopied] = useState(false);
  const { data: callCfg } = useCallCenterConfig();

  const estimatedDelivery = shippingZone === 'inside_dhaka' ? '১-২ দিন' : '২-৪ দিন';

  const callTel = callCfg?.enabled ? telHrefForCall(callCfg.number) : null;
  const callNorm = callCfg?.enabled ? normalizeCallNumber(callCfg.number) : null;
  const showCall =
    !!callTel && !!callNorm?.valid &&
    (callCfg!.showPages.includes('thank_you') || callCfg!.showPages.includes('all'));

  const handleCopyOrderNumber = () => {
    try { navigator.clipboard.writeText(orderNumber); } catch { /* ignore */ }
    setCopied(true);
    toast.success('কপি হয়েছে!');
    setTimeout(() => setCopied(false), 2000);
  };

  const last4 = (customerPhone || '').replace(/\D/g, '').slice(-4);
  const trackHref = `/track-order?order=${encodeURIComponent(orderNumber)}${last4 ? `&phone_last_4=${last4}` : ''}`;

  return (
    <div className="os-page">
      <Confetti duration={4000} pieceCount={70} />
      <Leaf className="os-leaf os-leaf-tl" />
      <Leaf className="os-leaf os-leaf-tr" />
      <Leaf className="os-leaf os-leaf-bl" />
      <svg className="os-wave" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40 C 360 0, 720 70, 1080 30 C 1260 10, 1380 20, 1440 30 L1440 70 L0 70 Z" fill="#cdeab4" />
        <path d="M0 55 C 400 25, 800 75, 1440 45 L1440 70 L0 70 Z" fill="#a8d98a" />
      </svg>

      <main className="relative z-10 mx-auto flex max-w-2xl flex-col gap-5 px-4 pt-7 pb-24 sm:pt-10 sm:pb-20">
        {/* Success header */}
        <div className="text-center">
          <div className="os-badge">
            <div className="os-badge-halo" />
            <span className="os-rays os-rays-l" aria-hidden="true"><span /><span /><span /></span>
            <div className="os-badge-dot">
              <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
                <path d="M10 21 L17 28 L30 13" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="os-rays os-rays-r" aria-hidden="true"><span /><span /><span /></span>
          </div>
          <h1 className="os-rise mt-3 text-[1.45rem] leading-snug sm:text-3xl font-bold text-[#0b6a26]">
            আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে!
          </h1>
          <p className="os-rise mx-auto mt-1.5 max-w-md text-sm sm:text-base text-neutral-600" style={{ animationDelay: '.1s' }}>
            আপনার অর্ডারটি আমাদের কাছে পৌঁছেছে। শীঘ্রই আমাদের প্রতিনিধি আপনার সাথে যোগাযোগ করবে।
          </p>
        </div>

        {/* Order number + delivery estimate */}
        <div className="os-banner os-rise" style={{ animationDelay: '.2s' }}>
          <div className="os-banner-left">
            <p className="text-sm opacity-90">অর্ডার নম্বর</p>
            <div className="mt-0.5 flex items-center gap-3">
              <p className="text-2xl sm:text-[1.7rem] font-bold tracking-wide break-all">{orderNumber}</p>
              <button
                type="button"
                onClick={handleCopyOrderNumber}
                className="os-copy shrink-0"
                aria-label={copied ? 'কপি হয়েছে' : 'অর্ডার নম্বর কপি করুন'}
              >
                {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
              </button>
            </div>
          </div>
          <div className="os-banner-right">
            <Truck className="h-10 w-10 shrink-0 text-[#13922a]" strokeWidth={1.8} aria-hidden="true" />
            <div>
              <p className="text-sm text-neutral-700">সম্ভাব্য ডেলিভারি</p>
              <p className="text-xl font-bold text-[#0b5d24]">{estimatedDelivery}</p>
            </div>
          </div>
        </div>

        {/* Order summary */}
        {items.length > 0 && (
          <section className="os-card os-rise mt-3" style={{ animationDelay: '.3s' }} aria-label="অর্ডার সারাংশ">
            <h2 className="os-card-title">অর্ডার সারাংশ</h2>
            <ul className="space-y-3">
              {items.map((item, i) => (
                <li key={i} className="flex items-center gap-3 sm:gap-4">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.productName}
                      className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-xl object-cover bg-neutral-50"
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-neutral-900 sm:text-lg leading-tight line-clamp-2">{item.productName}</p>
                    <p className="text-sm text-neutral-600">পরিমাণ: {item.quantity}</p>
                  </div>
                  <p className="shrink-0 font-bold text-[#0b6a26] sm:text-lg">{bn(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-neutral-100 pt-3 space-y-2">
              {shippingCost > 0 && (
                <div className="flex justify-between text-sm text-neutral-600">
                  <span>ডেলিভারি চার্জ</span>
                  <span>{bn(shippingCost)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-lg sm:text-xl font-bold text-[#0b6a26]">সর্বমোট মূল্য</span>
                <span className="os-total-pill text-xl sm:text-2xl font-bold text-[#0b5d24]">{bn(total)}</span>
              </div>
            </div>
          </section>
        )}

        {/* Call for any information */}
        {showCall && (
          <a
            href={callTel!}
            className="os-call os-rise"
            style={{ animationDelay: '.4s' }}
            onClick={() => {
              try {
                handleTrackedCallClick({
                  phoneNumber: callNorm!.clean,
                  landingPageSlug: 'order-success',
                  buttonLocation: 'thank_you_call_button',
                  customerPhone: customerPhone || undefined,
                });
              } catch { /* ignore */ }
            }}
            aria-label={`যেকোনো তথ্যের জন্য কল করুন ${callNorm!.clean}`}
          >
            <PhoneCall className="h-8 w-8 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span className="leading-tight">
              <span className="block font-bold sm:text-lg">যেকোনো তথ্যের জন্য কল করুন</span>
              <span className="block text-xl sm:text-2xl font-extrabold tracking-wide">{prettyPhone(callNorm!.clean)}</span>
            </span>
          </a>
        )}

        <Link to={trackHref} className="os-rise mx-auto text-sm font-semibold text-[#0b6a26] underline underline-offset-4" style={{ animationDelay: '.5s' }}>
          অর্ডার ট্র্যাক করুন
        </Link>
      </main>
    </div>
  );
};

export default OrderSuccessView;
