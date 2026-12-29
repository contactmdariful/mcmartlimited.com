import { BookOpen } from 'lucide-react';

interface UsageSectionProps {
  section: any;
}

const UsageSection = ({ section }: UsageSectionProps) => {
  const title = section?.title || 'কীভাবে ব্যবহার করবেন?';
  const text: string = section?.content?.text || '';
  if (!text) return null;
  return (
    <section className="py-12 md:py-16 bg-card">
      <div className="landing-container">
        <div className="max-w-3xl mx-auto rounded-2xl bg-background border border-border shadow-sm p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <span className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </span>
            <h2 className="text-xl md:text-2xl font-bold text-foreground">{title}</h2>
          </div>
          <p className="text-base md:text-lg text-muted-foreground leading-relaxed whitespace-pre-line">{text}</p>
        </div>
      </div>
    </section>
  );
};

export default UsageSection;
