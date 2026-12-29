import { Info } from 'lucide-react';
import educationalImage from '@/assets/ultra-hot-educational.webp';

interface EducationalSectionProps {
  section?: any;
}

const EducationalSection = ({ section }: EducationalSectionProps) => {
  const title = section?.title || 'শরীরে কীভাবে কাজ করে';
  const text: string =
    section?.content?.text ||
    'শরীরের স্বাভাবিক রক্ত সঞ্চালন ও আত্মবিশ্বাস সাপোর্টের ধারণামূলক উপস্থাপনা।';
  const imageUrl: string = section?.content?.image_url || educationalImage;

  return (
    <section className="py-12 md:py-20 bg-background">
      <div className="landing-container">
        <div className="max-w-3xl mx-auto text-center mb-8 md:mb-10 space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
            <Info className="w-3.5 h-3.5" />
            শিক্ষামূলক উপস্থাপনা
          </span>
          <h2 className="text-2xl md:text-4xl font-bold text-foreground leading-tight">{title}</h2>
          <p className="text-base md:text-lg text-muted-foreground leading-relaxed">{text}</p>
        </div>

        <div className="max-w-3xl mx-auto">
          <div className="relative rounded-2xl overflow-hidden bg-card border border-border shadow-xl p-3 md:p-5">
            <img
              src={imageUrl}
              alt={title}
              className="w-full h-auto object-contain rounded-xl"
              loading="lazy"
              decoding="async"
            />
          </div>
          <p className="text-xs text-muted-foreground/80 text-center mt-4 italic max-w-2xl mx-auto">
            * উপরের চিত্রটি কেবল ধারণামূলক ও শিক্ষামূলক উদ্দেশ্যে। ফলাফল ব্যক্তিভেদে ভিন্ন হতে পারে। এটি কোনো রোগ নিরাময়ের দাবি নয়।
          </p>
        </div>
      </div>
    </section>
  );
};

export default EducationalSection;
