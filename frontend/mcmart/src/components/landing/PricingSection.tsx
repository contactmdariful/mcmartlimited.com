import { Button } from '@/components/ui/button';
import { ShoppingCart, Check } from 'lucide-react';
import type { LandingProduct, LandingSection } from '@/hooks/useLandingPage';

interface PricingSectionProps {
  product: LandingProduct;
  section: LandingSection;
  onOrder: () => void;
  ctaText?: string;
}

const PricingSection = ({ product, section, onOrder, ctaText = 'অর্ডার করুন' }: PricingSectionProps) => {
  const highlights = (section.content?.highlights as string[]) || [];
  const hasDiscount = product.compare_price && product.compare_price > product.price;

  return (
    <section className="landing-section bg-primary/5">
      <div className="landing-container">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-8 text-foreground">
          {section.title || 'এখনই অর্ডার করুন'}
        </h2>

        <div className="max-w-md mx-auto bg-card rounded-2xl border border-border shadow-xl p-8 text-center">
          <div className="mb-6">
            {hasDiscount && (
              <p className="text-muted-foreground line-through text-lg mb-1">৳{product.compare_price}</p>
            )}
            <p className="text-5xl font-bold text-primary">৳{product.price}</p>
            {hasDiscount && (
              <p className="text-sm text-destructive font-semibold mt-2">
                সাশ্রয় করুন ৳{product.compare_price! - product.price}
              </p>
            )}
          </div>

          {highlights.length > 0 && (
            <ul className="text-left space-y-3 mb-8">
              {highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <span className="text-sm text-foreground">{item}</span>
                </li>
              ))}
            </ul>
          )}

          <Button
            size="lg"
            onClick={onOrder}
            className="w-full h-14 text-lg font-bold rounded-full shadow-lg"
          >
            <ShoppingCart className="mr-2 h-5 w-5" />
            {ctaText}
          </Button>

          {product.free_shipping && (
            <p className="text-sm text-primary font-medium mt-3">🚚 ফ্রি ডেলিভারি</p>
          )}
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
