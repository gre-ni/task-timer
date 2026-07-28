import type { ButtonHTMLAttributes } from "react";

type Variant =
  | "primary"
  | "outline"
  | "ghost"
  | "subtle"
  | "danger"
  | "danger-solid";
type Size = "sm" | "md" | "lg";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

// Focus is handled by the single global :focus-visible rule in index.css —
// the old ring-ink/15 measured 1.35:1 and suppressed the browser default.
const base =
  "inline-flex items-center justify-center gap-2 font-medium rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed select-none";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-fg hover:bg-ink",
  // Tertiary: reads as an action without competing with the filled primary.
  outline: "bg-transparent text-ink border border-line-strong hover:bg-ink/5 hover:border-ink",
  ghost: "bg-transparent text-ink hover:bg-ink/5",
  subtle: "bg-ink/[0.055] text-ink hover:bg-ink/10",
  danger: "bg-transparent text-danger hover:bg-danger/10",
  // The committing button in a destructive confirmation. Filled so it reads as
  // the consequential option at a glance; 5.2:1 for its label.
  "danger-solid": "bg-danger text-primary-fg hover:bg-danger-hover",
};

const sizes: Record<Size, string> = {
  sm: "text-[13px] px-3 h-8",
  md: "text-sm px-4 h-10",
  lg: "text-[15px] px-6 h-12",
};

export function Button({
  variant = "subtle",
  size = "md",
  className = "",
  ...props
}: Props) {
  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}
