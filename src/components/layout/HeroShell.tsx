import type { ReactNode } from "react";
import { PromoTicker } from "./PromoTicker";

/** Decorative chilli + star-anise doodles scattered on the tan plate. */
function SpiceDoodles() {
  return (
    <svg viewBox="0 0 400 400" aria-hidden className="absolute top-[4%] left-[6%] h-[24%] w-[24%] text-crimson/35">
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M70 110c18-10 38-6 48 8 6 9 2 22-8 22-24 0-30-18-40-30zM118 118c4-6 10-8 14-6" />
        <path d="M300 300c-14 14-36 16-48 4-7-8-4-21 6-23 23-4 32 12 42 19zM252 281c-6 4-8 10-6 14" />
        <g transform="translate(320 120)">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d="M0 0l6 -16l-6 -4l-6 4z" transform={`rotate(${a})`} />
          ))}
        </g>
        <circle cx="200" cy="70" r="3" fill="currentColor" />
        <circle cx="216" cy="82" r="2.5" fill="currentColor" />
        <circle cx="90" cy="290" r="3" fill="currentColor" />
      </g>
    </svg>
  );
}

/**
 * Hero frame: deep maroon edges, a giant tan "plate" sweeping in from the
 * lower right, and the promo ticker pinned to the bottom edge.
 * Phase 2 drops the rotating signature-dish carousel into `children`.
 */
export function HeroShell({ children }: { children: ReactNode }) {
  return (
    <section
      aria-label="Featured"
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-maroon text-paper"
    >
      {/* soft vignette */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_10%,#5a1a1c_0%,transparent_55%)]" />
      {/* the plate */}
      <div
        aria-hidden
        className="plate-rings absolute -z-10 aspect-square rounded-full shadow-[0_-30px_120px_-20px_rgb(0_0_0/0.6)]
                   -right-[45vw] -bottom-[50vh] w-[150vw]
                   md:-right-[30vw] md:-bottom-[55vh] md:w-[110vw]
                   lg:-right-[18vw] lg:-bottom-[70vh] lg:w-[90vw]"
      >
        <SpiceDoodles />
      </div>
      <div className="relative flex flex-1 flex-col pt-[var(--nav-h)]">{children}</div>
      <PromoTicker />
    </section>
  );
}
