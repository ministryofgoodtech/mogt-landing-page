"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const lastPage = { path: "" };

function alreadyViewed(pathname: string): boolean {
  if (lastPage.path === pathname) return true;
  try {
    return sessionStorage.getItem("mogt_page_view") === pathname;
  } catch {
    return false;
  }
}

function rememberView(pathname: string): void {
  lastPage.path = pathname;
  try {
    sessionStorage.setItem("mogt_page_view", pathname);
  } catch {
    // The in-memory path still prevents a second view in this page.
  }
}

type Fbq = ((command: "track", eventName: "PageView" | "Lead", params?: Record<string, string>, options?: { eventID: string }) => void) & {
  callMethod?: unknown;
  queue?: unknown[];
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
    gtag?: (command: "event", name: string, params: Record<string, string>) => void;
  }
}

export function MetaPixel({ pixelId }: { pixelId: string }) {
  const pathname = usePathname();
  const safeId = /^\d{8,20}$/.test(pixelId) ? pixelId : "";

  useEffect(() => {
    if (alreadyViewed(pathname)) return;
    let stopped = false;
    const send = () => {
      if (stopped || alreadyViewed(pathname)) return true;
      if (typeof window.fbq !== "function") return false;
      rememberView(pathname);
      window.fbq("track", "PageView");
      return true;
    };
    if (send()) return;
    const timer = window.setInterval(() => {
      if (send()) window.clearInterval(timer);
    }, 100);
    const stop = window.setTimeout(() => window.clearInterval(timer), 8000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, [pathname]);

  if (!safeId) return null;

  const snippet = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq.disablePushState=true;fbq('set','autoConfig',false,'${safeId}');fbq('init','${safeId}');`;

  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {snippet}
      </Script>
      <noscript>
        {/* The official Meta noscript beacon has to stay a plain image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" height="1" width="1" style={{ display: "none" }} src={`https://www.facebook.com/tr?id=${safeId}&ev=PageView&noscript=1`} />
      </noscript>
    </>
  );
}
