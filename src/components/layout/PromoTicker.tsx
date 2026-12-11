"use client";

import { clsx } from "clsx";
import { useSiteData } from "@/components/providers/SiteData";

type Props = {
  items?: readonly string[];
  className?: string;
  /** seconds for one full loop */
  duration?: number;
};

/**
 * Thin crimson strip with small-caps items scrolling horizontally, dot-separated.
 * Pure CSS animation (GPU transform); paused on hover and stopped for reduced motion.
 */
export function PromoTicker({ items: itemsProp, className, duration = 38 }: Props) {
  const { site } = useSiteData();
  const items = itemsProp ?? site.tickerItems;
  if (!items.length) return null;
  // Repeat the list so one half always overflows the widest screens.
  const run = [...items, ...items];
  const half = (key: string, hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined} key={key}>
      {run.map((text, i) => (
        <li key={`${key}-${i}`} className="flex items-center">
          <span className="px-5 whitespace-nowrap">{text}</span>
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-mustard" />
        </li>
      ))}
    </ul>
  );

  return (
    <div
      className={clsx(
        "marquee relative z-10 flex h-[var(--ticker-h)] items-center bg-crimson text-paper",
        "text-[0.7rem] font-semibold tracking-[0.2em] uppercase sm:text-xs",
        className,
      )}
      role="region"
      aria-label="Announcements"
    >
      {/* Static list for screen readers */}
      <p className="sr-only">{items.join(". ")}</p>
      <div
        className="marquee-track"
        data-pause-on-hover="true"
        style={{ ["--marquee-duration" as string]: `${duration}s` }}
        aria-hidden
      >
        {half("a", false)}
        {half("b", true)}
      </div>
    </div>
  );
}
