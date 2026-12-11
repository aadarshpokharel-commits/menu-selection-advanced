"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { clsx } from "clsx";
import type { Category, DishArtSpec, Drink, MenuItem } from "@/data/types";
import { useCart, type CartLine } from "@/lib/cart";
import { formatINR } from "@/lib/money";
import { artFor } from "@/data/lookup";
import { photo } from "@/data/photos";
import { DishArt } from "@/components/art/DishArt";
import { QtyControl } from "@/components/cart/QtyControl";
import { CartSummary } from "@/components/cart/CartSummary";
import { DietaryIcons } from "@/components/ui/Icons";
import { SectionTitle } from "@/components/ui/Reveal";
import { WokMark } from "@/components/brand/Logo";

type FilterId = string; // a category id or "drinks"

const TABS: { id: FilterId; label: string }[] = [
  { id: "cat-wok", label: "From the Wok" },
  { id: "cat-roast", label: "From the Roast" },
  { id: "cat-dimsum", label: "Dim Sum" },
  { id: "cat-sides", label: "Sides" },
  { id: "cat-sweets", label: "Sweets" },
];

const CRAVINGS: { id: FilterId; label: string; artId?: string }[] = [
  { id: "cat-dimsum", label: "Dim Sum", artId: "red-oil-wontons" },
  { id: "cat-wok", label: "From the Wok", artId: "kung-pao-prawns" },
  { id: "cat-roast", label: "Roast", artId: "cantonese-roast-duck" },
  { id: "cat-noodles", label: "Noodles", artId: "wok-fired-chilli-noodles" },
  { id: "cat-sweets", label: "Desserts", artId: "sesame-balls" },
  { id: "drinks", label: "Drinks" },
];

const DESSERT_ADDONS = ["coconut-pudding", "sesame-balls", "mango-pancakes"];

/* ---------- the round table seen from above ---------- */

/** dish photo for a cart line: live menu data first, then bundled files (drinks use a top-down shot) */
type PhotoLookup = (line: CartLine) => string | null;
const FALLBACK_PLATE: DishArtSpec = { bowl: "white", base: "#E9D2B0", base2: "#B89A6A", piece: "slice", pieceColor: "#F4E6D0", pieceColor2: "#C9A27A", count: 5 };

function PlateOnTable({ line, src }: { line: CartLine; src: string | null }) {
  const art = artFor(line.kind, line.id);
  return (
    <div className="relative h-full w-full">
      {src ? (
        <DishArt spec={art.dish ?? FALLBACK_PLATE} src={src} sizes="(min-width: 1024px) 130px, 24vw" className="h-full w-full drop-shadow-[0_10px_12px_rgba(60,30,10,0.45)]" />
      ) : art.dish ? (
        <DishArt spec={art.dish} seed={line.id} className="h-full w-full drop-shadow-[0_10px_12px_rgba(60,30,10,0.45)]" />
      ) : (
        <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_10px_12px_rgba(60,30,10,0.45)]" aria-hidden>
          <circle cx="50" cy="50" r="40" fill="#2A1A14" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="#FFF7EA" strokeOpacity="0.8" strokeWidth="3" />
          <circle cx="50" cy="50" r="26" fill={art.drinkColor} opacity="0.85" />
          <ellipse cx="42" cy="40" rx="9" ry="4" fill="#fff" opacity="0.35" />
        </svg>
      )}
      {line.qty > 1 && (
        <span className="absolute -top-1 -right-1 grid h-6 min-w-6 place-items-center rounded-full bg-crimson px-1 text-[11px] font-bold text-paper shadow">×{line.qty}</span>
      )}
    </div>
  );
}

function TableTop({ lines, photoFor }: { lines: CartLine[]; photoFor: PhotoLookup }) {
  const shown = lines.slice(0, 8);
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[min(560px,58svh)] lg:max-w-[min(520px,42svh)]" aria-hidden>
      {/* shadow + wood */}
      <div className="absolute inset-[3%] translate-y-3 rounded-full bg-ink/25 blur-xl" />
      <div
        className="absolute inset-[3%] rounded-full shadow-[inset_0_0_0_10px_#B88A55,inset_0_0_0_12px_#8E6438]"
        style={{
          background:
            "repeating-radial-gradient(circle at 48% 52%, transparent 0 14px, rgb(120 80 40 / 0.07) 14px 15px), radial-gradient(circle at 40% 35%, #F0D7AE 0%, #DDB57C 55%, #C99A5E 100%)",
        }}
      />
      {/* lazy susan */}
      <div className="absolute inset-[33%] grid place-items-center rounded-full bg-[radial-gradient(circle_at_40%_35%,#F6E6C8,#E0C08E)] shadow-[0_6px_16px_-6px_rgb(80_40_10/0.5),inset_0_0_0_2px_#C9A06A]">
        <WokMark className="h-1/3 w-1/3 text-[#B88A55] opacity-40" />
      </div>
      {shown.length === 0 && (
        <p className="absolute inset-x-0 bottom-[16%] text-center font-hand text-2xl text-[#7A5530]">Your table is waiting…</p>
      )}
      <AnimatePresence>
        {shown.map((line, i) => {
          const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
          const r = 34;
          return (
            <motion.div
              key={line.key}
              className="absolute w-[24%]"
              style={{ left: `${50 + r * Math.cos(angle) - 12}%`, top: `${50 + r * Math.sin(angle) - 12}%` }}
              initial={{ y: -60, scale: 1.25, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.25 } }}
              transition={{ type: "spring", stiffness: 380, damping: 14, mass: 0.9 }}
            >
              <PlateOnTable line={line} src={photoFor(line)} />
            </motion.div>
          );
        })}
      </AnimatePresence>
      {lines.length > 8 && (
        <span className="absolute right-[6%] bottom-[6%] rounded-full bg-ink px-3 py-1 text-xs font-bold text-paper">+{lines.length - 8} more</span>
      )}
    </div>
  );
}

/* ---------- section ---------- */

type Row = { id: string; kind: "dish" | "drink"; name: string; description: string; pricePaise: number; available: boolean; tags: MenuItem["dietaryTags"] };

export function TableBuilder({ categories, items, drinks }: { categories: Category[]; items: MenuItem[]; drinks: Drink[] }) {
  const [filter, setFilter] = useState<FilterId>("cat-wok");
  const { lines } = useCart();

  const rows: Row[] = useMemo(() => {
    if (filter === "drinks") {
      return drinks.map((d) => ({ id: d.id, kind: "drink", name: d.name, description: d.ingredients, pricePaise: d.pricePaise, available: d.isAvailable, tags: [] }));
    }
    return items
      .filter((m) => m.categoryId === filter)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((m) => ({ id: m.id, kind: "dish", name: m.name, description: m.description, pricePaise: m.pricePaise, available: m.isAvailable, tags: m.dietaryTags }));
  }, [filter, items, drinks]);

  const filterLabel =
    filter === "drinks" ? "Drinks" : (categories.find((c) => c.id === filter)?.name ?? "");

  const photoFor = useCallback<PhotoLookup>(
    (line) =>
      line.kind === "dish"
        ? (items.find((m) => m.id === line.id)?.imageUrl ?? null)
        : line.kind === "drink"
          ? photo("drinks", `${line.id}-top`)
          : photo("boxes", `${line.id}-top`),
    [items],
  );
  const desserts = DESSERT_ADDONS.map((id) => items.find((m) => m.id === id)).filter(Boolean) as MenuItem[];

  return (
    <section id="table" className="relative bg-white py-16 lg:py-24" aria-labelledby="table-title">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:px-12">
        {/* left: table + summary (sticky on desktop) */}
        <div className="lg:sticky lg:top-[calc(var(--nav-h)+16px)] lg:self-start">
          <TableTop lines={lines} photoFor={photoFor} />
          <div className="mt-5 hidden rounded-[var(--radius-card)] bg-paper p-5 shadow-soft lg:block">
            <div className="mb-1 flex items-baseline justify-between">
              <h3 className="display text-3xl text-crimson">Your table</h3>
              <span className="text-xs text-ink/50">Saved on this device</span>
            </div>
            <CartSummary compact />
          </div>
        </div>

        {/* right: title, tabs, list */}
        <div className="min-w-0">
          <SectionTitle eyebrow="Pre-order for your booking" lines={["Set your", "own table"]} className="[&_h2]:text-crimson" />
          <p className="mt-4 max-w-md text-ink/70">
            Pick the plates you want waiting when you arrive. We fire them the moment you sit down.
          </p>

          <div role="tablist" aria-label="Menu categories" className="no-scrollbar -mx-5 mt-8 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                id={`tab-${t.id}`}
                aria-selected={filter === t.id}
                aria-controls="table-list"
                onClick={() => setFilter(t.id)}
                className={clsx(
                  "h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors",
                  filter === t.id ? "bg-crimson text-paper" : "bg-ink/5 text-ink hover:bg-ink/10",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div id="table-list" role="tabpanel" aria-label={filterLabel} className="mt-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.ul
                key={filter}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="divide-y divide-ink/10 border-y border-ink/10"
              >
                {rows.map((r) => (
                  <li key={r.id} className={clsx("flex items-center gap-4 py-4", !r.available && "opacity-50")}>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-serif text-lg leading-tight font-semibold">{r.name}</p>
                        <DietaryIcons tags={r.tags} />
                      </div>
                      <p className="mt-0.5 text-sm text-ink/60">{r.description}</p>
                    </div>
                    <p className="font-serif text-lg tabular-nums">{formatINR(r.pricePaise)}</p>
                    <QtyControl item={{ id: r.id, kind: r.kind, name: r.name, unitPaise: r.pricePaise }} disabled={!r.available} />
                  </li>
                ))}
              </motion.ul>
            </AnimatePresence>
          </div>

          {/* cravings */}
          <div className="mt-10">
            <p className="eyebrow mb-4 text-ink/60">Craving</p>
            <ul className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
              {CRAVINGS.map((c) => {
                const art = c.artId ? items.find((m) => m.id === c.artId)?.art : undefined;
                const active = filter === c.id;
                return (
                  <li key={c.id} className="shrink-0">
                    <button type="button" onClick={() => setFilter(c.id)} aria-pressed={active} className="group flex w-20 flex-col items-center gap-2">
                      <span
                        className={clsx(
                          "grid h-20 w-20 place-items-center overflow-hidden rounded-full bg-tan transition-[box-shadow,transform] duration-300 group-hover:-translate-y-1",
                          active ? "shadow-[0_0_0_3px_var(--crimson)]" : "shadow-[0_0_0_1px_rgb(20_16_15/0.08)]",
                        )}
                      >
                        {art ? (
                          <DishArt spec={art} seed={`crave-${c.id}`} src={c.artId ? items.find((m) => m.id === c.artId)?.imageUrl : null} sizes="80px" className="h-[92%] w-[92%]" />
                        ) : (
                          <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden>
                            <path d="M10 8h20c-1 10-5 14-10 14S11 18 10 8z" fill="#F4B41A" />
                            <path d="M8 6h24c-1 13-6 18-12 18S9 19 8 6zM20 24v9M14 34h12" stroke="#14100F" strokeWidth="2" fill="none" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span className={clsx("text-center text-xs font-semibold", active ? "text-crimson" : "text-ink/70")}>{c.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* dessert add-on strip */}
          <div className="mt-8 rounded-[var(--radius-card)] bg-maroon p-5 text-paper sm:p-6">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <p className="display text-2xl text-mustard sm:text-3xl">Save room for sweets</p>
              <p className="hidden text-xs text-paper/60 sm:block">Quick add</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 2xl:grid-cols-3">
              {desserts.map((d) => (
                <li key={d.id} className="flex items-center gap-3 rounded-2xl bg-paper/[0.06] p-2.5 pr-3">
                  <DishArt spec={d.art} seed={`addon-${d.id}`} src={d.imageUrl} sizes="48px" className="h-12 w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{d.name}</p>
                    <p className="text-xs text-paper/60 tabular-nums">{formatINR(d.pricePaise)}</p>
                  </div>
                  <QtyControl item={{ id: d.id, kind: "dish", name: d.name, unitPaise: d.pricePaise }} size="sm" tone="dark" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
