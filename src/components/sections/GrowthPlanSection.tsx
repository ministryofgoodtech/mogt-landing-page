import { growthPlan } from "@/config/content";
import { site } from "@/config/site";
import { WhatsAppChatLink } from "@/components/ui/ContactIntentLink";

const nextSteps = [
  {
    number: "01",
    title: "Tell us about your business",
    body: "Answer a few quick questions about what you need.",
  },
  {
    number: "02",
    title: "We'll review your requirements",
    body: "We'll understand your goals and what makes sense for your business.",
  },
  {
    number: "03",
    title: "Get your plan and quote",
    body: "We'll share our recommendations and estimated costs, with no obligation to proceed.",
  },
] as const;

const desktopNote = "Takes about 60 seconds · We'll connect on WhatsApp · No commitment";

export function GrowthPlanSection() {
  return (
    <section id="get-plan" aria-labelledby="growth-plan-heading" className="desktop-shell scroll-mt-24 px-page pt-8 pb-4 font-hero sm:pt-12 sm:pb-24 lg:pt-16 lg:pb-16">
      <div id="growth-plan" className="@container max-w-[40rem] lg:grid lg:max-w-none lg:grid-cols-[minmax(0,1.05fr)_minmax(20rem,0.95fr)] lg:items-start lg:gap-x-16 xl:gap-x-24">
        <div>
        <p className="text-[0.7rem] font-semibold tracking-[0.18em] uppercase">
          <span className="text-muted">04</span>
          <span className="text-clay"> / {growthPlan.eyebrow}</span>
        </p>
        <h2 id="growth-plan-heading" className="mt-4 font-black tracking-[-0.035em] text-ink leading-[1.05]">
          {growthPlan.lines.map((line, index) => (
            <span
              key={line}
              className={`block text-[clamp(2.25rem,10.2cqi,2.5rem)] md:text-[clamp(2.4rem,12cqi,4.35rem)] md:leading-[1.02] lg:text-[clamp(2.6rem,3.2vw,3.5rem)] lg:leading-[1.05] ${index === growthPlan.lines.length - 1 ? "text-clay" : ""}`}
            >
              {line}
            </span>
          ))}
        </h2>
        <p className="mt-5 max-w-[26rem] text-[1.0625rem] leading-[1.5] font-normal text-ink lg:mt-6 lg:max-w-[34rem] lg:text-[1.1875rem] lg:leading-[1.6]">{growthPlan.supporting}</p>
        <a
          id="growth-plan-cta"
          href={site.cta.href}
          data-plan-cta="growth-plan"
          className="mt-7 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-[#0A5CEB] px-6 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#0957DE] lg:mt-8 lg:w-auto lg:px-8 lg:text-[0.8125rem]"
        >
          {site.cta.label}
          <svg viewBox="0 0 20 12" className="h-3 w-5" aria-hidden="true">
            <path d="M0 6h17M13 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
        <p className="mt-3 text-center text-[0.75rem] leading-snug text-balance text-muted lg:mt-4 lg:text-left lg:text-[0.8125rem]">
          <span className="lg:hidden">{growthPlan.note}</span>
          <span className="hidden lg:inline">{desktopNote}</span>
        </p>
        <p className="mt-2.5 hidden text-left text-[0.875rem] leading-snug text-muted lg:block">
          Prefer to talk first?{" "}
          <span className="whitespace-nowrap">
            <WhatsAppChatLink
              placement="growth_plan"
              arrow
              className="inline-flex items-center py-1 font-semibold text-clay"
            >
              Chat on WhatsApp
            </WhatsAppChatLink>
          </span>
        </p>
        </div>
        <aside className="hidden lg:mt-12 lg:block" aria-label="What happens next">
          <p className="text-[0.7rem] font-semibold tracking-[0.18em] text-clay uppercase">What happens next</p>
          <h3 className="mt-3 text-[clamp(1.625rem,1.7vw,1.875rem)] leading-[1.2] font-semibold tracking-[-0.03em] text-ink">Simple from here.</h3>
          <p className="mt-3 max-w-[28rem] text-[1.0625rem] leading-[1.55] font-normal text-muted">Here&apos;s what happens after you fill the form.</p>
          <ol className="mt-8 max-w-[28rem]">
            {nextSteps.map((step, index) => (
              <li key={step.number} className={index === 0 ? "pb-6" : "border-t border-line py-6"}>
                <p className="text-[0.9375rem] font-semibold text-clay">{step.number}</p>
                <p className="mt-2 text-[clamp(1.25rem,1.2vw,1.4375rem)] leading-snug font-semibold tracking-[-0.02em] text-ink">{step.title}</p>
                <p className="mt-1.5 text-[1.0625rem] leading-[1.55] font-normal text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </section>
  );
}
