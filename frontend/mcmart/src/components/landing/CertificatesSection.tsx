import { Award, BadgeCheck } from 'lucide-react';
import certInternational from '@/assets/ultra-hot-cert-international.webp';
import certBangladesh from '@/assets/ultra-hot-cert-bangladesh.webp';

const CertificatesSection = () => {
  return (
    <>
      {/* International Quality Trust */}
      <section className="py-12 md:py-20 bg-card">
        <div className="landing-container">
          <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center max-w-6xl mx-auto">
            {/* Text — left on desktop */}
            <div className="order-2 md:order-1 space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
                <Award className="w-3.5 h-3.5" />
                আন্তর্জাতিক মান
              </span>
              <h2 className="text-2xl md:text-4xl font-bold text-foreground leading-tight">
                আন্তর্জাতিক মান নিয়ন্ত্রিত উৎপাদন
              </h2>
              <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
                মানসম্মত পরিবেশে উৎপাদিত এবং আন্তর্জাতিক স্ট্যান্ডার্ড অনুসরণ করা হয়েছে। GMP কমপ্লায়েন্স ও হালাল সার্টিফাইড প্রোডাকশন ফ্যাসিলিটিতে তৈরি।
              </p>
              <ul className="space-y-2 text-sm md:text-base text-foreground">
                <li className="flex items-center gap-2"><BadgeCheck className="w-5 h-5 text-primary shrink-0" /> GMP কমপ্লায়েন্ট ম্যানুফ্যাকচারিং</li>
                <li className="flex items-center gap-2"><BadgeCheck className="w-5 h-5 text-primary shrink-0" /> হালাল সার্টিফিকেট অনুমোদিত</li>
                <li className="flex items-center gap-2"><BadgeCheck className="w-5 h-5 text-primary shrink-0" /> মালয়েশিয়ান হেলথ মিনিস্ট্রি অনুমোদিত ফ্যাসিলিটি</li>
              </ul>
            </div>
            {/* Image — first on mobile, right on desktop */}
            <div className="order-1 md:order-2">
              <div className="relative w-full max-w-md mx-auto">
                <div className="absolute -inset-3 bg-gradient-to-tr from-primary/15 to-accent/10 blur-2xl rounded-[2rem]" aria-hidden />
                <img
                  src={certInternational}
                  alt="GMP & Halal Certificates — International Quality Standards"
                  className="relative w-full h-auto object-contain rounded-2xl shadow-xl border border-border bg-background"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bangladesh Registered Company */}
      <section className="py-12 md:py-20 bg-primary/5">
        <div className="landing-container">
          <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center max-w-6xl mx-auto">
            {/* Text — left on desktop */}
            <div className="order-2 md:order-1 space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
                <BadgeCheck className="w-3.5 h-3.5" />
                নিবন্ধিত প্রতিষ্ঠান
              </span>
              <h2 className="text-2xl md:text-4xl font-bold text-foreground leading-tight">
                নিবন্ধিত প্রতিষ্ঠানের মাধ্যমে সরবরাহ
              </h2>
              <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
                বিশ্বস্ত প্রতিষ্ঠান দ্বারা পরিচালিত সেবা ও সাপোর্ট। বাংলাদেশ সরকারের জয়েন্ট স্টক কোম্পানিজ অ্যান্ড ফার্মস কর্তৃক নিবন্ধিত।
              </p>
              <div className="inline-flex flex-col gap-1 px-4 py-3 rounded-xl bg-card border border-border">
                <span className="text-xs text-muted-foreground">Registration No.</span>
                <span className="font-bold text-foreground">CH-15730/2024</span>
              </div>
            </div>
            {/* Image — first on mobile, right on desktop */}
            <div className="order-1 md:order-2">
              <div className="relative w-full max-w-sm mx-auto">
                <div className="absolute -inset-3 bg-gradient-to-tr from-primary/15 to-accent/10 blur-2xl rounded-[2rem]" aria-hidden />
                <img
                  src={certBangladesh}
                  alt="Certificate of Incorporation — Bangladesh"
                  className="relative w-full h-auto object-contain rounded-2xl shadow-xl border border-border bg-background"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default CertificatesSection;
