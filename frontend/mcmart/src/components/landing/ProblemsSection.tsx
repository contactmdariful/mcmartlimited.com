import { AlertCircle } from 'lucide-react';

interface ProblemsSectionProps {
  section: any;
}

const ProblemsSection = ({ section }: ProblemsSectionProps) => {
  const title = section?.title || 'আপনি কি এই সমস্যাগুলোর মুখোমুখি হচ্ছেন?';
  const items: string[] = section?.content?.items || [];
  if (!items.length) return null;
  return (
    <section className="py-12 md:py-16 bg-background">
      <div className="landing-container">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-8 md:mb-10">{title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 max-w-4xl mx-auto">
          {items.map((item, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-4 md:p-5 rounded-xl bg-card border border-border shadow-sm hover:shadow-md transition-shadow"
            >
              <span className="flex-shrink-0 w-9 h-9 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
                <AlertCircle className="w-5 h-5" />
              </span>
              <p className="text-foreground font-medium leading-relaxed">{item}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProblemsSection;
