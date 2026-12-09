import type { ReactNode } from "react";

type SectionHeadingProps = {
  id: string;
  eyebrow?: string;
  title: string;
  description?: string;
  accent?: string;
  align?: "left" | "center";
  as?: "h1" | "h2";
};

function renderTitle(title: string, accent?: string): ReactNode {
  if (!accent) return title;
  const index = title.toLowerCase().indexOf(accent.toLowerCase());
  if (index < 0) return title;
  return (
    <>
      {title.slice(0, index)}
      <span className="stroke-word">{title.slice(index, index + accent.length)}</span>
      {title.slice(index + accent.length)}
    </>
  );
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  accent,
  align = "left",
  as = "h2",
}: SectionHeadingProps) {
  const Title = as;
  const alignClass = align === "center" ? "mx-auto text-center" : "";

  return (
    <div className={`max-w-5xl ${alignClass}`}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <Title
        id={id}
        className={`display ${as === "h1" ? "text-[clamp(2.6rem,5vw,4.5rem)]" : "text-[clamp(2rem,3.6vw,3.25rem)]"} ${eyebrow ? "mt-3" : ""}`}
      >
        {renderTitle(title, accent)}
      </Title>
      {description ? (
        <p className={`mt-5 max-w-2xl text-base leading-relaxed text-ink sm:text-lg ${align === "center" ? "mx-auto" : ""}`}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
