import { solution } from "@/config/content";
import { SectionContainer } from "@/components/ui/SectionContainer";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function GrowthSystemSection() {
  return (
    <SectionContainer id="solution" labelledBy="solution-heading">
      <div className="grid md:grid-cols-4">
        <div className="px-page py-12 sm:py-14 md:col-span-3 lg:py-20">
          <SectionHeading
            id="solution-heading"
            eyebrow={solution.eyebrow}
            title={solution.headline}
            description={solution.supporting}
          />
        </div>
        <div className="flex items-end px-page py-6">
          <p className="text-sm font-medium tracking-[0.16em] uppercase">
            {solution.flow.join(" → ")}
          </p>
        </div>
      </div>
      <ol className="grid lg:grid-cols-3">
        {solution.items.map((item) => (
          <li
            key={item.number}
            className="flex flex-col px-page py-6 sm:min-h-80 sm:py-8"
          >
            <p className="text-sm font-medium tracking-[0.18em]">{item.number}</p>
            <h3 className="mt-8 text-3xl font-semibold tracking-tight">{item.title}</h3>
            <ul className="mt-6 grid gap-2">
              {item.points.map((point) => (
                <li key={point} className="text-base leading-relaxed">
                  {point}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </SectionContainer>
  );
}
