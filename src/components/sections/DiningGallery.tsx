"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { clsx } from "clsx";
import type { GalleryItem, PartyBox } from "@/data/types";
import { PhotoArt } from "@/components/art/PhotoArt";
import { SectionTitle, Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import { cart, useCart } from "@/lib/cart";
import { formatINR } from "@/lib/money";

const GROUPS = ["Food & Drinks", "Celebrations", "Tea Pairings"] as const;

function PartyCard({ box }: { box: PartyBox }) {
  const { qtyOf } = useCart();
  const qty = qtyOf("box", box.id);
  return (
    <li className="flex w-[78vw] max-w-[340px] shrink-0 snap-start flex-col overflow-hidden rounded-[var(--radius-card)] bg-paper shadow-soft sm:w-auto sm:max-w-none">
      <PhotoArt spec={box.art} seed={box.id} src={box.imageUrl} className="aspect-[4/3]" label={`${box.name} illustration`} />
      <div className="flex flex-1 flex-col p-5">
        <p className="eyebrow text-crimson">Serves {box.serves}</p>
        <h3 className="display mt-1 text-3xl">{box.name}</h3>
        <p className="mt-2 flex-1 text-sm text-ink/65">{box.description}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="font-serif text-2xl tabular-nums">{formatINR(box.pricePaise)}</p>
          <Button size="sm" arrow onClick={() => cart.add({ id: box.id, kind: "box", name: box.name, unitPaise: box.pricePaise })}>
            {qty > 0 ? `Added ×${qty}` : "Add to my booking"}
          </Button>
        </div>
      </div>
    </li>
  );
}

/** 7b: accordion strips on desktop, swipeable cards on mobile, then party boxes. */
export function DiningGallery({ items, boxes }: { items: GalleryItem[]; boxes: PartyBox[] }) {
  const [active, setActive] = useState(0);
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("Food & Drinks");
  const mobileItems = items.filter((i) => i.group === group);

  return (
    <section id="gallery" aria-labelledby="gallery-title" className="bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <SectionTitle lines={["Dining at", "the Wok"]} />
          <Reveal delay={0.1}>
            <p className="max-w-sm text-ink/65 lg:text-right">
              A concise kitchen menu: honest plates built around local ingredients and careful fire.
            </p>
          </Reveal>
        </div>

        {/* desktop accordion */}
        <ul className="mt-12 hidden h-[560px] gap-3 lg:flex" aria-label="Gallery">
          {items.map((item, i) => {
            const open = i === active;
            return (
              <li
                key={item.id}
                className="relative min-w-0 overflow-hidden rounded-[22px] transition-[flex-grow] duration-700 ease-[var(--ease-smooth)]"
                style={{ flexGrow: open ? 5 : 1, flexBasis: 0 }}
                onMouseEnter={() => setActive(i)}
              >
                <button
                  type="button"
                  className="absolute inset-0 text-left"
                  onClick={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  aria-expanded={open}
                  aria-label={`${item.title}: ${item.caption}`}
                >
                  <PhotoArt spec={item.art} seed={item.id} src={item.imageUrl} sizes="(min-width: 1024px) 40vw, 90vw" className="absolute inset-0" />
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-transparent" />
                  <span
                    aria-hidden
                    className={clsx(
                      "display absolute bottom-6 left-1/2 origin-center -translate-x-1/2 -rotate-90 text-2xl whitespace-nowrap text-paper/90 transition-opacity duration-300",
                      open ? "opacity-0" : "opacity-100",
                    )}
                    style={{ bottom: "40%" }}
                  >
                    {item.title}
                  </span>
                  <AnimatePresence>
                    {open && (
                      <motion.span
                        className="absolute inset-x-6 bottom-6 block text-paper"
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0, transition: { delay: 0.35, duration: 0.5 } }}
                        exit={{ opacity: 0, transition: { duration: 0.15 } }}
                      >
                        <span className="eyebrow block text-mustard">{item.group}</span>
                        <span className="display mt-2 block text-5xl">{item.title}</span>
                        <span className="mt-2 block max-w-sm text-paper/80">{item.caption}</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </li>
            );
          })}
        </ul>

        {/* mobile swipe cards */}
        <div className="mt-10 lg:hidden">
          <div role="tablist" aria-label="Gallery categories" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
            {GROUPS.map((g) => (
              <button
                key={g}
                role="tab"
                type="button"
                aria-selected={group === g}
                onClick={() => setGroup(g)}
                className={clsx("h-9 shrink-0 rounded-full px-4 text-sm font-semibold", group === g ? "bg-crimson text-paper" : "bg-ink/5")}
              >
                {g}
              </button>
            ))}
          </div>
          <ul className="no-scrollbar -mx-5 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2">
            {mobileItems.map((item, i) => (
              <li key={item.id} className={clsx("relative h-[58svh] max-h-[460px] w-[72vw] max-w-[320px] shrink-0 snap-start overflow-hidden rounded-[22px]", i % 2 ? "rotate-1" : "-rotate-1")}>
                <PhotoArt spec={item.art} seed={`m-${item.id}`} src={item.imageUrl} sizes="85vw" className="absolute inset-0" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
                <div className="absolute inset-x-5 bottom-5 text-paper">
                  <p className="eyebrow text-mustard">{item.group}</p>
                  <p className="display mt-1 text-4xl">{item.title}</p>
                  <p className="mt-1 text-sm text-paper/80">{item.caption}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* party boxes */}
        <div className="mt-16">
          <div className="flex items-end justify-between gap-4">
            <h3 className="display text-4xl text-crimson sm:text-5xl">Party menus</h3>
            <p className="hidden max-w-xs text-right text-sm text-ink/60 sm:block">Boxes for the whole table, ready when you arrive.</p>
          </div>
          <ul className="no-scrollbar -mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0">
            {boxes.map((b) => (
              <PartyCard key={b.id} box={b} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
