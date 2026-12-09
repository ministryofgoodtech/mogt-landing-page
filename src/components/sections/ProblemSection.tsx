import { problem } from "@/config/content";
import { SectionContainer } from "@/components/ui/SectionContainer";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function ProblemSection() {
  return (
    <SectionContainer id="problem" labelledBy="problem-heading">
      <div className="px-page py-12 sm:py-14 lg:py-20">
        <SectionHeading
          id="problem-heading"
          eyebrow={problem.eyebrow}
          title={problem.headline}
          description={problem.supporting}
        />
      </div>
      <ol className="grid md:grid-cols-3">
        {problem.items.map((item) => (
          <li
            key={item.number}
            className="flex flex-col justify-between gap-8 px-page py-6 sm:min-h-72 sm:py-8"
          >
            <p className="text-sm font-medium tracking-[0.18em]">{item.number}</p>
            <div>
              <h3 className="text-3xl font-semibold tracking-tight sm:text-4xl">{item.title}</h3>
              <p className="mt-4 max-w-md text-base leading-relaxed text-muted">{item.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </SectionContainer>
  );
}
