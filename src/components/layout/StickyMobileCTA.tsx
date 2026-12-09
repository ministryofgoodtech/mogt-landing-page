"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/config/site";

export function StickyMobileCTA() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (pathname !== "/") return;

    const ids = ["hero", "work", "results", "growth-plan", "faq", "get-plan", "footer"];
    const watched = ids.map((id) => document.getElementById(id)).filter((node): node is HTMLElement => node !== null);
    if (watched.length === 0) return;

    const onScreen = new Set<Element>();
    const update = () => setVisible(onScreen.size === 0);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) onScreen.add(entry.target);
          else onScreen.delete(entry.target);
        }
        update();
      },
      { threshold: 0 },
    );

    watched.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [pathname]);

  if (pathname !== "/") return null;

  return (
    <>
      <div aria-hidden="true" className={visible ? "h-20 md:hidden" : "hidden"} />
      <div
        className={`fixed right-[max(20px,env(safe-area-inset-right))] bottom-3 left-[max(20px,env(safe-area-inset-left))] z-30 transition-transform duration-200 motion-reduce:transition-none sm:right-[max(32px,env(safe-area-inset-right))] sm:left-[max(32px,env(safe-area-inset-left))] md:hidden ${
          visible ? "translate-y-0" : "pointer-events-none translate-y-[calc(100%+0.75rem)]"
        }`}
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        inert={visible ? undefined : true}
      >
        <a
          href={site.cta.href}
          data-plan-cta="sticky"
          className="grid min-h-14 w-full grid-cols-[2.75rem_1fr_2.75rem] items-center rounded-full bg-[linear-gradient(90deg,#0A5CEB_0%,#32BAFE_100%)] py-1.5 pr-1.5 pl-1.5 text-white"
        >
          <span />
          <span className="text-center text-xs font-semibold tracking-[0.12em] uppercase">{site.cta.label}</span>
          <span className="grid size-11 place-items-center justify-self-end rounded-full bg-white text-lg text-[#0A5CEB]" aria-hidden="true">
            →
          </span>
        </a>
      </div>
    </>
  );
}
