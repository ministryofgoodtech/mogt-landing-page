import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { StickyMobileCTA } from "@/components/layout/StickyMobileCTA";
import { LeadModal } from "@/components/lead/LeadModal";
import { MetaPixel } from "@/components/tracking/MetaPixel";
import { metaPixelId } from "@/lib/meta/public";

export default function SiteLayout({ children }: { children: ReactNode }) {
  const pixelId = metaPixelId();
  return (
    <>
      {pixelId ? <MetaPixel pixelId={pixelId} /> : null}
      <div aria-hidden="true" className="scene pointer-events-none fixed inset-0 -z-10" />
      {/*
        Meta Pixel loads only when NEXT_PUBLIC_META_PIXEL_ID is a real numeric id.
        Automatic configuration is off before init, so Meta does not add button-click events.
        PageView is sent once per page. Lead is sent only after Step 2 confirms the same enquiry is complete.
        Step 1 saves an incomplete enquiry and does not fire Lead.
        The stored conversion_event_id is the browser eventID and the server event_id.
        TODO: Google Analytics — add the script only when site.tracking.googleAnalyticsId is a real ID.
        Contact clicks call gtag or fbq only when those scripts already exist.
        whatsapp_clicked { placement: hero | growth_plan | footer, destination: whatsapp }
        call_clicked { placement: footer, destination: phone }
        Those are contact-intent events, not form submissions or qualified leads.
      */}
      <a
        href="#main"
        className="sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:bg-white focus:px-4 focus:py-3 focus:text-base focus:text-ink focus:not-sr-only"
      >
        Skip to content
      </a>
      <div className="min-h-full bg-card">
        <Header />
        {children}
        <Footer />
      </div>
      <StickyMobileCTA />
      <LeadModal />
    </>
  );
}
