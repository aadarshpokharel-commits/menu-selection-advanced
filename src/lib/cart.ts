"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny cart store persisted to localStorage. Prices here are for display only:
 * checkout sends ids + quantities and the server prices them from the database.
 */

export type CartKind = "dish" | "drink" | "box";
export type CartLine = { key: string; id: string; kind: CartKind; name: string; unitPaise: number; qty: number };
export type CartInput = Omit<CartLine, "key" | "qty">;

export type CartView = "summary" | "checkout";
type State = { lines: CartLine[]; open: boolean; view: CartView; lastAdded: string | null; bump: number };

const STORAGE_KEY = "wok:cart:v1";
const MAX_QTY = 20;
const EMPTY: State = { lines: [], open: false, view: "summary", lastAdded: null, bump: 0 };

let state: State = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function load() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const lines = JSON.parse(raw) as CartLine[];
      if (Array.isArray(lines)) state = { ...state, lines: lines.filter((l) => l && l.qty > 0) };
    }
  } catch {}
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY) return;
    try {
      state = { ...state, lines: e.newValue ? (JSON.parse(e.newValue) as CartLine[]) : [] };
      emit();
    } catch {}
  });
}

function emit() {
  listeners.forEach((l) => l());
}

function set(next: Partial<State>, persist = false) {
  state = { ...state, ...next };
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.lines));
    } catch {}
  }
  emit();
}

function subscribe(cb: () => void) {
  load();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

const keyOf = (kind: CartKind, id: string) => `${kind}:${id}`;

export const cart = {
  add(item: CartInput, qty = 1) {
    const key = keyOf(item.kind, item.id);
    const existing = state.lines.find((l) => l.key === key);
    const lines = existing
      ? state.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l))
      : [...state.lines, { ...item, key, qty }];
    set({ lines, lastAdded: key, bump: state.bump + 1 }, true);
  },
  setQty(kind: CartKind, id: string, qty: number) {
    const key = keyOf(kind, id);
    const lines =
      qty <= 0
        ? state.lines.filter((l) => l.key !== key)
        : state.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, qty) } : l));
    set({ lines }, true);
  },
  clear() {
    set({ lines: [] }, true);
  },
  open(view: CartView = "summary") {
    set({ open: true, view });
  },
  view(view: CartView) {
    set({ view });
  },
  close() {
    set({ open: false });
  },
};

export function useCart() {
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  const count = s.lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = s.lines.reduce((n, l) => n + l.qty * l.unitPaise, 0);
  const qtyOf = (kind: CartKind, id: string) => s.lines.find((l) => l.key === keyOf(kind, id))?.qty ?? 0;
  return { ...s, count, subtotal, qtyOf };
}
