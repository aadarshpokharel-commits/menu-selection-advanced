"use client";

import { useRef, useState } from "react";
import { PhotoArt } from "@/components/art/PhotoArt";
import { photo } from "@/data/photos";
import { ButtonLink } from "@/components/ui/Button";
import { OutlineMarquee } from "@/components/ui/OutlineMarquee";
import { ChevronIcon } from "@/components/ui/Icons";

/** 10: draggable before/after split between the fire and steam stations. */
export function SplitStations({ marquee }: { marquee: string[] }) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const fromClientX = (x: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(95, Math.max(5, ((x - r.left) / r.width) * 100)));
  };

  return (
    <section aria-labelledby="stations-title" className="overflow-hidden bg-white py-10 lg:py-16">
      <OutlineMarquee words={marquee} duration={40} />

      <div
        ref={box}
        className="relative my-6 h-[78svh] max-h-[820px] min-h-[480px] touch-pan-y overflow-hidden select-none"
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          fromClientX(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && fromClientX(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        {/* steam (right, underneath) */}
        <div className="absolute inset-0">
          <PhotoArt spec={{ motif: "steamer", tone: ["#2A1A10", "#8A6A4A"], accent: "#E9D2B0" }} seed="steam" src={photo("scenes", "steam")} sizes="100vw" className="absolute inset-0" label="Steam station: bamboo steamers" />
          <span aria-hidden className="display text-outline absolute right-[4%] bottom-[8%] text-[clamp(5rem,18vw,16rem)] text-paper italic">
            Steam
          </span>
        </div>
        {/* fire (left, clipped) */}
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <PhotoArt spec={{ motif: "flames", tone: ["#120404", "#7A1E10"], accent: "#FF7A1A" }} seed="fire" src={photo("scenes", "fire")} sizes="100vw" className="absolute inset-0" label="Fire station: wok flames" />
          <span aria-hidden className="display text-outline absolute bottom-[8%] left-[4%] text-[clamp(5rem,18vw,16rem)] text-mustard italic">
            Fire
          </span>
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-ink/60 to-transparent px-5 pt-10 pb-24 text-center text-paper">
          <h2 id="stations-title" className="display text-[clamp(2.75rem,6vw,5.5rem)]">
            Two stations. <span className="text-mustard">One kitchen.</span>
          </h2>
          <div className="pointer-events-auto mt-6">
            <ButtonLink href="#book" arrow>
              Book a reservation
            </ButtonLink>
          </div>
        </div>

        {/* divider + handle */}
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-paper/90 shadow-[0_0_20px_rgb(0_0_0/0.5)]" style={{ left: `${pos}%` }} />
        <button
          type="button"
          role="slider"
          aria-label="Reveal fire or steam station"
          aria-valuemin={5}
          aria-valuemax={95}
          aria-valuenow={Math.round(pos)}
          aria-valuetext={`${Math.round(pos)}% fire`}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 4;
            if (e.key === "ArrowLeft" || e.key === "ArrowDown") setPos((p) => Math.max(5, p - step));
            else if (e.key === "ArrowRight" || e.key === "ArrowUp") setPos((p) => Math.min(95, p + step));
            else if (e.key === "Home") setPos(5);
            else if (e.key === "End") setPos(95);
            else return;
            e.preventDefault();
          }}
          className="absolute top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-full bg-mustard text-ink shadow-xl ring-4 ring-paper/80"
          style={{ left: `${pos}%` }}
        >
          <span className="flex">
            <ChevronIcon dir="left" />
            <ChevronIcon />
          </span>
        </button>
      </div>

      <OutlineMarquee words={marquee} reverse skew={2} duration={44} strokeClass="text-outline text-crimson" />
    </section>
  );
}
