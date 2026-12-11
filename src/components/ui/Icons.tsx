import { clsx } from "clsx";
import type { DietaryTag } from "@/data/types";

type P = { className?: string };

export const PlusIcon = ({ className }: P) => (
  <svg viewBox="0 0 16 16" aria-hidden className={clsx("h-4 w-4", className)}>
    <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
export const MinusIcon = ({ className }: P) => (
  <svg viewBox="0 0 16 16" aria-hidden className={clsx("h-4 w-4", className)}>
    <path d="M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
export const ChevronIcon = ({ className, dir = "right" }: P & { dir?: "left" | "right" }) => (
  <svg viewBox="0 0 16 16" aria-hidden className={clsx("h-4 w-4", dir === "left" && "rotate-180", className)}>
    <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const CloseIcon = ({ className }: P) => (
  <svg viewBox="0 0 16 16" aria-hidden className={clsx("h-4 w-4", className)}>
    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
export const ChiliIcon = ({ className }: P) => (
  <svg viewBox="0 0 16 16" aria-hidden className={clsx("h-4 w-4", className)}>
    <path d="M10.5 3.5c1.5.5 2.3 2 2 3.6-.6 3.6-4.4 6.5-9.4 6.4 3.2-1.4 4.6-4 5-6.2.3-1.7.9-3.4 2.4-3.8z" fill="currentColor" />
    <path d="M10.6 3.6c0-1 .6-1.8 1.6-2.1" stroke="#2F8F4E" strokeWidth="1.4" strokeLinecap="round" fill="none" />
  </svg>
);

const dietaryMeta: Record<DietaryTag, { label: string; short: string; cls: string }> = {
  v: { label: "Vegetarian", short: "V", cls: "bg-success/15 text-success" },
  vg: { label: "Vegan", short: "VG", cls: "bg-success text-white" },
  gf: { label: "Gluten free", short: "GF", cls: "bg-ink/10 text-ink/70" },
  nuts: { label: "Contains nuts", short: "N", cls: "bg-mustard/30 text-[#7A5200]" },
  spicy: { label: "Spicy", short: "", cls: "text-crimson" },
};

export function DietaryIcons({ tags, className }: { tags: DietaryTag[]; className?: string }) {
  if (!tags.length) return null;
  return (
    <ul className={clsx("flex items-center gap-1", className)} aria-label="Dietary information">
      {tags.map((t) => {
        const m = dietaryMeta[t];
        return (
          <li key={t} title={m.label}>
            <span className="sr-only">{m.label}</span>
            {t === "spicy" ? (
              <ChiliIcon className="h-3.5 w-3.5 text-crimson" />
            ) : (
              <span aria-hidden className={clsx("grid h-4 min-w-4 place-items-center rounded-full px-1 font-sans text-[9px] leading-none font-bold", m.cls)}>
                {m.short}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function SpiceMeter({ level, tone = "dark" }: { level: number; tone?: "dark" | "light" }) {
  const label = level <= 1 ? "Mild" : level <= 3 ? "Medium" : "Hot";
  return (
    <div className="flex items-center gap-3" role="img" aria-label={`Spice level ${level} of 5, ${label}`}>
      <div className="flex gap-1">
        {Array.from({ length: 5 }, (_, i) => (
          <ChiliIcon
            key={i}
            className={clsx(
              "h-5 w-5 transition-colors duration-500",
              i < level ? "text-[#FF4A2A]" : tone === "dark" ? "text-paper/20" : "text-ink/15",
            )}
          />
        ))}
      </div>
      <span className={clsx("eyebrow", tone === "dark" ? "text-paper/80" : "text-ink/70")}>{label}</span>
    </div>
  );
}
