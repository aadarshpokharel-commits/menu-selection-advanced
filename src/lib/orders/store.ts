import "server-only";
import { adminSupabase } from "@/lib/supabase/admin";
import type { CartRequestLine, ItemKind, Quote } from "./pricing";

export type OrderType = "preorder" | "dine_in" | "takeaway";
export type OrderStatus = "new" | "preparing" | "ready" | "completed" | "cancelled";
export const ORDER_FLOW: Record<OrderStatus, OrderStatus[]> = {
  new: ["preparing", "cancelled"],
  preparing: ["ready", "new", "cancelled"],
  ready: ["completed", "preparing", "cancelled"],
  completed: ["ready"],
  cancelled: [],
};

export type OrderItem = { kind: ItemKind; id: string; name: string; unitPaise: number; qty: number };
export type StoredOrder = {
  id: string;
  publicToken: string;
  type: OrderType;
  status: OrderStatus;
  customerName: string | null;
  customerPhone: string | null;
  tableLabel: string | null;
  notes: string | null;
  subtotal: number;
  service: number;
  tax: number;
  total: number;
  paymentStatus: string;
  createdAt: string;
  items: OrderItem[];
  booking: { id: string; reference: string; date: string; time: string; guests: number; name: string; status: string } | null;
};

export class OrderError extends Error {
  constructor(
    public code: "ITEM_UNAVAILABLE" | "BAD_CART" | "ORDERS_DISABLED" | "PREORDER_TOO_SMALL" | "NOT_FOUND" | "BAD_TRANSITION" | "UNAVAILABLE",
    public detail?: string,
  ) {
    super(code);
  }
}

export type NewOrder = {
  type: Exclude<OrderType, "preorder">;
  lines: CartRequestLine[];
  customerName: string;
  customerPhone: string;
  tableLabel: string | null;
  notes: string | null;
};

export interface OrderStore {
  /** quote: the server-side price (used as-is by the memory store; Supabase re-prices in SQL) */
  place(order: NewOrder, quote: Quote): Promise<StoredOrder>;
  findByToken(publicToken: string): Promise<StoredOrder | null>;
  /** open orders plus anything created since `since` (ISO instant) */
  listForBoard(since: string): Promise<StoredOrder[]>;
  setStatus(id: string, status: OrderStatus): Promise<StoredOrder>;
}

/* -------------------------------------------------------------- supabase */

const ORDER_COLUMNS =
  "id, public_token, type, status, customer_name, customer_phone, table_label, notes, subtotal_paise, service_charge_paise, tax_paise, total_paise, payment_status, created_at, " +
  "order_items (item_kind, item_slug, name_snapshot, price_snapshot_paise, quantity), " +
  "bookings (id, reference, booking_date, booking_time, guests, name, status)";

type OrderRow = {
  id: string;
  public_token: string;
  type: OrderType;
  status: OrderStatus;
  customer_name: string | null;
  customer_phone: string | null;
  table_label: string | null;
  notes: string | null;
  subtotal_paise: number;
  service_charge_paise: number;
  tax_paise: number;
  total_paise: number;
  payment_status: string;
  created_at: string;
  order_items: { item_kind: ItemKind; item_slug: string; name_snapshot: string; price_snapshot_paise: number; quantity: number }[];
  bookings: { id: string; reference: string; booking_date: string; booking_time: string; guests: number; name: string; status: string } | null;
};

const fromRow = (r: OrderRow): StoredOrder => ({
  id: r.id,
  publicToken: r.public_token,
  type: r.type,
  status: r.status,
  customerName: r.customer_name,
  customerPhone: r.customer_phone,
  tableLabel: r.table_label,
  notes: r.notes,
  subtotal: r.subtotal_paise,
  service: r.service_charge_paise,
  tax: r.tax_paise,
  total: r.total_paise,
  paymentStatus: r.payment_status,
  createdAt: r.created_at,
  items: r.order_items.map((i) => ({ kind: i.item_kind, id: i.item_slug, name: i.name_snapshot, unitPaise: i.price_snapshot_paise, qty: i.quantity })),
  booking: r.bookings
    ? { id: r.bookings.id, reference: r.bookings.reference, date: r.bookings.booking_date, time: r.bookings.booking_time.slice(0, 5), guests: r.bookings.guests, name: r.bookings.name, status: r.bookings.status }
    : null,
});

/** Map a database error to an OrderError where it's one of ours. */
export function orderDbError(error: { message: string; details?: string | null }): never {
  for (const code of ["ITEM_UNAVAILABLE", "BAD_CART", "ORDERS_DISABLED", "PREORDER_TOO_SMALL"] as const)
    if (error.message.includes(code)) throw new OrderError(code, error.details ?? undefined);
  if (error.message.includes("Order status cannot change")) throw new OrderError("BAD_TRANSITION");
  throw new Error(`Order database error: ${error.message}`);
}

function supabaseOrders(): OrderStore | null {
  const db = adminSupabase();
  if (!db) return null;
  const byId = async (column: "id" | "public_token", value: string) => {
    const { data, error } = await db.from("orders").select(ORDER_COLUMNS).eq(column, value).maybeSingle();
    if (error) orderDbError(error);
    return data ? fromRow(data as unknown as OrderRow) : null;
  };
  return {
    async place(o) {
      const { data, error } = await db.rpc("place_order", {
        p_type: o.type,
        p_lines: o.lines,
        p_booking_id: null,
        p_customer_name: o.customerName,
        p_customer_phone: o.customerPhone,
        p_table_label: o.tableLabel ?? "",
        p_notes: o.notes ?? "",
      });
      if (error) orderDbError(error);
      return (await byId("id", (data as { id: string }[])[0].id))!;
    },
    findByToken: (token) => byId("public_token", token),
    async listForBoard(since) {
      const { data, error } = await db
        .from("orders")
        .select(ORDER_COLUMNS)
        .or(`status.in.(new,preparing,ready),created_at.gte.${since}`)
        .order("created_at", { ascending: true })
        .limit(300);
      if (error) orderDbError(error);
      return (data as unknown as OrderRow[]).map(fromRow);
    },
    async setStatus(id, status) {
      const { error } = await db.from("orders").update({ status }).eq("id", id);
      if (error) orderDbError(error);
      const row = await byId("id", id);
      if (!row) throw new OrderError("NOT_FOUND");
      return row;
    },
  };
}

/* ---------------------------------------------------------------- memory */

type MemoryState = { orders: StoredOrder[] };
export function memoryOrderState(): MemoryState {
  const g = globalThis as unknown as { __wokOrders?: MemoryState };
  return (g.__wokOrders ??= { orders: [] });
}

/** Build an order row from a server-side quote (memory store only). */
export function memoryOrderFromQuote(
  quote: Quote,
  meta: Pick<StoredOrder, "type" | "customerName" | "customerPhone" | "tableLabel" | "notes" | "booking">,
): StoredOrder {
  const order: StoredOrder = {
    id: crypto.randomUUID(),
    publicToken: crypto.randomUUID(),
    status: "new",
    subtotal: quote.totals.subtotal,
    service: quote.totals.service,
    tax: quote.totals.tax,
    total: quote.totals.total,
    paymentStatus: "unpaid",
    createdAt: new Date().toISOString(),
    items: quote.lines.map((l) => ({ kind: l.kind, id: l.id, name: l.name, unitPaise: l.unitPaise, qty: l.qty })),
    ...meta,
  };
  memoryOrderState().orders.push(order);
  return order;
}

function memoryOrders(): OrderStore {
  const state = memoryOrderState();
  const copy = (o: StoredOrder) => structuredClone(o);
  return {
    async place(o, quote) {
      if (quote.unavailable.length) throw new OrderError("ITEM_UNAVAILABLE", quote.unavailable.map((u) => `${u.kind}:${u.id}`).join(","));
      return copy(memoryOrderFromQuote(quote, { type: o.type, customerName: o.customerName, customerPhone: o.customerPhone, tableLabel: o.tableLabel, notes: o.notes, booking: null }));
    },
    async findByToken(token) {
      const o = state.orders.find((x) => x.publicToken === token);
      return o ? copy(o) : null;
    },
    async listForBoard(since) {
      return state.orders.filter((o) => ["new", "preparing", "ready"].includes(o.status) || o.createdAt >= since).map(copy);
    },
    async setStatus(id, status) {
      const o = state.orders.find((x) => x.id === id);
      if (!o) throw new OrderError("NOT_FOUND");
      if (o.status !== status && !ORDER_FLOW[o.status].includes(status)) throw new OrderError("BAD_TRANSITION");
      o.status = status;
      return copy(o);
    },
  };
}

export function orderStore(): OrderStore {
  const store = supabaseOrders();
  if (store) return store;
  if (process.env.NODE_ENV === "production" && process.env.BOOKINGS_ALLOW_MEMORY_STORE !== "true") throw new OrderError("UNAVAILABLE");
  return memoryOrders();
}
