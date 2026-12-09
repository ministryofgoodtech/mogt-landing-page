import { site } from "@/config/site";

export function Header() {
  return (
    <header className="relative z-40 border-b border-line bg-card">
      <div className="desktop-shell flex items-center justify-between gap-4 px-page py-3.5 sm:py-4 lg:py-5">
        <a href="#hero" className="min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={site.logoSrc}
            alt={site.logoAlt}
            className="h-9 w-auto sm:h-12 lg:h-14"
          />
        </a>
        <a
          href={site.cta.href}
          data-plan-cta="header"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-[linear-gradient(90deg,#0A5CEB_0%,#32BAFE_100%)] px-4 text-[0.72rem] font-semibold tracking-[0.08em] text-white uppercase hover:brightness-[0.97] sm:px-5 sm:text-xs lg:min-h-12 lg:px-5"
        >
          Get free plan
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  );
}
