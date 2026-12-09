import type { Metadata } from "next";
import { FAQSection } from "@/components/sections/FAQSection";
import { GrowthPlanSection } from "@/components/sections/GrowthPlanSection";
import { HeroSection } from "@/components/sections/HeroSection";
import { ResultsSection } from "@/components/sections/ResultsSection";
import { SelectedWorkSection } from "@/components/sections/SelectedWorkSection";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function CentredHeroPreviewPage() {
  return (
    <main id="main">
      <HeroSection />
      <SelectedWorkSection intro="centre" />
      <ResultsSection />
      <GrowthPlanSection />
      <FAQSection />
    </main>
  );
}
