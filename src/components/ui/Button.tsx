import Link from "next/link";
import { clsx } from "clsx";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "crimson" | "ghost-light" | "ghost-dark";
type Size = "sm" | "md" | "lg";

const base =
  "group inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap " +
  "transition-[transform,box-shadow,background-color,color] duration-300 ease-[var(--ease-spring)] " +
  "hover:-translate-y-0.5 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-mustard text-ink shadow-[0_6px_16px_-8px_rgb(244_180_26/0.8)] hover:shadow-lift hover:bg-[#ffc23a]",
  crimson: "bg-crimson text-paper hover:bg-crimson-deep hover:shadow-lift",
  "ghost-light": "border border-paper/40 text-paper hover:bg-paper hover:text-ink",
  "ghost-dark": "border border-ink/25 text-ink hover:bg-ink hover:text-paper",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-[0.95rem]",
  lg: "h-14 px-7 text-base",
};

export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={clsx("h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5", className)}>
      <path d="M3 8h9M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type Common = { variant?: Variant; size?: Size; arrow?: boolean; children: ReactNode; className?: string };

export function Button({
  variant = "primary",
  size = "md",
  arrow,
  className,
  children,
  ...rest
}: Common & Omit<ComponentProps<"button">, "children">) {
  return (
    <button className={clsx(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
      {arrow && <ArrowIcon />}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  arrow,
  className,
  children,
  ...rest
}: Common & Omit<ComponentProps<typeof Link>, "children">) {
  return (
    <Link className={clsx(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
      {arrow && <ArrowIcon />}
    </Link>
  );
}

export function Chip({
  children,
  active,
  className,
  ...rest
}: { children: ReactNode; active?: boolean; className?: string } & Omit<ComponentProps<"button">, "children">) {
  return (
    <button
      aria-pressed={active}
      className={clsx(
        "inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors duration-200",
        active ? "bg-mustard text-ink" : "bg-ink/5 text-ink hover:bg-ink/10",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Plain anchor styled as a button: for downloads, external links and API routes (no client-side navigation). */
export function ButtonAnchor({
  variant = "primary",
  size = "md",
  arrow,
  className,
  children,
  ...rest
}: Common & Omit<ComponentProps<"a">, "children">) {
  return (
    <a className={clsx(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
      {arrow && <ArrowIcon />}
    </a>
  );
}
