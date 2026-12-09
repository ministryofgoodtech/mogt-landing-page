import { work } from "@/config/content";
import { projects } from "@/config/site";
import { ProjectCard } from "@/components/ui/ProjectCard";

type SelectedWorkSectionProps = {
  /** Desktop-only. The asymmetric grid stays put. */
  intro?: "centre";
};

export function SelectedWorkSection({ intro }: SelectedWorkSectionProps = {}) {
  const [lead, ...rest] = projects;
  const centreIntro = intro === "centre";

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className={`desktop-shell scroll-mt-24 px-page pt-6 pb-8 sm:pt-2 sm:pb-16 ${centreIntro ? "lg:pt-6 lg:pb-10" : "lg:pt-10 lg:pb-24"}`}
    >
      <div className={centreIntro ? "lg:text-center" : undefined}>
        <p className="hidden text-[0.7rem] font-semibold tracking-[0.18em] text-clay uppercase lg:block">{work.eyebrow}</p>
        <h2
          id="work-heading"
          className={
            centreIntro
              ? "sr-only font-hero font-semibold tracking-[-0.03em] text-ink lg:not-sr-only lg:mt-4 lg:block lg:text-[clamp(1.75rem,2.15vw,2.125rem)] lg:leading-[1.2]"
              : "sr-only font-hero font-black tracking-[-0.035em] text-ink lg:not-sr-only lg:mt-4 lg:block lg:text-[clamp(2.75rem,3.4vw,3.75rem)] lg:leading-[1.02]"
          }
        >
          {work.headline}
        </h2>
        {centreIntro ? null : (
          <p className="hidden max-w-xl text-[1.125rem] leading-[1.6] text-ink lg:mt-5 lg:block">{work.supporting}</p>
        )}
      </div>
      <div className={`grid grid-cols-1 items-start gap-x-4 gap-y-6 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-10 ${centreIntro ? "lg:mt-10" : "lg:mt-12"}`}>
        {lead ? <ProjectCard project={lead} featured className="lg:col-span-7" /> : null}
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 lg:col-span-5 lg:grid-cols-1 lg:gap-6">
          {rest.slice(0, 2).map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 lg:col-span-12 lg:grid-cols-3 lg:gap-6">
          {rest.slice(2).map((project, index, row) => (
            <ProjectCard key={project.id} project={project} className={index === row.length - 1 ? "col-span-2 lg:col-span-1" : ""} />
          ))}
        </div>
      </div>
    </section>
  );
}
