import { ShieldCheck } from 'lucide-react';

interface TrustSectionProps {
  section: any;
}

const TrustSection = ({ section }: TrustSectionProps) => {
  const title = section?.title || 'কেন আমাদের থেকে কিনবেন?';
  const items: string[] = section?.content?.items || [];
  if (!items.length) return null;
  return (
    <section className="py-12 md:py-16 bg-primary text-primary-foreground">
      <div className="landing-container">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-8 md:mb-10">{title}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 max-w-5xl mx-auto">
          {items.map((item, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-4 md:p-5 rounded-xl bg-background text-foreground shadow-md"
            >
              <span className="flex-shrink-0 w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <p className="font-medium leading-relaxed">{item}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TrustSection;
