"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import type { DietaryTag, PhotoArtSpec } from "@/data/types";
import { useSiteData } from "@/components/providers/SiteData";
import { formatINR } from "@/lib/money";
import { PhotoArt } from "@/components/art/PhotoArt";
import { QtyControl } from "@/components/cart/QtyControl";
import { ChevronIcon, DietaryIcons } from "@/components/ui/Icons";
import { SectionTitle } from "@/components/ui/Reveal";

export type BookRow = { id: string; kind: "dish" | "drink"; name: string; description: string; pricePaise: number; tags: DietaryTag[]; available: boolean };
export type BookSpread = {
  id: string;
  tab: string;
  title: string;
  stamp: string;
  line: string;
  art: PhotoArtSpec;
  image?: string | null;
  rows: BookRow[];
  welcome?: boolean;
};

const FLIP_MS = 600;

/* ---------------- pages ---------------- */

function Stamp({ text }: { text: string }) {
  return (
    <span
      aria-hidden
      className="grid h-14 w-14 rotate-[-4deg] place-items-center rounded-md border-2 border-crimson/90 bg-crimson/85 font-serif text-lg leading-none font-bold text-paper shadow-md [writing-mode:vertical-rl]"
    >
      {text}
    </span>
  );
}

function PhotoPage({ s, compact }: { s: BookSpread; compact?: boolean }) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <PhotoArt spec={s.art} seed={`book-${s.id}`} src={s.image} sizes="(min-width: 1024px) 35vw, 90vw" className="absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
      <div className="absolute top-5 right-5">
        <Stamp text={s.stamp} />
      </div>
      <div className={clsx("absolute inset-x-6 text-paper", compact ? "bottom-4" : "bottom-8")}>
        <p className={clsx("font-hand leading-none", compact ? "text-5xl" : "text-6xl xl:text-7xl")}>{s.title}</p>
        {!compact && <p className="mt-2 max-w-xs text-sm text-paper/80">{s.line}</p>}
      </div>
    </div>
  );
}

function ListPage({ s, pageNo }: { s: BookSpread; pageNo: number }) {
  const { site } = useSiteData();
  return (
    <div className="paper-texture relative flex h-full w-full flex-col overflow-hidden px-6 pt-7 pb-10 text-ink sm:px-9">
      <p className="font-serif text-xs tracking-[0.25em] text-crimson uppercase [font-variant:small-caps]">{site.brandName} · {s.tab}</p>
      <h3 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">{s.welcome ? `Welcome to ${site.brandName}` : s.title}</h3>
      <div aria-hidden className="mt-3 h-px w-16 bg-crimson/60" />

      {s.welcome ? (
        <div className="mt-5 space-y-4 font-serif text-[15px] leading-relaxed text-ink/80">
          <p>{site.description}</p>
          <p>Plates arrive as they leave the wok. Share everything; order a little, then a little more.</p>
          <div>
            <p className="font-sans text-xs font-bold tracking-widest text-ink/50 uppercase">Key</p>
            <ul className="mt-2 grid grid-cols-2 gap-2 font-sans text-xs">
              {(
                [
                  ["v", "Vegetarian"],
                  ["vg", "Vegan"],
                  ["gf", "Gluten free"],
                  ["nuts", "Contains nuts"],
                  ["spicy", "Spicy"],
                ] as [DietaryTag, string][]
              ).map(([t, l]) => (
                <li key={t} className="flex items-center gap-2">
                  <DietaryIcons tags={[t]} /> {l}
                </li>
              ))}
            </ul>
          </div>
          <div className="font-sans text-xs text-ink/60">
            {site.hours.map((h) => (
              <p key={h.days}>
                <span className="font-semibold text-ink/80">{h.days}</span> · {h.lunch} · {h.dinner}
              </p>
            ))}
          </div>
        </div>
      ) : (
        <ul className="no-scrollbar mt-4 min-h-0 flex-1 space-y-3.5 overflow-y-auto pr-1">
          {s.rows.map((r) => (
            <li key={r.id} className={clsx("flex items-start gap-3", !r.available && "opacity-50")}>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 font-serif">
                  <span className="text-[17px] leading-tight font-semibold">{r.name}</span>
                  <DietaryIcons tags={r.tags} className="translate-y-0.5" />
                  <span aria-hidden className="min-w-4 flex-1 -translate-y-1 border-b-2 border-dotted border-ink/25" />
                  <span className="text-[17px] tabular-nums">{formatINR(r.pricePaise)}</span>
                </div>
                <p className="mt-0.5 text-[13px] leading-snug text-ink/60">{r.description}</p>
              </div>
              <QtyControl item={{ id: r.id, kind: r.kind, name: r.name, unitPaise: r.pricePaise }} size="sm" disabled={!r.available} />
            </li>
          ))}
        </ul>
      )}
      <span className="absolute right-6 bottom-4 font-serif text-xs text-ink/40 italic">{pageNo}</span>
      {/* page-curl corner */}
      <span aria-hidden className="absolute right-0 bottom-0 h-8 w-8 bg-[linear-gradient(135deg,transparent_50%,#E6D6B8_50%,#F8EEDC_70%)] shadow-[-3px_-3px_6px_-2px_rgb(0_0_0/0.15)]" />
    </div>
  );
}

/* ---------------- book ---------------- */

type Flip = { to: number; dir: 1 | -1 } | null;

export function MenuBook({ spreads }: { spreads: BookSpread[] }) {
  const [cur, setCur] = useState(0);
  const [flip, setFlip] = useState<Flip>(null);
  const pointer = useRef<number | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const goTo = (to: number) => {
    if (flip || to === cur || to < 0 || to >= spreads.length) return;
    const dir = to > cur ? 1 : -1;
    setFlip({ to, dir });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = window.setTimeout(() => {
      setCur(to);
      setFlip(null);
    }, reduce ? 0 : FLIP_MS);
  };

  const A = spreads[cur];
  const B = flip ? spreads[flip.to] : A;
  const pn = (i: number) => i * 2 + 1;

  // Desktop base layer under the turning leaf
  const baseLeft: ReactNode = flip?.dir === -1 ? <PhotoPage s={B} /> : <PhotoPage s={A} />;
  const baseRight: ReactNode = flip?.dir === 1 ? <ListPage s={B} pageNo={pn(flip.to) + 1} /> : <ListPage s={A} pageNo={pn(cur) + 1} />;

  const controls = (
    <div className="mt-6 flex items-center justify-center gap-4">
      <button
        type="button"
        onClick={() => goTo(cur - 1)}
        disabled={cur === 0}
        aria-label="Previous page"
        className="grid h-12 w-12 place-items-center rounded-full bg-ink text-paper transition-opacity hover:bg-crimson disabled:opacity-25"
      >
        <ChevronIcon dir="left" />
      </button>
      <p className="min-w-28 text-center text-sm font-semibold text-ink/60" aria-live="polite">
        {(flip ? B : A).tab} · {(flip ? flip.to : cur) + 1}/{spreads.length}
      </p>
      <button
        type="button"
        onClick={() => goTo(cur + 1)}
        disabled={cur === spreads.length - 1}
        aria-label="Next page"
        className="grid h-12 w-12 place-items-center rounded-full bg-ink text-paper transition-opacity hover:bg-crimson disabled:opacity-25"
      >
        <ChevronIcon />
      </button>
    </div>
  );

  return (
    <section id="menu" aria-labelledby="menu-title" className="overflow-hidden bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <SectionTitle eyebrow="The Menu" lines={["Open", "the book"]} className="text-center [&_h2]:mx-auto" />
        <p className="mx-auto mt-4 max-w-md text-center text-ink/60">Turn the pages, or drag them. Tap + to put a dish on your table.</p>

        <div
          className="mx-auto mt-10 max-w-[1180px] touch-pan-y md:max-w-[min(1180px,calc((100svh-260px)*2/1.3))] outline-none select-none focus-visible:ring-4 focus-visible:ring-mustard/60"
          tabIndex={0}
          role="group"
          aria-roledescription="book"
          aria-label="Menu book. Use left and right arrow keys to turn pages."
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") goTo(cur + 1);
            if (e.key === "ArrowLeft") goTo(cur - 1);
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            pointer.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (pointer.current == null) return;
            const dx = e.clientX - pointer.current;
            pointer.current = null;
            if (dx < -50) goTo(cur + 1);
            if (dx > 50) goTo(cur - 1);
          }}
        >
          {/* ---------- desktop: open spread ---------- */}
          <div className="relative hidden aspect-[2/1.3] md:block" style={{ perspective: "2400px" }}>
            <div aria-hidden className="absolute -inset-3 translate-y-4 rounded-[18px] bg-ink/20 blur-2xl" />
            <div className="absolute -inset-2 rounded-[14px] bg-[#5A1A12] shadow-xl" />
            <div className="absolute inset-0 grid grid-cols-2 overflow-hidden rounded-[6px]">
              <div className="relative">{baseLeft}</div>
              <div className="relative">{baseRight}</div>
            </div>

            {flip && (
              <motion.div
                key={`${cur}-${flip.to}`}
                className={clsx("absolute top-0 bottom-0 w-1/2", flip.dir === 1 ? "left-1/2 origin-left" : "left-0 origin-right")}
                style={{ transformStyle: "preserve-3d" }}
                initial={{ rotateY: 0 }}
                animate={{ rotateY: flip.dir === 1 ? -180 : 180 }}
                transition={{ duration: FLIP_MS / 1000, ease: [0.45, 0.05, 0.25, 1] }}
              >
                <div className="absolute inset-0 overflow-hidden shadow-2xl [backface-visibility:hidden]">
                  {flip.dir === 1 ? <ListPage s={A} pageNo={pn(cur) + 1} /> : <PhotoPage s={A} />}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-ink/10 to-transparent" />
                </div>
                <div className="absolute inset-0 overflow-hidden [backface-visibility:hidden] [transform:rotateY(180deg)]">
                  {flip.dir === 1 ? <PhotoPage s={B} /> : <ListPage s={B} pageNo={pn(flip.to) + 1} />}
                </div>
              </motion.div>
            )}

            {/* spine */}
            <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-24 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgb(0_0_0/0.18)_45%,rgb(0_0_0/0.32)_50%,rgb(0_0_0/0.12)_55%,transparent)]" />
          </div>

          {/* ---------- mobile: single page ---------- */}
          <div className="relative h-[74svh] max-h-[680px] md:hidden" style={{ perspective: "1600px" }}>
            <div className="absolute -inset-1.5 rounded-[12px] bg-[#5A1A12]" />
            <MobilePage s={flip?.dir === 1 ? B : A} pageNo={(flip?.dir === 1 ? flip.to : cur) + 1} />
            {flip && (
              <motion.div
                key={`m-${cur}-${flip.to}`}
                className="absolute inset-0 origin-left overflow-hidden rounded-[6px] shadow-2xl"
                initial={flip.dir === 1 ? { rotateY: 0, opacity: 1 } : { rotateY: -110, opacity: 0.4 }}
                animate={flip.dir === 1 ? { rotateY: -110, opacity: 0.4 } : { rotateY: 0, opacity: 1 }}
                transition={{ duration: FLIP_MS / 1000, ease: [0.45, 0.05, 0.25, 1] }}
              >
                <MobilePage s={flip.dir === 1 ? A : B} pageNo={(flip.dir === 1 ? cur : flip.to) + 1} />
              </motion.div>
            )}
          </div>
        </div>

        {controls}

        {/* bookmark tabs */}
        <ul className="no-scrollbar mx-auto mt-6 flex max-w-[1180px] gap-1.5 overflow-x-auto px-1 pb-2 md:justify-center" aria-label="Menu sections">
          {spreads.map((s, i) => {
            const on = (flip ? flip.to : cur) === i;
            return (
              <li key={s.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={on ? "page" : undefined}
                  className={clsx(
                    "flex h-11 items-center gap-2 rounded-b-xl px-4 text-sm font-semibold transition-[background-color,transform] duration-300",
                    on ? "translate-y-1 bg-mustard text-ink" : "bg-ink/5 text-ink/70 hover:bg-ink/10",
                  )}
                >
                  <span className="text-xs opacity-60 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  {s.tab}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function MobilePage({ s, pageNo }: { s: BookSpread; pageNo: number }) {
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden rounded-[6px]">
      <div className="relative h-[34%] shrink-0">
        <PhotoPage s={s} compact />
      </div>
      <div className="relative min-h-0 flex-1">
        <ListPage s={s} pageNo={pageNo} />
      </div>
    </div>
  );
}
