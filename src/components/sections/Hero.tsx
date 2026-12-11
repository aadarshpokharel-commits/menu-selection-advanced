"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { clsx } from "clsx";
import type { MenuItem } from "@/data/types";
import { useSiteData } from "@/components/providers/SiteData";
import { cart } from "@/lib/cart";
import { formatINR } from "@/lib/money";
import { DishArt } from "@/components/art/DishArt";
import { Button } from "@/components/ui/Button";
import { ChevronIcon, SpiceMeter } from "@/components/ui/Icons";

const ROTATE_MS = 6000;
const ease = [0.22, 1, 0.36, 1] as const;

/** Where ingredient tags float around the bowl (percent of the stage). */
const TAG_SPOTS = [
  { top: "4%", left: "8%" },
  { top: "14%", left: "78%" },
  { top: "44%", left: "-6%" },
  { top: "50%", left: "86%" },
  { top: "82%", left: "6%" },
  { top: "88%", left: "62%" },
  { top: "-4%", left: "46%" },
];

function SplitLine({ text, className, delay }: { text: string; className?: string; delay: number }) {
  return (
    <span className={clsx("block overflow-hidden pb-[0.06em] whitespace-nowrap", className)} aria-hidden>
      {Array.from(text).map((ch, i) => (
        <motion.span
          key={i}
          className="inline-block"
          initial={{ y: "110%" }}
          animate={{ y: "0%", transition: { duration: 0.7, delay: delay + i * 0.025, ease } }}
          exit={{ y: "-110%", transition: { duration: 0.35, delay: i * 0.012, ease } }}
        >
          {ch === " " ? " " : ch}
        </motion.span>
      ))}
    </span>
  );
}

export function Hero({ dishes }: { dishes: MenuItem[] }) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const dish = dishes[index];
  const { site } = useSiteData();

  const go = useCallback(
    (next: number, d: number) => {
      setDir(d);
      setIndex(((next % dishes.length) + dishes.length) % dishes.length);
    },
    [dishes.length],
  );

  // Auto-rotate; the timer restarts after every change, so manual moves get a full 6s.
  useEffect(() => {
    if (paused || dishes.length < 2) return;
    const t = window.setTimeout(() => {
      if (document.visibilityState === "visible") go(index + 1, 1);
    }, ROTATE_MS);
    return () => window.clearTimeout(t);
  }, [index, paused, go, dishes.length]);

  if (!dish) return null;

  const order = () => {
    cart.add({ id: dish.id, kind: "dish", name: dish.name, unitPaise: dish.pricePaise });
    document.getElementById("table")?.scrollIntoView({ behavior: "smooth" });
  };

  const [l1, l2] = dish.heroTitle ?? [dish.name, ""];

  return (
    <div
      className="mx-auto grid w-full max-w-[1440px] flex-1 grid-rows-[auto_1fr_auto] gap-y-4 px-5 pt-6 pb-8 sm:px-8 lg:grid-cols-[1fr_1fr] lg:grid-rows-[1fr_auto] lg:gap-x-10 lg:px-12 lg:pt-4 lg:pb-14"
      role="region"
      aria-roledescription="carousel"
      aria-label="Signature dishes"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1, 1);
        if (e.key === "ArrowLeft") go(index - 1, -1);
      }}
      onPointerDown={(e) => (pointer.current = { x: e.clientX, y: e.clientY })}
      onPointerUp={(e) => {
        const p = pointer.current;
        pointer.current = null;
        if (!p || e.pointerType === "mouse") return;
        const dx = e.clientX - p.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - p.y)) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      }}
    >
      {/* ---------- copy ---------- */}
      <div className="relative z-10 self-end lg:col-start-1 lg:row-start-1 lg:pb-2">
        <p className="eyebrow text-mustard">{site.eyebrow}</p>
        <h1 className="display mt-3 text-[clamp(3.4rem,7.2vw,8rem)]" aria-label={dish.name}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={dish.id} className="block" exit={{ opacity: 1 }}>
              <SplitLine text={l1} delay={0} />
              <SplitLine text={l2} delay={0.12} className="text-mustard" />
            </motion.span>
          </AnimatePresence>
        </h1>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={dish.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.3, duration: 0.5 } }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.2 } }}
            className="mt-4 space-y-4"
          >
            <p className="text-lg text-paper/85 sm:text-xl">
              {dish.flavor}
              <span className="ml-3 font-semibold text-paper">{formatINR(dish.pricePaise)}</span>
            </p>
            <SpiceMeter level={dish.spiceLevel} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ---------- bowl stage ---------- */}
      <div className="relative z-0 grid place-items-center lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="relative aspect-square w-[min(74vw,44svh)] sm:w-[min(60vw,48svh)] lg:w-[min(40vw,64svh)]">
          <AnimatePresence initial={false} custom={dir}>
            <motion.div
              key={dish.id}
              className="absolute inset-0"
              custom={dir}
              variants={{
                enter: (d: number) => ({ x: `${-70 * d}%`, rotate: -160 * d, opacity: 0, scale: 0.9 }),
                center: { x: "0%", rotate: 0, opacity: 1, scale: 1 },
                exit: (d: number) => ({ x: `${80 * d}%`, y: "10%", rotate: 160 * d, opacity: 0, scale: 0.9 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.9, ease }}
            >
              <DishArt spec={dish.art} seed={dish.id} src={dish.imageUrl} priority sizes="(min-width: 1024px) 42vw, 85vw" className="h-full w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]" />
            </motion.div>
          </AnimatePresence>

          <AnimatePresence mode="wait" initial={false}>
            <motion.ul key={dish.id} className="absolute inset-0" aria-label="Key ingredients">
              {dish.ingredientTags.slice(0, TAG_SPOTS.length).map((tag, i) => (
                <motion.li
                  key={tag.label}
                  className="absolute"
                  style={TAG_SPOTS[i]}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1, transition: { delay: 0.45 + i * 0.07, type: "spring", stiffness: 260, damping: 18 } }}
                  exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.2 } }}
                >
                  <span
                    className="animate-bob flex items-center gap-1.5 rounded-full bg-ink/85 py-1 pr-3 pl-1 text-[10px] font-semibold whitespace-nowrap text-paper shadow-lg ring-1 ring-paper/10 backdrop-blur-sm sm:text-xs"
                    style={{ animationDelay: `${i * -0.7}s` }}
                  >
                    <span
                      aria-hidden
                      className="h-4 w-4 rounded-full ring-1 ring-paper/30 sm:h-5 sm:w-5"
                      style={{ background: `radial-gradient(circle at 35% 30%, #fff8 0, ${tag.color} 45%, #0006 100%)` }}
                    />
                    {tag.label}
                  </span>
                </motion.li>
              ))}
            </motion.ul>
          </AnimatePresence>
        </div>
      </div>

      {/* ---------- actions ---------- */}
      <div className="relative z-10 flex flex-col gap-5 lg:col-start-1 lg:row-start-2">
        <Button size="lg" arrow onClick={order} className="w-full sm:w-auto sm:self-start">
          Order to my table
        </Button>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => go(index - 1, -1)}
            aria-label="Previous dish"
            className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-paper/30 transition-colors hover:bg-paper hover:text-ink"
          >
            <ChevronIcon dir="left" />
          </button>
          <ol className="flex items-center gap-2">
            {dishes.map((d, i) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => go(i, i > index ? 1 : -1)}
                  aria-label={`Show ${d.name}`}
                  aria-current={i === index}
                  className="grid h-6 place-items-center px-0.5"
                >
                  <span className={clsx("block h-2 rounded-full transition-all duration-500", i === index ? "w-8 bg-mustard" : "w-2 bg-paper/40")} />
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => go(index + 1, 1)}
            aria-label="Next dish"
            className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-paper/30 transition-colors hover:bg-paper hover:text-ink"
          >
            <ChevronIcon />
          </button>
          <p className="sr-only" aria-live={paused ? "polite" : "off"}>
            Dish {index + 1} of {dishes.length}: {dish.name}
          </p>
        </div>
      </div>
    </div>
  );
}
