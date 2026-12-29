import solutionBanner from '@/assets/ultra-hot-solution-banner.webp';

interface SolutionSectionProps {
  section: any;
}

const SolutionSection = ({ section }: SolutionSectionProps) => {
  const title = section?.title || 'Ultra Hot কেন ব্যবহার করবেন?';
  const text: string =
    section?.content?.text ||
    'Ultra Hot একটি প্রিমিয়াম মেনস সাপোর্ট সাপ্লিমেন্ট, যা পুরুষদের দৈনন্দিন এনার্জি, স্ট্যামিনা ও আত্মবিশ্বাস সাপোর্ট করতে সহায়ক। বিশেষভাবে তাদের জন্য, যারা নিজের পারফরম্যান্স ও দাম্পত্য জীবনে আরও স্বাচ্ছন্দ্য চান।';
  // Use uploaded promo banner as default; admin can override via content.image_url
  const imageUrl: string = section?.content?.image_url || solutionBanner;

  return (
    <section className="py-12 md:py-20 bg-card">
      <div className="landing-container">
        <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center max-w-6xl mx-auto">
          {/* Image — first on mobile, left on desktop */}
          <div className="order-1 md:order-1">
            <div className="relative w-full max-w-md mx-auto">
              <div className="absolute -inset-4 bg-gradient-to-tr from-primary/20 via-accent/10 to-primary/15 blur-2xl rounded-[2.5rem]" aria-hidden />
              <img
                src={imageUrl}
                alt={title}
                className="relative w-full h-auto object-contain rounded-2xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)]"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
          {/* Text */}
          <div className="order-2 md:order-2 space-y-5">
            <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
              প্রিমিয়াম সাপ্লিমেন্ট
            </span>
            <h2 className="text-2xl md:text-4xl font-bold text-foreground leading-tight">{title}</h2>
            <p className="text-base md:text-lg text-muted-foreground leading-relaxed whitespace-pre-line">
              {text}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SolutionSection;
