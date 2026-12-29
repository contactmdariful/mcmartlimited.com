import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ShoppingCart } from 'lucide-react';

interface LandingCTAProps {
  price: number;
  comparePrice?: number | null;
  onOrder: () => void;
  ctaText?: string;
  /** ID of the checkout section to watch. Defaults to "checkout". */
  checkoutSectionId?: string;
}

const LandingCTA = ({
  price,
  comparePrice,
  onOrder,
  ctaText = 'এখনই অর্ডার করুন',
  checkoutSectionId = 'checkout',
}: LandingCTAProps) => {
  // hidden = true when checkout section is in/above viewport; sticky CTA fades out
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let observer: IntersectionObserver | null = null;
    let rafId: number | null = null;
    let cancelled = false;

    // Robust hide logic that works even when checkout section is taller than viewport:
    // hide when section top has scrolled into / past the viewport's bottom 75% line,
    // show again when user scrolls back above it.
    const evaluate = () => {
      const target = document.getElementById(checkoutSectionId);
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      // Trigger line = 75% down the viewport. Any time checkout's top is at or
      // above this line (and its bottom hasn't fully passed above viewport), hide CTA.
      const triggerLine = vh * 0.75;
      const inOrPastView = rect.top <= triggerLine && rect.bottom > 0;
      setHidden(inOrPastView);
    };

    const setup = () => {
      const target = document.getElementById(checkoutSectionId);
      if (!target) {
        // checkout might be lazy-mounted; retry shortly
        rafId = window.setTimeout(() => !cancelled && setup(), 250) as unknown as number;
        return;
      }
      evaluate();
      if (typeof IntersectionObserver !== 'undefined') {
        observer = new IntersectionObserver(() => evaluate(), {
          threshold: [0, 0.01, 0.25, 0.5, 1],
          rootMargin: '0px 0px -25% 0px',
        });
        observer.observe(target);
      }
      window.addEventListener('scroll', evaluate, { passive: true });
      window.addEventListener('resize', evaluate);
    };

    setup();

    return () => {
      cancelled = true;
      if (rafId) clearTimeout(rafId);
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', evaluate);
      window.removeEventListener('resize', evaluate);
    };
  }, [checkoutSectionId]);

  return (
    <div
      aria-hidden={hidden}
      className={[
        'fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md',
        'border-t border-border shadow-[0_-4px_20px_-4px_hsl(var(--foreground)/0.15)] p-3 lg:hidden',
        'transition-all duration-300 ease-out will-change-transform',
        hidden
          ? 'opacity-0 translate-y-full pointer-events-none'
          : 'opacity-100 translate-y-0 pointer-events-auto',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
        <div className="leading-tight">
          <span className="text-xl font-bold text-destructive">৳{price}</span>
          {comparePrice && comparePrice > price && (
            <span className="text-sm text-muted-foreground line-through ml-2">৳{comparePrice}</span>
          )}
          <p className="text-[10px] text-muted-foreground">ক্যাশ অন ডেলিভারি</p>
        </div>
        <Button
          size="lg"
          onClick={onOrder}
          className="h-12 px-6 text-base font-bold rounded-full flex-1 max-w-[220px] bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-md"
        >
          <ShoppingCart className="mr-2 h-4 w-4" />
          {ctaText}
        </Button>
      </div>
    </div>
  );
};

export default LandingCTA;
