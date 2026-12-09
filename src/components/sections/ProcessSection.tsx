import { process } from "@/config/content";
import { SectionContainer } from "@/components/ui/SectionContainer";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function ProcessSection() {
  return (
    <SectionContainer id="process" labelledBy="process-heading">
      <div className="px-page py-12 sm:py-14 lg:py-20">
        <SectionHeading id="process-heading" eyebrow={process.eyebrow} title={process.headline} />
      </div>
      <ol className="grid md:grid-cols-2 xl:grid-cols-4">
        {process.steps.map((step) => (
          <li
            key={step.number}
            className="px-page py-6 sm:min-h-64 sm:py-8"
          >
            <p className="display text-5xl">{step.number}</p>
            <h3 className="mt-8 text-2xl font-semibold tracking-tight">{step.title}</h3>
            <p className="mt-3 text-base leading-relaxed text-muted">{step.body}</p>
          </li>
        ))}
      </ol>
    </SectionContainer>
  );
}
