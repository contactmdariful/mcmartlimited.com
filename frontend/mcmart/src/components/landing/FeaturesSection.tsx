import type { LandingSection } from '@/hooks/useLandingPage';

interface FeaturesSectionProps {
  section: LandingSection;
}

const FeaturesSection = ({ section }: FeaturesSectionProps) => {
  const features = (section.content?.items as any[]) || [];

  if (features.length === 0) return null;

  return (
    <section className="landing-section bg-primary/5">
      <div className="landing-container">
        {section.title && (
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-10 text-foreground">
            {section.title}
          </h2>
        )}
        <div className="space-y-12">
          {features.map((feature, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${idx % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'} gap-8 items-center`}
            >
              {feature.image_url && (
                <div className="md:w-1/2">
                  <img
                    src={feature.image_url}
                    alt={feature.title || ''}
                    className="rounded-xl shadow-lg w-full object-cover max-h-80"
                    loading="lazy"
                    decoding="async"
                    width={640}
                    height={400}
                  />
                </div>
              )}
              <div className={`${feature.image_url ? 'md:w-1/2' : 'w-full'} space-y-3`}>
                <h3 className="text-xl font-bold text-foreground">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
