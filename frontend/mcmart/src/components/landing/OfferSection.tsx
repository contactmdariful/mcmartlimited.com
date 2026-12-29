import { Flame } from 'lucide-react';

interface OfferSectionProps {
  section: any;
  product: { price: number; compare_price?: number | null };
  onOrder: () => void;
}

const OfferSection = ({ section, product, onOrder }: OfferSectionProps) => {
  const title = section?.title || 'আজকের স্পেশাল অফার';
  const productName = section?.content?.product_name || 'Ultra Hot (20 Capsule)';
  const note = section?.content?.note || 'স্টক সীমিত। অফার চলবে স্টক থাকা পর্যন্ত।';
  const ctaText = section?.content?.cta_text || 'এখনই অর্ডার করুন';
  return (
    <section className="py-12 md:py-16 bg-background">
      <div className="landing-container">
        <div className="max-w-2xl mx-auto rounded-3xl bg-gradient-to-br from-amber-50 via-yellow-50 to-amber-100 border-2 border-amber-300 shadow-lg p-6 md:p-10 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500 text-amber-50 text-sm font-bold">
            <Flame className="w-4 h-4" /> {title}
          </div>
          <h3 className="text-xl md:text-2xl font-bold text-amber-950">{productName}</h3>
          <div className="flex items-baseline justify-center gap-3">
            {product.compare_price && (
              <span className="text-xl md:text-2xl text-muted-foreground line-through">৳{product.compare_price}</span>
            )}
            <span className="text-4xl md:text-5xl font-extrabold text-destructive">৳{product.price}</span>
          </div>
          <p className="text-amber-900 font-semibold">{note}</p>
          <button
            onClick={onOrder}
            className="inline-flex items-center justify-center h-14 px-10 rounded-full bg-destructive text-destructive-foreground font-bold text-lg shadow-md hover:opacity-95 transition"
          >
            {ctaText}
          </button>
        </div>
      </div>
    </section>
  );
};

export default OfferSection;
