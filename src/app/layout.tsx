import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces, Geist, Inter } from "next/font/google";
import { site } from "@/config/site";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist",
});

const display = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-display",
});

const heroSans = Inter({
  subsets: ["latin"],
  weight: ["400", "600", "900"],
  display: "swap",
  variable: "--font-inter",
});

const pageTitle = `${site.seo.title} | ${site.name}`;

export const metadata: Metadata = {
  title: {
    default: pageTitle,
    template: `%s | ${site.name}`,
  },
  description: site.seo.description,
  openGraph: {
    title: pageTitle,
    description: site.seo.description,
    type: "website",
    locale: "en_IN",
    siteName: site.name,
  },
  twitter: {
    card: "summary",
    title: pageTitle,
    description: site.seo.description,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${geist.variable} ${display.variable} ${heroSans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-ink">{children}</body>
    </html>
  );
}
