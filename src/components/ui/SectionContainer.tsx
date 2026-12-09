import type { ReactNode } from "react";

type SectionContainerProps = {
  id: string;
  children: ReactNode;
  labelledBy?: string;
  className?: string;
};

export function SectionContainer({
  id,
  children,
  labelledBy,
  className = "",
}: SectionContainerProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`scroll-mt-24 ${className}`}
    >
      {children}
    </section>
  );
}
