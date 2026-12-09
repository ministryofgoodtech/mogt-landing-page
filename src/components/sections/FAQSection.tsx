import { faq } from "@/config/content";
import { AccordionItem } from "@/components/ui/AccordionItem";
import { SectionContainer } from "@/components/ui/SectionContainer";

export function FAQSection() {
  return (
    <SectionContainer id="faq" labelledBy="faq-heading" className="desktop-shell pt-12 pb-2 font-hero sm:pt-14 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-x-16 lg:pt-16 lg:pb-16 xl:gap-x-20">
      <div className="@container desktop-unpad max-w-[40rem] px-page lg:max-w-none">
        <p className="text-[0.7rem] font-semibold tracking-[0.18em] uppercase">
          <span className="text-muted">05</span>
          <span className="text-clay"> / {faq.eyebrow}</span>
        </p>
        <h2 id="faq-heading" className="mt-4 font-black tracking-[-0.035em] text-ink leading-[1.08]">
          {faq.lines.map((line, index) => (
            <span key={line} className={`block text-[clamp(2rem,10cqi,2.25rem)] leading-[1.08] lg:text-[2.4rem] lg:leading-[1.08] lg:whitespace-nowrap ${index === faq.lines.length - 1 ? "text-clay" : ""}`}>
              {line}
            </span>
          ))}
        </h2>
      </div>
      <div className="mt-7 border-t border-line sm:mt-8 lg:mt-0">
        {faq.items.map((item) => (
          <AccordionItem key={item.id} id={item.id} question={item.question} answer={item.answer} />
        ))}
      </div>
    </SectionContainer>
  );
}
