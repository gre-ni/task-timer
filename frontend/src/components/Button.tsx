import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "outline" | "ghost" | "subtle" | "danger";
type Size = "sm" | "md" | "lg";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const base =
  "inline-flex items-center justify-center gap-2 font-medium rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/15";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-fg hover:bg-ink",
  // Tertiary: reads as an action without competing with the filled primary.
  outline: "bg-transparent text-ink border border-line hover:bg-ink/5 hover:border-ink/20",
  ghost: "bg-transparent text-ink hover:bg-ink/5",
  subtle: "bg-ink/[0.055] text-ink hover:bg-ink/10",
  danger: "bg-transparent text-[#B4453C] hover:bg-[#B4453C]/10",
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
