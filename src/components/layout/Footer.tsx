import Link from "next/link";
import { FooterCallLink, WhatsAppChatLink } from "@/components/ui/ContactIntentLink";
import { site } from "@/config/site";

const labelClass = "text-[0.72rem] font-semibold tracking-[0.16em] text-[#8E9BB3] uppercase";

export function Footer() {
  return (
    <footer id="footer" className="bg-ink text-white">
      <div className="desktop-shell px-page pt-10 pb-8 sm:pt-12 lg:pt-14 lg:pb-10">
        <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,2fr)] lg:items-start lg:gap-x-16">
        <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={site.logoOnDarkSrc} alt={site.logoAlt} className="h-auto w-[148px] max-w-full lg:w-[164px]" />
        <p className="mt-3.5 text-[0.8125rem] leading-snug text-white/65 lg:mt-4 lg:max-w-xs lg:text-[0.9375rem]">{site.tagline}</p>
        </div>

        <address className="mt-8 grid gap-6 border-t border-white/12 pt-6 not-italic lg:mt-0 lg:grid-cols-3 lg:gap-x-10 lg:border-0 lg:pt-0">
          <div>
            <p className={labelClass}>Location</p>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-white">
              {site.contact.location.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </p>
          </div>
          <div>
            <p className={labelClass}>Email</p>
            <a
              href={`mailto:${site.contact.email}`}
              className="mt-1 inline-flex min-h-11 max-w-full items-center text-[0.9375rem] leading-snug break-words text-white underline decoration-white/30 underline-offset-4"
            >
              {site.contact.email}
            </a>
          </div>
          <div>
            <p className={labelClass}>WhatsApp</p>
            <WhatsAppChatLink
              placement="footer"
              className="mt-1 inline-flex min-h-11 items-center text-[0.9375rem] font-normal text-white underline decoration-white/30 underline-offset-4"
            >
              {site.contact.whatsapp}
            </WhatsAppChatLink>
            <p className={`${labelClass} mt-3`}>Call</p>
            <FooterCallLink className="mt-1 inline-flex min-h-11 items-center text-[0.9375rem] text-white underline decoration-white/30 underline-offset-4" />
          </div>
        </address>
        </div>

        <div className="mt-6 border-t border-white/12 pt-4 lg:mt-12 lg:flex lg:items-center lg:justify-between lg:pt-6">
          <p className="text-sm text-white/60">© 2026 MOGT</p>
          <nav aria-label="Legal" className="mt-1 flex flex-wrap gap-x-5 lg:mt-0">
            <Link href={site.legal.privacyHref} className="inline-flex min-h-11 items-center text-sm text-white/80 underline decoration-white/25 underline-offset-4">
              {site.legal.privacyLabel}
            </Link>
            <Link href={site.legal.termsHref} className="inline-flex min-h-11 items-center text-sm text-white/80 underline decoration-white/25 underline-offset-4">
              {site.legal.termsLabel}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
