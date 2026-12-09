import { hero } from "@/config/content";
import { site } from "@/config/site";
import { WhatsAppChatLink } from "@/components/ui/ContactIntentLink";

const questionLinkClass = "inline-flex items-center py-1 font-semibold text-clay";

const faces = ["/faces/face-1.jpg", "/faces/face-2.jpg", "/faces/face-3.jpg", "/faces/face-4.jpg", "/faces/face-5.jpg"];

const headlineLines = hero.headline.split(/(?<=\.)\s+/);

export function HeroSection() {
  return (
    <div id="hero">
      <CurrentHero className="lg:hidden" headingId="hero-heading-mobile" />
      <CentredHero />
    </div>
  );
}

function HeroCta() {
  return (
    <a
      href={site.cta.href}
      data-plan-cta="hero"
      className="inline-flex min-h-16 items-center gap-5 rounded-full bg-[linear-gradient(90deg,#0A5CEB_0%,#32BAFE_100%)] pr-2 pl-8 text-white hover:brightness-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-clay"
    >
      <span className="text-[1.125rem] font-semibold tracking-normal">{site.cta.label}</span>
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-[1.5rem] leading-none text-[#0A5CEB]" aria-hidden="true">
        →
      </span>
    </a>
  );
}

function CentredHero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="desktop-shell hidden scroll-mt-24 px-page font-hero lg:block lg:pt-10 lg:pb-8 xl:pt-12 xl:pb-10"
    >
      <div className="mx-auto flex max-w-[68rem] flex-col items-center text-center">
        <p className="text-[0.7rem] font-semibold tracking-[0.18em] text-clay uppercase">{hero.eyebrow}</p>
        <h1 id="hero-heading" className="mt-4 w-full font-black tracking-[-0.042em] text-ink leading-[1.01]">
          {headlineLines.map((line, index) => (
            <span
              key={line}
              className={`block whitespace-nowrap text-[clamp(2.85rem,5.35vw,4.85rem)] ${index === headlineLines.length - 1 ? "text-clay" : ""}`}
            >
              {line}
            </span>
          ))}
        </h1>
        <p className="mt-5 max-w-[30rem] text-[1.125rem] leading-[1.5] font-normal text-ink">{hero.supporting}</p>
        <div className="mt-6">
          <HeroCta />
          <p className="mt-3.5 text-[0.9375rem] leading-snug text-muted">
            Have a question first?{" "}
            <span className="whitespace-nowrap">
              <WhatsAppChatLink placement="hero" arrow className={questionLinkClass}>
                Chat on WhatsApp
              </WhatsAppChatLink>
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

function CurrentHero({ className = "", headingId = "hero-heading" }: { className?: string; headingId?: string }) {
  return (
    <section
      id={className.includes("lg:hidden") ? undefined : "hero"}
      aria-labelledby={headingId}
      className={`desktop-shell scroll-mt-24 px-page pt-8 pb-6 font-hero sm:pt-12 lg:pt-16 lg:pb-20 xl:pt-[4.5rem] xl:pb-24 ${className}`}
    >
      <p className="text-[0.7rem] font-semibold tracking-[0.18em] text-clay uppercase">{hero.eyebrow}</p>
      <h1
        id={headingId}
        className="@container mt-4 w-full font-black tracking-[-0.035em] text-ink leading-[1.02] lg:mt-5 lg:max-w-[68rem]"
      >
        {headlineLines.map((line, index) => (
          <span
            key={line}
            className={`block whitespace-nowrap text-[clamp(1.35rem,8.4cqi,6.2rem)] lg:text-[clamp(3.25rem,5.2vw,4.75rem)] lg:leading-[0.98] ${
              index === headlineLines.length - 1 ? "text-clay" : ""
            }`}
          >
            {line}
          </span>
        ))}
      </h1>
      <p className="mt-5 max-w-xl text-[1.0625rem] leading-[1.55] font-normal text-ink lg:mt-8 lg:max-w-[38rem] lg:text-[1.1875rem] lg:leading-[1.6]">
        {hero.supporting}
      </p>
      <a
        href={site.cta.href}
        data-plan-cta="hero"
        className="mt-7 flex min-h-16 w-full items-center justify-between rounded-full bg-[linear-gradient(90deg,#0A5CEB_0%,#32BAFE_100%)] pr-2 pl-6 text-white hover:brightness-[0.97] sm:inline-flex sm:w-auto sm:justify-start sm:gap-4 lg:mt-10 lg:min-h-[3.625rem] lg:gap-5 lg:pr-2 lg:pl-8"
      >
        <span className="text-[0.9375rem] font-semibold tracking-normal lg:text-[1.0625rem]">{site.cta.label}</span>
        <span
          className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-[1.375rem] leading-none text-[#0A5CEB] lg:size-12 lg:text-[1.5rem]"
          aria-hidden="true"
        >
          →
        </span>
      </a>
      <p className="mt-3 text-[0.8125rem] leading-snug text-muted sm:text-sm">
        Have a question first?{" "}
        <span className="whitespace-nowrap">
          <WhatsAppChatLink placement="hero" arrow className={questionLinkClass}>
            Chat on WhatsApp
          </WhatsAppChatLink>
        </span>
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4 md:mt-5 lg:mt-12">
        <div className="flex -space-x-2 lg:hidden" aria-hidden="true">
          {faces.map((src) => (
            // Decorative stand-ins until real client photos exist. Names are not invented.
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" className="size-10 rounded-full border-2 border-paper object-cover" />
          ))}
        </div>
        <span className="hidden h-8 w-px bg-line sm:block lg:hidden" aria-hidden="true" />
        <p className="max-w-[9rem] text-[0.65rem] leading-tight font-semibold tracking-[0.14em] text-clay uppercase lg:hidden">
          Trusted by ambitious businesses
        </p>
        <a
          href="#work"
          className="hidden text-[0.72rem] font-semibold tracking-[0.14em] text-clay uppercase underline decoration-clay/30 underline-offset-4 hover:decoration-clay lg:inline"
        >
          Six live websites, shown below
        </a>
      </div>
    </section>
  );
}
