import { BrandStory } from '../../components/public/BrandStory';
import { BulkEnquirySection } from '../../components/public/BulkEnquirySection';

export function AboutPage() {
  return (
    <div className="pt-28">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-6">
        <span className="text-xs uppercase tracking-[0.28em] text-amber-300 font-semibold">
          Our Story
        </span>
        <h1 className="font-editorial text-4xl sm:text-6xl font-semibold text-white">
          Every School. Every Uniform. <span className="italic text-amber-300">One Place.</span>
        </h1>
        <p className="text-base text-stone-300 leading-relaxed max-w-3xl">
          Based in Patna, Bihar, UniformSetu is an institutional school uniform and sportswear brand built around textile precision, consistent size grading, and dependable year-round supply for schools and educational institutions.
        </p>
      </div>
      <BrandStory />
      <BulkEnquirySection />
    </div>
  );
}
