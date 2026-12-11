import "server-only";
import { getDrinks, getMenu, getPartyBoxes, getSiteData } from "@/lib/data/queries";
import { zonedNow, zonedTimeToUtc } from "@/lib/booking/time";
import type { OrderRequest } from "@/lib/booking/schema";
import { catalogKey, priceCart, type Catalog, type CartRequestLine, type Quote } from "./pricing";
import { OrderError, orderStore, type OrderStatus, type StoredOrder } from "./store";

/** Everything orderable, keyed "kind:id", from the same cached reads the menu uses. */
export async function catalog(): Promise<Catalog> {
  const [{ items }, drinks, boxes] = await Promise.all([getMenu(), getDrinks(), getPartyBoxes()]);
  const c: Catalog = new Map();
  for (const m of items) c.set(catalogKey("dish", m.id), { name: m.name, pricePaise: m.pricePaise, available: m.isAvailable });
  for (const d of drinks) c.set(catalogKey("drink", d.id), { name: d.name, pricePaise: d.pricePaise, available: d.isAvailable });
  for (const b of boxes) c.set(catalogKey("box", b.id), { name: b.name, pricePaise: b.pricePaise, available: true });
  return c;
}

export async function quoteCart(lines: CartRequestLine[]): Promise<Quote> {
  const [c, data] = await Promise.all([catalog(), getSiteData()]);
  return priceCart(lines, c, data.pricing);
}

/** Readable names for an ITEM_UNAVAILABLE detail ("dish:mapo-tofu,drink:x"). */
export async function unavailableNames(detail: string | undefined): Promise<{ kind: string; id: string; name: string }[]> {
  const c = await catalog();
  return (detail ?? "")
    .split(",")
    .filter(Boolean)
    .map((k) => {
      const [kind, id] = k.split(":");
      return { kind, id, name: c.get(k)?.name ?? id.replace(/-/g, " ") };
    });
}

/** What a guest sees on their order-status page. */
export type PublicOrder = Pick<StoredOrder, "type" | "status" | "tableLabel" | "subtotal" | "service" | "tax" | "total" | "paymentStatus" | "createdAt" | "items"> & {
  customerFirstName: string | null;
  booking: { reference: string; date: string; time: string; guests: number } | null;
};

export function toPublicOrder(o: StoredOrder): PublicOrder {
  return {
    type: o.type,
    status: o.status,
    tableLabel: o.tableLabel,
    subtotal: o.subtotal,
    service: o.service,
    tax: o.tax,
    total: o.total,
    paymentStatus: o.paymentStatus,
    createdAt: o.createdAt,
    items: o.items,
    customerFirstName: o.customerName?.split(" ")[0] ?? null,
    booking: o.booking ? { reference: o.booking.reference, date: o.booking.date, time: o.booking.time, guests: o.booking.guests } : null,
  };
}

export async function placeOrder(req: OrderRequest) {
  const data = await getSiteData();
  if (!data.booking.takeawayEnabled) throw new OrderError("ORDERS_DISABLED");
  const quote = await quoteCart(req.lines);
  if (quote.unavailable.length) throw new OrderError("ITEM_UNAVAILABLE", quote.unavailable.map((u) => `${u.kind}:${u.id}`).join(","));
  const order = await orderStore().place(
    {
      type: req.type,
      lines: req.lines,
      customerName: req.name,
      customerPhone: `${req.countryCode} ${req.phone}`,
      tableLabel: req.type === "dine_in" ? (req.tableLabel ?? null) : null,
      notes: req.notes || null,
    },
    quote,
  );
  return { order: toPublicOrder(order), token: order.publicToken };
}

export async function getPublicOrder(token: string) {
  const o = await orderStore().findByToken(token);
  return o ? toPublicOrder(o) : null;
}

/* ------------------------------------------------------------ staff board */

export type BoardOrder = StoredOrder & {
  /** when the kitchen needs it: booking time for pre-orders, else when it was placed */
  dueAt: string;
  /** pre-order for a later day: shown in "Upcoming", not on today's columns */
  upcoming: boolean;
};

export async function boardOrders(now = new Date()): Promise<{ today: string; orders: BoardOrder[] }> {
  const { booking: config } = await getSiteData();
  const today = zonedNow(config.timezone, now).date;
  const startOfToday = zonedTimeToUtc(today, "00:00", config.timezone).toISOString();
  const rows = await orderStore().listForBoard(startOfToday);
  const orders = rows
    .filter((o) => !(o.type === "preorder" && o.booking && o.booking.date < today && o.status === "cancelled"))
    .map((o) => {
      const dueAt = o.type === "preorder" && o.booking ? zonedTimeToUtc(o.booking.date, o.booking.time, config.timezone).toISOString() : o.createdAt;
      return { ...o, dueAt, upcoming: o.type === "preorder" && !!o.booking && o.booking.date > today };
    })
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return { today, orders };
}

export function setOrderStatus(id: string, status: OrderStatus) {
  return orderStore().setStatus(id, status);
}
