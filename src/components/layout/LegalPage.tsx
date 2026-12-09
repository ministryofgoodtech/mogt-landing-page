import Link from "next/link";
import { legal } from "@/config/content";

export function LegalPage({ title, body, eyebrow = "Placeholder" }: { title: string; body: string; eyebrow?: string }) {
  const paragraphs = body.split(/\n\n+/).map((paragraph) => paragraph.trim()).filter(Boolean);
  return (
    <main id="main" className="px-page py-16">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1 className={`display text-[clamp(2.5rem,6vw,4.5rem)] ${eyebrow ? "mt-4" : ""}`}>{title}</h1>
      <div className="mt-6 grid max-w-2xl gap-4">
        {paragraphs.map((paragraph) => (
          <p key={paragraph} className="text-base leading-relaxed sm:text-lg">
            {paragraph}
          </p>
        ))}
      </div>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-11 items-center text-sm font-medium tracking-[0.14em] uppercase underline decoration-ink/40 underline-offset-4"
      >
        {legal.backLabel}
      </Link>
    </main>
  );
}
