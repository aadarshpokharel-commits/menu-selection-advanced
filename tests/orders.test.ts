import { beforeEach, describe, expect, it, vi } from "vitest";
import { catalogKey, minimumPreorder, priceCart, type Catalog } from "@/lib/orders/pricing";
import { cartLinesSchema, orderRequestSchema } from "@/lib/booking/schema";

const catalog: Catalog = new Map([
  [catalogKey("dish", "red-oil-wontons"), { name: "Red Oil Wontons", pricePaise: 44500, available: true }],
  [catalogKey("dish", "mapo-tofu"), { name: "Mapo Tofu", pricePaise: 39500, available: false }],
  [catalogKey("drink", "yuzu-sunset"), { name: "Yuzu Sunset", pricePaise: 62500, available: true }],
  [catalogKey("box", "wok-box"), { name: "Wok Box", pricePaise: 165000, available: true }],
]);
const gstOnly = { gstPercent: 5, serviceChargeEnabled: false, serviceChargePercent: 10 };

describe("server-side cart pricing", () => {
  it("uses catalogue prices and merges duplicate lines", () => {
    const q = priceCart(
      [
        { kind: "dish", id: "red-oil-wontons", qty: 2 },
        { kind: "drink", id: "yuzu-sunset", qty: 1 },
        { kind: "dish", id: "red-oil-wontons", qty: 1 },
      ],
      catalog,
      gstOnly,
    );
    expect(q.lines).toHaveLength(2);
    expect(q.lines.find((l) => l.id === "red-oil-wontons")).toMatchObject({ qty: 3, unitPaise: 44500, linePaise: 133500 });
    expect(q.totals).toEqual({ subtotal: 196000, service: 0, tax: 9800, total: 205800 });
  });

  it("applies service charge before GST, rounding like the database", () => {
    const q = priceCart([{ kind: "dish", id: "red-oil-wontons", qty: 1 }], catalog, { gstPercent: 5, serviceChargeEnabled: true, serviceChargePercent: 7.5 });
    // service = round(44500 × 7.5%) = 3338 ; GST = round((44500 + 3338) × 5%) = 2392
    expect(q.totals).toEqual({ subtotal: 44500, service: 3338, tax: 2392, total: 50230 });
  });

  it("caps merged quantities at 20", () => {
    const q = priceCart(
      [
        { kind: "box", id: "wok-box", qty: 15 },
        { kind: "box", id: "wok-box", qty: 15 },
      ],
      catalog,
      gstOnly,
    );
    expect(q.lines[0].qty).toBe(20);
  });

  it("reports sold-out and unknown items instead of pricing them", () => {
    const q = priceCart(
      [
        { kind: "dish", id: "mapo-tofu", qty: 1 },
        { kind: "dish", id: "made-up", qty: 1 },
        { kind: "box", id: "wok-box", qty: 1 },
      ],
      catalog,
      gstOnly,
    );
    expect(q.unavailable).toEqual([
      { kind: "dish", id: "made-up", name: null },
      { kind: "dish", id: "mapo-tofu", name: "Mapo Tofu" },
    ]);
    expect(q.totals.subtotal).toBe(165000);
  });

  it("only asks large parties for a minimum pre-order", () => {
    const rules = { largePartyFrom: 8, minimumPreorderPerGuestPaise: 60000 };
    expect(minimumPreorder(7, rules)).toBe(0);
    expect(minimumPreorder(8, rules)).toBe(480000);
  });
});

describe("cart and order validation", () => {
  it("accepts ids and quantities only; price fields are dropped", () => {
    const r = cartLinesSchema.safeParse([{ kind: "dish", id: "red-oil-wontons", qty: 2, unitPaise: 1 }]);
    expect(r.success && r.data[0]).toEqual({ kind: "dish", id: "red-oil-wontons", qty: 2 });
  });
  it("rejects bad carts", () => {
    expect(cartLinesSchema.safeParse([]).success).toBe(false);
    expect(cartLinesSchema.safeParse([{ kind: "dish", id: "x", qty: 21 }]).success).toBe(false);
    expect(cartLinesSchema.safeParse([{ kind: "dish", id: "DROP TABLE", qty: 1 }]).success).toBe(false);
  });
  it("needs a table number for orders at the table", () => {
    const base = { type: "dine_in", name: "Asha", countryCode: "+91", phone: "9876543210", lines: [{ kind: "dish", id: "red-oil-wontons", qty: 1 }] };
    expect(orderRequestSchema.safeParse(base).success).toBe(false);
    expect(orderRequestSchema.safeParse({ ...base, tableLabel: "12" }).success).toBe(true);
  });
});

describe("in-memory booking + pre-order store", () => {
  beforeEach(() => {
    vi.resetModules();
    const g = globalThis as { __wokBookings?: unknown; __wokOrders?: unknown };
    delete g.__wokBookings;
    delete g.__wokOrders;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  });

  const guest = { date: "2026-12-12", time: "19:30", name: "Party", phone: "+91 9999999999", email: null, occasion: null, seating: null, notes: null };

  it("refuses a too-small pre-order without leaving a booking behind", async () => {
    const { bookingStore } = await import("@/lib/booking/store");
    const store = bookingStore();
    const quote = priceCart([{ kind: "dish", id: "red-oil-wontons", qty: 1 }], catalog, gstOnly);
    await expect(store.create({ ...guest, guests: 8 }, 24, { lines: [], quote, minimumSubtotal: 480000 })).rejects.toMatchObject({ code: "PREORDER_TOO_SMALL" });
    expect(await store.coversByTime(guest.date)).toEqual({});
  });

  it("links the pre-order to the booking and cancels it with the booking", async () => {
    const { bookingStore } = await import("@/lib/booking/store");
    const { memoryOrderState } = await import("@/lib/orders/store");
    const store = bookingStore();
    const quote = priceCart([{ kind: "box", id: "wok-box", qty: 3 }], catalog, gstOnly);
    const b = await store.create({ ...guest, guests: 8 }, 24, { lines: [], quote, minimumSubtotal: 480000 });
    expect(b.preorder).not.toBeNull();
    expect(b.preorderTotal).toBe(quote.totals.total);
    const order = memoryOrderState().orders.find((o) => o.publicToken === b.preorder!.orderToken)!;
    expect(order).toMatchObject({ type: "preorder", status: "new", total: quote.totals.total, booking: { reference: b.reference } });
    await store.cancel(b.manageToken);
    expect(memoryOrderState().orders[0].status).toBe("cancelled");
  });

  it("moves orders only along the kitchen flow", async () => {
    const { orderStore } = await import("@/lib/orders/store");
    const store = orderStore();
    const quote = priceCart([{ kind: "dish", id: "red-oil-wontons", qty: 1 }], catalog, gstOnly);
    const o = await store.place({ type: "takeaway", lines: [], customerName: "Asha", customerPhone: "+91 1", tableLabel: null, notes: null }, quote);
    await expect(store.setStatus(o.id, "ready")).rejects.toMatchObject({ code: "BAD_TRANSITION" });
    await store.setStatus(o.id, "preparing");
    await store.setStatus(o.id, "ready");
    await expect(store.setStatus(o.id, "completed")).resolves.toMatchObject({ status: "completed" });
    await expect(store.setStatus(o.id, "cancelled")).rejects.toMatchObject({ code: "BAD_TRANSITION" });
  });
});
