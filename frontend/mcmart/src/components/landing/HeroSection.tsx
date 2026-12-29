import { Button } from '@/components/ui/button';
import {
  ShoppingCart,
  Phone,
  Lock,
  ShieldCheck,
  BadgeCheck,
  Banknote,
  Flame,
  Truck,
  Award,
  CheckCircle2,
  Sparkles,
  Info,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { LandingProduct, LandingSection } from '@/hooks/useLandingPage';
import ultraHotHero from '@/assets/ultra-hot-hero-banner.webp';
import { useCallCenterConfig } from '@/hooks/useCallCenterConfig';
import { normalizeCallNumber, telHrefForCall } from '@/lib/callPhone';
import { handleTrackedCallClick } from '@/lib/callTracking';

interface HeroSectionProps {
  product: LandingProduct;
  section?: LandingSection;
  onOrder: () => void;
  ctaText?: string;
}

const HeroSection = ({ product, section, onOrder, ctaText }: HeroSectionProps) => {
  const content = section?.content || {};
  const headline = content.headline || 'পুরুষদের আত্মবিশ্বাস ও পারফরম্যান্স সাপোর্টের জন্য Ultra Hot';
  const subHeadline = content.sub_headline || 'এনার্জি, স্ট্যামিনা ও আত্মবিশ্বাস সাপোর্টে জনপ্রিয় সাপ্লিমেন্ট';
  const buttonLabel = content.cta_text || ctaText || 'এখনই অর্ডার করুন';
  const heroImage = ultraHotHero;
  const { data: callCfg } = useCallCenterConfig();
  const callNorm = normalizeCallNumber(callCfg?.enabled ? callCfg.number : '');
  const callTel = telHrefForCall(callNorm.clean);
  const showCallButton = !!(callCfg?.enabled && callNorm.clean && callTel);
  const slugFromPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/p/')
    ? window.location.pathname.replace('/p/', '').split('/')[0]
    : undefined;
  const hasDiscount = product.compare_price && product.compare_price > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.compare_price! - product.price) / product.compare_price!) * 100)
    : 50;
  const savings = hasDiscount ? product.compare_price! - product.price : 2001;
  const regularPrice = product.compare_price || 4000;

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary/95 to-[hsl(142_72%_12%)] text-primary-foreground">
      {/* Decorative glow blobs */}
      <div className="absolute -top-40 -right-32 w-[28rem] h-[28rem] rounded-full bg-accent/25 blur-3xl animate-pulse" aria-hidden />
      <div className="absolute -bottom-40 -left-32 w-[28rem] h-[28rem] rounded-full bg-primary-foreground/10 blur-3xl" aria-hidden />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_45%,hsl(var(--accent)/0.22),transparent_60%)]" aria-hidden />
      {/* Subtle grid texture */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(hsl(var(--primary-foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary-foreground)) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
        aria-hidden
      />

      <div className="landing-container-wide relative py-10 md:py-16 lg:py-24">
        <div className="grid md:grid-cols-[1.1fr_1fr] gap-10 lg:gap-16 items-center">
          {/* ========== IMAGE SIDE ========== */}
          <div className="order-1 md:order-2 flex justify-center md:justify-end animate-fade-up">
            <div className="relative w-full max-w-[460px] md:max-w-[520px] lg:max-w-[580px]">
              {/* Outer halo */}
              <div className="absolute -inset-8 bg-gradient-to-tr from-accent/40 via-primary-foreground/10 to-accent/30 blur-3xl rounded-[3rem]" aria-hidden />
              {/* Rotating conic glow */}
              <div
                className="absolute -inset-2 rounded-[2rem] opacity-60 blur-2xl"
                style={{
                  background:
                    'conic-gradient(from 0deg, hsl(var(--accent)/0.4), transparent 30%, hsl(var(--accent)/0.4) 60%, transparent 90%)',
                }}
                aria-hidden
              />

              {/* Image card */}
              <div className="relative rounded-3xl bg-gradient-to-br from-primary-foreground/15 to-primary-foreground/5 backdrop-blur-sm border border-primary-foreground/20 p-3 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.6)]">
                <img
                  src={heroImage}
                  alt="Ultra Hot — পুরুষদের জন্য প্রিমিয়াম সাপ্লিমেন্ট"
                  className="relative w-full h-auto object-contain rounded-2xl animate-float"
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  width={800}
                  height={1000}
                />

                {/* Floating discount badge — top-right of image card */}
                <div className="absolute -top-4 -right-3 md:-top-5 md:-right-5 animate-badge-pop" style={{ animationDelay: '0.4s' }}>
                  <div className="relative">
                    <div className="absolute inset-0 bg-destructive blur-xl opacity-60 rounded-full" aria-hidden />
                    <div className="relative h-20 w-20 md:h-24 md:w-24 rounded-full bg-gradient-to-br from-destructive to-[hsl(0_85%_45%)] text-destructive-foreground flex flex-col items-center justify-center shadow-2xl border-4 border-primary-foreground/90 rotate-[-8deg]">
                      <span className="text-[10px] font-bold leading-none">SAVE</span>
                      <span className="text-2xl md:text-3xl font-extrabold leading-none">{discountPercent}%</span>
                      <span className="text-[10px] font-bold leading-none">OFF</span>
                    </div>
                  </div>
                </div>

                {/* Floating benefit badges */}
                <div
                  className="hidden md:flex absolute -left-6 top-[20%] items-center gap-2 px-3 py-2 rounded-full bg-background text-foreground shadow-xl border border-border animate-badge-pop"
                  style={{ animationDelay: '0.6s' }}
                >
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  <span className="text-xs font-bold whitespace-nowrap">Trusted Formula</span>
                </div>
                <div
                  className="hidden md:flex absolute -left-4 bottom-[28%] items-center gap-2 px-3 py-2 rounded-full bg-background text-foreground shadow-xl border border-border animate-badge-pop"
                  style={{ animationDelay: '0.85s' }}
                >
                  <Award className="h-4 w-4 text-accent" />
                  <span className="text-xs font-bold whitespace-nowrap">Premium Quality</span>
                </div>
                <div
                  className="hidden md:flex absolute -right-4 bottom-[15%] items-center gap-2 px-3 py-2 rounded-full bg-background text-foreground shadow-xl border border-border animate-badge-pop"
                  style={{ animationDelay: '1s' }}
                >
                  <Truck className="h-4 w-4 text-primary" />
                  <span className="text-xs font-bold whitespace-nowrap">Fast Support</span>
                </div>
              </div>
            </div>
          </div>

          {/* ========== TEXT SIDE ========== */}
          <div className="space-y-5 md:space-y-6 text-center md:text-left order-2 md:order-1 animate-fade-up">
            {/* Offer badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-destructive/90 to-[hsl(0_85%_50%)] backdrop-blur-sm border border-primary-foreground/30 text-xs md:text-sm font-bold text-destructive-foreground shadow-lg">
              <Flame className="h-4 w-4 animate-pulse" />
              <span>লিমিটেড টাইম অফার — দ্রুত শেষ হয়ে যাবে</span>
            </div>

            {/* Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold leading-[1.15] tracking-tight text-balance text-primary-foreground max-w-2xl mx-auto md:mx-0">
              {headline.split(' ').slice(0, -2).join(' ')}{' '}
              <span className="relative inline-block">
                <span className="relative z-10 bg-gradient-to-r from-accent via-[hsl(45_95%_70%)] to-accent bg-clip-text text-transparent">
                  {headline.split(' ').slice(-2).join(' ')}
                </span>
                <span className="absolute -bottom-1 left-0 right-0 h-2 bg-accent/30 blur-sm rounded-full" aria-hidden />
              </span>
            </h1>

            {/* Subheadline */}
            <p className="text-base md:text-lg text-primary-foreground/90 leading-relaxed max-w-xl mx-auto md:mx-0">
              {subHeadline}
            </p>

            {/* ========== SLIM GLASSY PRICE CARD ========== */}
            <div className="relative w-full max-w-[460px] mx-auto md:mx-0 pt-4">
              {/* Soft halo — tighter, subtler */}
              <div className="absolute inset-2 bg-gradient-to-r from-destructive via-accent to-destructive rounded-2xl blur-md opacity-60 animate-pulse" aria-hidden />

              {/* Glassy translucent card */}
              <div className="relative rounded-2xl bg-gradient-to-br from-white/25 via-white/10 to-white/5 backdrop-blur-xl border border-white/30 ring-1 ring-accent/50 shadow-[0_15px_40px_-15px_rgba(0,0,0,0.55)] px-5 py-4">
                {/* Discount badge — centered horizontally above the card top edge (all devices) */}
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
                  <Popover>
                    <Tooltip>
                      <PopoverTrigger asChild>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            aria-label={`${discountPercent}% ছাড়ের বিস্তারিত দেখুন`}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-gradient-to-br from-destructive to-[hsl(15_90%_50%)] text-destructive-foreground text-xs sm:text-sm font-black shadow-xl rotate-[-3deg] border-[3px] border-white tracking-wide whitespace-nowrap cursor-pointer hover:scale-105 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                          >
                            {discountPercent}% OFF
                            <Info className="h-3 w-3 opacity-80" />
                          </button>
                        </TooltipTrigger>
                      </PopoverTrigger>
                      <TooltipContent side="top" className="max-w-[260px] hidden sm:block">
                        <div className="space-y-1.5">
                          <p className="font-bold text-sm">🎉 বিশেষ অফার!</p>
                          <p className="text-xs leading-relaxed">
                            রেগুলার প্রাইস ৳{regularPrice.toLocaleString('en-US')} থেকে <strong>{discountPercent}% ছাড়</strong> — আপনি সাশ্রয় করছেন ৳{savings.toLocaleString('en-US')}।
                          </p>
                          <p className="text-[10px] text-muted-foreground pt-1 border-t border-border/50">
                            * সীমিত সময়ের জন্য, স্টক থাকা সাপেক্ষে। ক্যাশ অন ডেলিভারিতে প্রযোজ্য।
                          </p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                    <PopoverContent side="bottom" className="w-[280px] sm:hidden">
                      <div className="space-y-2">
                        <p className="font-bold text-sm text-destructive">🎉 বিশেষ অফার!</p>
                        <p className="text-xs leading-relaxed">
                          রেগুলার প্রাইস ৳{regularPrice.toLocaleString('en-US')} থেকে <strong>{discountPercent}% ছাড়</strong> — আপনি সাশ্রয় করছেন ৳{savings.toLocaleString('en-US')}।
                        </p>
                        <p className="text-[10px] text-muted-foreground pt-2 border-t border-border/50">
                          * সীমিত সময়ের জন্য, স্টক থাকা সাপেক্ষে। ক্যাশ অন ডেলিভারিতে প্রযোজ্য।
                        </p>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Horizontal 2-column layout (stacks vertically + centered on mobile) */}
                <div className="flex flex-col sm:flex-row items-center sm:items-stretch text-center sm:text-left gap-3 sm:gap-4 pt-4 sm:pt-2">
                  {/* LEFT: regular price + savings chip */}
                  <div className="flex-1 min-w-0 w-full flex flex-col items-center sm:items-start justify-center gap-2">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-primary-foreground/75 font-bold">
                        রেগুলার প্রাইস
                      </p>
                      <p className="text-xl text-primary-foreground/80 line-through font-bold leading-tight">
                        ৳{regularPrice.toLocaleString('en-US')}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/30 border border-primary/60 text-primary-foreground max-w-full">
                      <Sparkles className="h-3.5 w-3.5 flex-shrink-0" />
                      <span className="text-xs font-extrabold truncate">
                        সেভ ৳{savings.toLocaleString('en-US')}
                      </span>
                    </span>
                  </div>

                  {/* Horizontal divider on mobile, vertical on sm+ */}
                  <div className="h-px w-full sm:h-auto sm:w-px bg-white/25" aria-hidden />

                  {/* RIGHT: offer label + huge yellow price */}
                  <div className="flex-shrink-0 min-w-0 w-full sm:w-auto flex flex-col items-center sm:items-end justify-center">
                    <p className="text-xs font-extrabold text-white flex items-center justify-center sm:justify-end gap-1 uppercase tracking-wider flex-wrap">
                      <Sparkles className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>আজকের অফার প্রাইস</span>
                    </p>
                    <p className="text-5xl md:text-6xl font-black leading-[0.9] tracking-tight text-[hsl(50_100%_60%)] drop-shadow-[0_3px_12px_rgba(250,204,21,0.6)] break-words">
                      ৳{product.price.toLocaleString('en-US')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ========== CTA ROW ========== */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch md:items-start max-w-md mx-auto md:mx-0">
              <Button
                size="lg"
                onClick={onOrder}
                className="group relative h-16 px-8 text-base md:text-lg font-extrabold tracking-wide rounded-full bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-[0_15px_40px_-10px_hsl(var(--destructive)/0.7)] hover:shadow-[0_20px_50px_-10px_hsl(var(--destructive)/0.9)] hover:scale-[1.03] hover:ring-2 hover:ring-accent/60 transition-all w-full sm:flex-1 animate-pulse-glow"
              >
                <ShoppingCart className="mr-2 h-5 w-5 group-hover:rotate-[-8deg] transition-transform" />
                {buttonLabel}
                <span className="ml-2 text-xs font-bold opacity-90 hidden md:inline">→</span>
              </Button>
              {showCallButton && (
                <a
                  href={callTel}
                  onClick={() =>
                    handleTrackedCallClick({
                      phoneNumber: callNorm.clean,
                      landingPageSlug: slugFromPath,
                      productSlug: (product as any).slug,
                      productId: product.id,
                      productName: (product as any).name,
                      buttonLocation: 'hero_phone_button',
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 h-16 px-6 rounded-full bg-primary-foreground/15 backdrop-blur-sm border-2 border-primary-foreground/30 text-primary-foreground font-bold hover:bg-primary-foreground/25 transition-all w-full sm:w-auto"
                  aria-label="কল করুন"
                >
                  <Phone className="h-5 w-5 text-accent" />
                  <span className="text-sm md:text-base">{callNorm.clean}</span>
                </a>
              )}
            </div>

            {/* Trust chips */}
            <div className="flex flex-wrap gap-2 justify-center md:justify-start pt-1">
              {[
                { icon: Banknote, label: 'ক্যাশ অন ডেলিভারি' },
                { icon: Truck, label: 'দ্রুত ডেলিভারি' },
                { icon: Lock, label: 'গোপন প্যাকেজিং' },
                { icon: ShieldCheck, label: 'অরিজিনাল প্রোডাক্ট' },
                { icon: BadgeCheck, label: 'কাস্টমার সাপোর্ট' },
              ].map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-foreground/15 backdrop-blur-sm border border-primary-foreground/25 text-xs font-medium text-primary-foreground shadow-sm hover:bg-primary-foreground/20 transition"
                >
                  <Icon className="h-3.5 w-3.5 text-accent" />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
