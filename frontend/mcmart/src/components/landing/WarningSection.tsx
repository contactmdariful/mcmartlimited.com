import { AlertTriangle } from 'lucide-react';

interface WarningSectionProps {
  section: any;
}

const WarningSection = ({ section }: WarningSectionProps) => {
  const title = section?.title || 'গুরুত্বপূর্ণ সতর্কতা';
  const text: string = section?.content?.text || '';
  if (!text) return null;
  return (
    <section className="py-10 md:py-12 bg-background">
      <div className="landing-container">
        <div className="max-w-3xl mx-auto rounded-2xl bg-amber-50 border-2 border-amber-200 p-5 md:p-6">
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div className="space-y-2">
              <h3 className="text-lg md:text-xl font-bold text-amber-950">{title}</h3>
              <p className="text-amber-900 leading-relaxed whitespace-pre-line">{text}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WarningSection;
