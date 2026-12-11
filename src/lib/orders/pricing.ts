import { computeTotals, type Totals } from "@/lib/money";
import type { Pricing } from "@/lib/data/types";

/**
 * Cart pricing, mirroring the database's price_cart + place_order functions.
 * Used to quote a cart before checkout and by the local in-memory store; with
 * Supabase the database re-prices inside the transaction and is the authority.
 */

export type ItemKind = "dish" | "drink" | "box";
export type CartRequestLine = { kind: ItemKind; id: string; qty: number };
export type CatalogEntry = { name: string; pricePaise: number; available: boolean };
export type Catalog = Map<string, CatalogEntry>; // key "kind:id"
export type PricedLine = { kind: ItemKind; id: string; name: string; unitPaise: number; qty: number; linePaise: number };
export type Quote = { lines: PricedLine[]; totals: Totals; unavailable: { kind: ItemKind; id: string; name: string | null }[] };

export const catalogKey = (kind: ItemKind, id: string) => `${kind}:${id}`;

export function priceCart(request: CartRequestLine[], catalog: Catalog, pricing: Pricing): Quote {
  const merged = new Map<string, CartRequestLine>();
  for (const l of request) {
    const k = catalogKey(l.kind, l.id);
    const prev = merged.get(k);
    merged.set(k, { ...l, qty: Math.min(20, (prev?.qty ?? 0) + l.qty) });
  }
  const lines: PricedLine[] = [];
  const unavailable: Quote["unavailable"] = [];
  for (const [k, l] of [...merged].sort(([a], [b]) => a.localeCompare(b))) {
    const item = catalog.get(k);
    if (!item || !item.available) {
      unavailable.push({ kind: l.kind, id: l.id, name: item?.name ?? null });
      continue;
    }
    lines.push({ kind: l.kind, id: l.id, name: item.name, unitPaise: item.pricePaise, qty: l.qty, linePaise: item.pricePaise * l.qty });
  }
  const subtotal = lines.reduce((n, l) => n + l.linePaise, 0);
  return { lines, totals: computeTotals(subtotal, pricing), unavailable };
}

/** Large parties must pre-order at least this much (0 = no rule for this party size). */
export function minimumPreorder(guests: number, rules: { largePartyFrom: number; minimumPreorderPerGuestPaise: number }) {
  return guests >= rules.largePartyFrom ? guests * rules.minimumPreorderPerGuestPaise : 0;
}
