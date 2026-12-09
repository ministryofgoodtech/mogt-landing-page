"use client";

import type { ReactNode } from "react";
import { site } from "@/config/site";
import { whatsAppChatHref } from "@/lib/whatsapp-chat";

type ContactEvent = "whatsapp_clicked" | "call_clicked";
type Placement = "hero" | "growth_plan" | "footer";

type AnalyticsWindow = Window & {
  gtag?: (command: "event", name: string, params: Record<string, string>) => void;
  fbq?: (command: "trackCustom", name: string, params: Record<string, string>) => void;
};

function trackContact(name: ContactEvent, placement: Placement, destination: "whatsapp" | "phone") {
  const params = { placement, destination };
  const analytics = window as AnalyticsWindow;
  analytics.gtag?.("event", name, params);
  analytics.fbq?.("trackCustom", name, params);
}

const focusClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-clay";

const arrowLinkClass =
  "relative before:absolute before:-inset-x-1.5 before:-inset-y-2.5 before:content-['']";

export function WhatsAppChatLink({
  placement,
  className = "",
  arrow = false,
  children,
}: {
  placement: Placement;
  className?: string;
  arrow?: boolean;
  children: ReactNode;
}) {
  return (
    <a
      href={whatsAppChatHref()}
      target="_blank"
      rel="noopener noreferrer"
      data-contact-intent="whatsapp"
      data-placement={placement}
      className={`group ${focusClass} ${arrow ? arrowLinkClass : ""} ${className}`}
      onClick={() => trackContact("whatsapp_clicked", placement, "whatsapp")}
    >
      {arrow ? <span className="underline decoration-clay/30 underline-offset-4 group-hover:decoration-clay">{children}</span> : children}
      {arrow ? (
        <span aria-hidden="true" className="ml-1 no-underline">
          ↗
        </span>
      ) : null}
    </a>
  );
}

export function FooterCallLink({ className = "" }: { className?: string }) {
  return (
    <a
      href={site.contact.phoneHref}
      data-contact-intent="phone"
      data-placement="footer"
      className={`focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${className}`}
      onClick={() => trackContact("call_clicked", "footer", "phone")}
    >
      {site.contact.phone}
    </a>
  );
}
