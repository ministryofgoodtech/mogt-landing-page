import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";
import { legal } from "@/config/content";

export const metadata: Metadata = {
  title: legal.privacyTitle,
  description: "How MOGT uses the details you submit for a free growth plan.",
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
  return <LegalPage title={legal.privacyTitle} body={legal.privacyBody} eyebrow="" />;
}
