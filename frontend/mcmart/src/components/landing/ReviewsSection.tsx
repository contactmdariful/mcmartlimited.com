import { Star } from 'lucide-react';
import { useProductReviews } from '@/hooks/useProductReviews';
import type { LandingSection } from '@/hooks/useLandingPage';

interface ReviewsSectionProps {
  section: LandingSection;
  productId: string;
}

const ReviewsSection = ({ section, productId }: ReviewsSectionProps) => {
  const { data: reviews } = useProductReviews(productId);

  if (!reviews || reviews.length === 0) return null;

  return (
    <section className="landing-section bg-background">
      <div className="landing-container">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-10 text-foreground">
          {section.title || 'কাস্টমার রিভিউ'}
        </h2>
        <div className="grid md:grid-cols-2 gap-4 max-w-3xl mx-auto">
          {reviews.slice(0, 6).map((review) => (
            <div key={review.id} className="bg-card p-5 rounded-xl border border-border/50">
              <div className="flex items-center gap-1 mb-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < review.rating ? 'text-accent fill-accent' : 'text-muted'}`}
                  />
                ))}
              </div>
              {review.review_text && (
                <p className="text-sm text-muted-foreground mb-2">{review.review_text}</p>
              )}
              <p className="text-xs font-medium text-foreground">{review.customer_name}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ReviewsSection;
