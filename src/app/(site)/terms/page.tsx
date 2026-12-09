import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";
import { legal } from "@/config/content";

export const metadata: Metadata = {
  title: legal.termsTitle,
  description: legal.termsBody,
  robots: { index: false, follow: false },
};

export default function TermsPage() {
  return <LegalPage title={legal.termsTitle} body={legal.termsBody} />;
}
