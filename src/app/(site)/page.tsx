import { FAQSection } from "@/components/sections/FAQSection";
import { GrowthPlanSection } from "@/components/sections/GrowthPlanSection";
import { HeroSection } from "@/components/sections/HeroSection";
import { ResultsSection } from "@/components/sections/ResultsSection";
import { SelectedWorkSection } from "@/components/sections/SelectedWorkSection";

export default function HomePage() {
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
