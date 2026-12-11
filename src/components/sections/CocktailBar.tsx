"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { clsx } from "clsx";
import type { Drink } from "@/data/types";
import { formatINR } from "@/lib/money";
import { PhotoArt } from "@/components/art/PhotoArt";
import { QtyControl } from "@/components/cart/QtyControl";
import { PromoTicker } from "@/components/layout/PromoTicker";

const TILTS = ["-rotate-2", "rotate-2", "-rotate-1", "rotate-3", "-rotate-3", "rotate-1"];

/** 9a: cocktail carousel. Desktop: pinned, scroll-linked horizontal track (GSAP). Mobile: swipe. */
export function CocktailBar({ drinks, nights }: { drinks: Drink[]; nights: string[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const el = track.current;
      const sec = section.current;
      if (!el || !sec) return;
      setPinned(true);
      const distance = () => Math.max(0, el.scrollWidth - window.innerWidth + 96);
      const tween = gsap.to(el, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: { trigger: sec, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
      });
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        setPinned(false);
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <div id="drinks" className="bg-white">
      <PromoTicker items={nights} className="bg-maroon text-mustard" duration={28} />
      <section ref={section} aria-labelledby="drinks-title" className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden py-14 lg:py-10">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <p className="eyebrow text-ink/60">The cocktail bar at The Wok</p>
          <h2 id="drinks-title" className="display mt-2 text-[clamp(4rem,12vw,11rem)] text-crimson">
            Wild. <span className="text-outline text-crimson">Delicious.</span>
          </h2>
        </div>

        <ul
          ref={track}
          className={clsx(
            "no-scrollbar mt-6 flex snap-x snap-mandatory gap-6 px-5 pt-6 pb-8 sm:px-8 lg:mt-4 lg:gap-10 lg:px-12",
            pinned ? "w-max snap-none" : "overflow-x-auto",
          )}
          aria-label="Cocktails"
        >
          {drinks.map((d, i) => (
            <li
              key={d.id}
              className={clsx(
                "group relative flex w-[72vw] max-w-[300px] shrink-0 snap-center flex-col overflow-hidden rounded-[26px] bg-maroon text-paper shadow-lift transition-transform duration-500 ease-[var(--ease-spring)] hover:rotate-0 lg:w-[300px]",
                TILTS[i % TILTS.length],
              )}
            >
              <div className="relative h-[300px] lg:h-[clamp(240px,38svh,340px)]">
                <PhotoArt spec={d.art} seed={d.id} src={d.imageUrl} sizes="(min-width: 1024px) 24vw, 70vw" className="absolute inset-0" label={`${d.name} illustration`} />
                <span aria-hidden className="display text-outline absolute top-3 left-4 text-8xl text-mustard">
                  {d.number}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="display text-3xl">{d.name}</h3>
                <p className="mt-1 flex-1 text-sm text-paper/70">{d.ingredients}</p>
                <div className="mt-4 flex items-center justify-between">
                  <p className="font-serif text-2xl tabular-nums">{formatINR(d.pricePaise)}</p>
                  <QtyControl item={{ id: d.id, kind: "drink", name: d.name, unitPaise: d.pricePaise }} tone="dark" size="sm" disabled={!d.isAvailable} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
