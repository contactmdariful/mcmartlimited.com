import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import type { LandingSection } from '@/hooks/useLandingPage';

interface FAQSectionProps {
  section: LandingSection;
}

const FAQSection = ({ section }: FAQSectionProps) => {
  const faqs = (section.content?.items as { question: string; answer: string }[]) || [];

  if (faqs.length === 0) return null;

  return (
    <section className="landing-section bg-background">
      <div className="landing-container">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-10 text-foreground">
          {section.title || 'সচরাচর জিজ্ঞাসা'}
        </h2>
        <Accordion type="single" collapsible className="max-w-2xl mx-auto">
          {faqs.map((faq, idx) => (
            <AccordionItem key={idx} value={`faq-${idx}`}>
              <AccordionTrigger className="text-left font-semibold text-foreground">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
};

export default FAQSection;
