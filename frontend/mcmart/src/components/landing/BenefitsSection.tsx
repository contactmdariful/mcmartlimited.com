import { Shield, Truck, Star, Heart, Leaf, CheckCircle, Zap, Award } from 'lucide-react';
import type { LandingSection } from '@/hooks/useLandingPage';

const iconMap: Record<string, any> = {
  shield: Shield,
  truck: Truck,
  star: Star,
  heart: Heart,
  leaf: Leaf,
  check: CheckCircle,
  zap: Zap,
  award: Award,
};

interface BenefitsSectionProps {
  section: LandingSection;
}

const defaultBenefits = [
  { icon: 'leaf', title: '100% প্রাকৃতিক', description: 'কোনো ক্ষতিকর কেমিক্যাল নেই' },
  { icon: 'truck', title: 'দ্রুত ডেলিভারি', description: 'সারা বাংলাদেশে ডেলিভারি' },
  { icon: 'star', title: 'প্রিমিয়াম কোয়ালিটি', description: 'সেরা মানের পণ্য নিশ্চিত' },
];

const BenefitsSection = ({ section }: BenefitsSectionProps) => {
  const rawItems = (section.content?.items as any[]) || defaultBenefits;
  // Items may be strings (Ultra Hot bullet list) or objects {icon,title,description}
  const benefits = rawItems.map((b, i) => {
    if (typeof b === 'string') {
      return { icon: ['check', 'star', 'zap', 'award', 'heart', 'shield'][i % 6], title: b, description: '' };
    }
    return b;
  });
  const note = section.content?.note as string | undefined;

  return (
    <section className="landing-section py-12 md:py-16 bg-background">
      <div className="landing-container">
        {section.title && (
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-8 md:mb-10 text-foreground">
            {section.title}
          </h2>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5 max-w-5xl mx-auto">
          {benefits.map((benefit, idx) => {
            const Icon = iconMap[benefit.icon] || CheckCircle;
            return (
              <div
                key={idx}
                className="flex items-start gap-4 p-5 rounded-2xl bg-card border border-border shadow-sm hover:shadow-md hover:border-primary/30 transition-all"
              >
                <div className="shrink-0 w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-foreground leading-snug">{benefit.title}</h3>
                  {benefit.description && (
                    <p className="text-sm text-muted-foreground mt-1">{benefit.description}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {note && (
          <p className="text-center text-sm text-muted-foreground italic mt-6">* {note}</p>
        )}
      </div>
    </section>
  );
};

export default BenefitsSection;
