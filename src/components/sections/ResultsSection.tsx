import { CampaignEvidence } from "@/components/sections/CampaignEvidence";
import { results } from "@/config/content";

const headlineLines = results.headline.split(/(?<=\.)\s+/);

export function ResultsSection() {
  const { featured } = results;

  return (
    <section id="results" aria-labelledby="results-heading" className="desktop-shell scroll-mt-24 px-page pt-8 pb-8 font-hero sm:pt-12 sm:pb-20 lg:pt-14 lg:pb-16">
      <div className="@container max-w-[40rem] lg:max-w-none">
        <div className="lg:max-w-[36rem]">
        <p className="text-[0.7rem] font-semibold tracking-[0.18em] uppercase">
          <span className="text-muted">03</span>
          <span className="text-clay"> / {results.eyebrow}</span>
        </p>
        <h2 id="results-heading" className="mt-4 font-black tracking-[-0.035em] text-ink leading-[1.02]">
          {headlineLines.map((line, index) => (
            <span
              key={line}
              className={`block text-[clamp(2.25rem,10.2cqi,2.5rem)] leading-[1.05] md:text-[clamp(2.4rem,13cqi,4.5rem)] md:leading-[1.02] lg:text-[clamp(2.5rem,3.15vw,3.35rem)] lg:leading-[1.05] ${index === headlineLines.length - 1 ? "text-clay" : ""}`}
            >
              {line}
            </span>
          ))}
        </h2>
        <p className="mt-5 max-w-[22rem] text-[1.0625rem] leading-[1.45] font-normal text-ink md:mt-4 sm:max-w-md lg:mt-6 lg:max-w-xl lg:text-[1.1875rem] lg:leading-[1.6]">{results.supporting}</p>
        </div>

        <div className="lg:mt-10 lg:grid lg:grid-cols-5 lg:items-stretch lg:gap-5">
        <article className="mt-7 rounded-[1.6rem] bg-inset p-3 sm:p-5 lg:col-span-3 lg:mt-0 lg:p-6">
          <p className="text-[0.65rem] font-semibold tracking-[0.16em] uppercase sm:text-[0.7rem] sm:tracking-[0.18em]">
            <span className="text-muted">{featured.kicker}</span>
            <span className="text-clay"> / {featured.channel}</span>
          </p>
          <h3 className="mt-2 text-[1.65rem] font-black tracking-[-0.035em] text-ink sm:mt-2.5 sm:text-[1.85rem] lg:text-[2rem]">{featured.name}</h3>
          <dl className="mt-3 grid grid-cols-3 sm:mt-4 lg:mt-5">
            {featured.stats.map((stat, index) => (
              <div key={stat.label} className={index > 0 ? "min-w-0 border-l border-ink/10 px-2 sm:px-4 lg:px-5" : "min-w-0 pr-2"}>
                <dt className="text-[1.4rem] font-black tracking-[-0.04em] text-ink tabular-nums sm:text-[2rem] lg:text-[clamp(1.75rem,2.1vw,2.35rem)]">{stat.value}</dt>
                <dd className="mt-1 text-[0.72rem] leading-tight text-muted lg:mt-1.5 lg:text-[0.8125rem]">{stat.label}</dd>
              </div>
            ))}
          </dl>

          <CampaignEvidence image={featured.image} />
          <p className="mt-3 text-[0.8rem] leading-snug text-muted sm:mx-auto sm:mt-4 sm:max-w-[22rem] sm:text-center sm:text-[0.875rem] sm:leading-relaxed lg:mx-0 lg:mt-5 lg:max-w-none lg:text-left lg:text-[0.9375rem]">{featured.note}</p>
        </article>

        <div className="mt-3 grid gap-3 sm:mt-4 lg:col-span-2 lg:mt-0 lg:flex lg:h-full lg:flex-col lg:gap-5">
          {results.studies.map((study) => (
            <article key={study.name} className="flex items-center rounded-[1.15rem] border border-line bg-white py-3.5 pr-2 pl-4 sm:py-4 sm:pr-3 sm:pl-5 lg:flex-1 lg:flex-col lg:items-stretch lg:justify-between lg:px-5 lg:py-5">
              <div className="min-w-0 flex-1">
                <p className="text-[0.62rem] font-semibold tracking-[0.16em] text-muted uppercase">{study.channel}</p>
                <h3 className="mt-1 text-[1.05rem] font-black leading-[1.15] tracking-[-0.03em] text-ink sm:text-[1.35rem] sm:leading-tight lg:text-[1.5rem]">{study.name}</h3>
              </div>
              <dl className="flex shrink-0 lg:mt-6 lg:w-full lg:border-t lg:border-line lg:pt-4">
                {study.stats.map((stat, index) => (
                  <div key={stat.label} className={`w-[5.35rem] border-l border-line px-2 text-right sm:w-auto sm:px-5 lg:w-auto lg:flex-1 lg:px-0 lg:text-left ${index === 0 ? "lg:border-l-0" : "lg:pl-5"}`}>
                    <dt className="text-[1.15rem] font-black tracking-[-0.03em] text-ink tabular-nums sm:text-[1.45rem] lg:text-[clamp(1.45rem,1.6vw,1.75rem)]">{stat.value}</dt>
                    <dd className="text-[0.62rem] leading-tight text-muted sm:text-[0.68rem] lg:mt-1.5 lg:text-[0.75rem]">{stat.label}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
        </div>
        <p className="mt-3 text-[0.72rem] leading-snug text-muted sm:mt-4 lg:mt-6 lg:max-w-3xl lg:text-[0.8125rem]">{results.confidentiality}</p>
      </div>
    </section>
  );
}
