import type { ButtonHTMLAttributes, ReactNode } from "react";

type PrimaryButtonProps = {
  children: ReactNode;
  className?: string;
  href?: string;
  variant?: "outline" | "solid";
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

export function PrimaryButton({
  children,
  className = "",
  href,
  variant = "outline",
  ...props
}: PrimaryButtonProps) {
  const tone =
    variant === "solid"
      ? "border-transparent bg-[#0A5CEB] text-white hover:bg-[#0957DE]"
      : "border-ink/20 bg-card text-ink hover:border-ink";

  const classes = [
    "inline-flex min-h-12 cursor-pointer items-center justify-center gap-3 rounded-full border px-5 py-3 text-center text-xs font-semibold uppercase tracking-[0.14em] touch-manipulation transition-colors duration-200",
    "disabled:cursor-not-allowed disabled:opacity-50",
    tone,
    className,
  ].join(" ");

  if (href) {
    return (
      <a href={href} className={classes}>
        {children}
      </a>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
