import "server-only";
import { adminSupabase } from "@/lib/supabase/admin";
import { memoryOrderFromQuote, memoryOrderState, orderDbError, OrderError } from "@/lib/orders/store";
import type { CartRequestLine, Quote } from "@/lib/orders/pricing";

export type BookingStatus = "requested" | "confirmed" | "declined" | "seated" | "no_show" | "cancelled";

export type StoredBooking = {
  id: string;
  reference: string;
  manageToken: string;
  date: string;
  time: string;
  guests: number;
  name: string;
  phone: string;
  email: string | null;
  occasion: string | null;
  seating: string | null;
  notes: string | null;
  status: BookingStatus;
  /** total of the attached pre-order, 0 when none */
  preorderTotal: number;
  createdAt: string;
};

/** A cart attached to a new booking. The quote is the server's own pricing. */
export type PreorderInput = { lines: CartRequestLine[]; quote: Quote; minimumSubtotal: number };
export type CreatedBooking = StoredBooking & { preorder: { orderToken: string } | null };

export type NewBooking = Pick<StoredBooking, "date" | "time" | "guests" | "name" | "phone" | "email" | "occasion" | "seating" | "notes">;

export class BookingError extends Error {
  constructor(
    public code: "SLOT_FULL" | "NOT_FOUND" | "NOT_EDITABLE" | "UNAVAILABLE",
    message?: string,
  ) {
    super(message ?? code);
  }
}

export interface BookingStore {
  readonly kind: "supabase" | "memory";
  /** covers held per "HH:MM" on a date */
  coversByTime(date: string): Promise<Record<string, number>>;
  create(input: NewBooking, maxCovers: number, preorder?: PreorderInput | null): Promise<CreatedBooking>;
  findByToken(token: string): Promise<StoredBooking | null>;
  reschedule(token: string, slot: { date: string; time: string; guests: number }, maxCovers: number): Promise<StoredBooking>;
  cancel(token: string): Promise<StoredBooking>;
}

/* -------------------------------------------------------------- supabase */

type Row = {
  id: string;
  reference: string;
  manage_token: string;
  booking_date: string;
  booking_time: string;
  guests: number;
  name: string;
  phone: string;
  email: string | null;
  occasion: string | null;
  seating: string | null;
  notes: string | null;
  status: BookingStatus;
  preorder_total_paise: number;
  created_at: string;
};
const COLUMNS = "id, reference, manage_token, booking_date, booking_time, guests, name, phone, email, occasion, seating, notes, status, preorder_total_paise, created_at";
const fromRow = (r: Row): StoredBooking => ({
  id: r.id,
  reference: r.reference,
  manageToken: r.manage_token,
  date: r.booking_date,
  time: r.booking_time.slice(0, 5),
  guests: r.guests,
  name: r.name,
  phone: r.phone,
  email: r.email,
  occasion: r.occasion,
  seating: r.seating,
  notes: r.notes,
  status: r.status,
  preorderTotal: r.preorder_total_paise,
  createdAt: r.created_at,
});

function rpcError(error: { message: string; code?: string; details?: string | null }): never {
  for (const code of ["SLOT_FULL", "NOT_FOUND", "NOT_EDITABLE"] as const) if (error.message.includes(code)) throw new BookingError(code);
  if (/ITEM_UNAVAILABLE|BAD_CART|ORDERS_DISABLED|PREORDER_TOO_SMALL/.test(error.message)) orderDbError(error);
  throw new Error(`Booking database error: ${error.message}`);
}

function supabaseStore(): BookingStore | null {
  const db = adminSupabase();
  if (!db) return null;
  const byToken = async (token: string) => {
    const { data, error } = await db.from("bookings").select(COLUMNS).eq("manage_token", token).maybeSingle();
    if (error) rpcError(error);
    return data ? fromRow(data as Row) : null;
  };
  return {
    kind: "supabase",
    async coversByTime(date) {
      const { data, error } = await db.rpc("slot_covers", { p_from: date, p_to: date });
      if (error) rpcError(error);
      const out: Record<string, number> = {};
      for (const r of (data ?? []) as { booking_time: string; covers: number }[]) out[r.booking_time.slice(0, 5)] = r.covers;
      return out;
    },
    async create(b, _max, preorder) {
      const args = {
        p_date: b.date,
        p_time: b.time,
        p_guests: b.guests,
        p_name: b.name,
        p_phone: b.phone,
        p_email: b.email ?? "",
        p_occasion: b.occasion ?? "",
        p_seating: b.seating ?? "",
        p_notes: b.notes ?? "",
      };
      const { data, error } = preorder
        ? await db.rpc("create_booking_with_preorder", { ...args, p_lines: preorder.lines })
        : await db.rpc("create_booking", args);
      if (error) rpcError(error);
      const created = (data as { manage_token: string; order_token?: string }[])[0];
      const row = await byToken(created.manage_token);
      if (!row) throw new Error("Booking vanished after insert");
      return { ...row, preorder: created.order_token ? { orderToken: created.order_token } : null };
    },
    findByToken: byToken,
    async reschedule(token, s) {
      const { error } = await db.rpc("reschedule_booking", { p_token: token, p_date: s.date, p_time: s.time, p_guests: s.guests });
      if (error) rpcError(error);
      return (await byToken(token))!;
    },
    async cancel(token) {
      const { data, error } = await db
        .from("bookings")
        .update({ status: "cancelled" })
        .eq("manage_token", token)
        .in("status", ["requested", "confirmed"])
        .select(COLUMNS)
        .maybeSingle();
      if (error) rpcError(error);
      if (!data) {
        if (!(await byToken(token))) throw new BookingError("NOT_FOUND");
        throw new BookingError("NOT_EDITABLE");
      }
      return fromRow(data as Row);
    },
  };
}

/* ---------------------------------------------------------------- memory */

/**
 * Local-development stand-in when Supabase isn't configured. Lives in this
 * server process only (lost on restart) and mirrors the database rules,
 * including one-at-a-time capacity checks.
 */
function memoryStore(): BookingStore {
  const g = globalThis as unknown as { __wokBookings?: { rows: StoredBooking[]; chain: Promise<unknown> } };
  const state = (g.__wokBookings ??= { rows: [], chain: Promise.resolve() });
  const serial = <T,>(fn: () => T | Promise<T>): Promise<T> => {
    const next = state.chain.then(fn, fn);
    state.chain = next.catch(() => undefined);
    return next;
  };
  const holds = (b: StoredBooking) => b.status === "requested" || b.status === "confirmed" || b.status === "seated";
  const taken = (date: string, time: string, exceptId?: string) =>
    state.rows.filter((b) => b.date === date && b.time === time && holds(b) && b.id !== exceptId).reduce((n, b) => n + b.guests, 0);
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const newRef = () => {
    for (;;) {
      const bytes = crypto.getRandomValues(new Uint8Array(5));
      const ref = "WOK-" + Array.from(bytes, (x) => alphabet[x % alphabet.length]).join("");
      if (!state.rows.some((b) => b.reference === ref)) return ref;
    }
  };
  const find = (token: string) => state.rows.find((b) => b.manageToken === token);
  // Mirror the database trigger: keep pre-orders in step with their booking.
  const syncOrders = (b: StoredBooking) => {
    for (const o of memoryOrderState().orders) {
      if (o.booking?.id !== b.id) continue;
      o.booking = { ...o.booking, date: b.date, time: b.time, guests: b.guests, status: b.status };
      if (b.status === "cancelled" && (o.status === "new" || o.status === "preparing")) o.status = "cancelled";
    }
  };

  return {
    kind: "memory",
    async coversByTime(date) {
      const out: Record<string, number> = {};
      for (const b of state.rows) if (b.date === date && holds(b)) out[b.time] = (out[b.time] ?? 0) + b.guests;
      return out;
    },
    create: (input, maxCovers, preorder) =>
      serial(() => {
        if (taken(input.date, input.time) + input.guests > maxCovers) throw new BookingError("SLOT_FULL");
        if (preorder) {
          const q = preorder.quote;
          if (q.unavailable.length) throw new OrderError("ITEM_UNAVAILABLE", q.unavailable.map((u) => `${u.kind}:${u.id}`).join(","));
          if (q.totals.subtotal < preorder.minimumSubtotal) throw new OrderError("PREORDER_TOO_SMALL", String(preorder.minimumSubtotal));
        }
        const row: StoredBooking = {
          ...input,
          id: crypto.randomUUID(),
          reference: newRef(),
          manageToken: crypto.randomUUID(),
          status: "requested",
          preorderTotal: preorder ? preorder.quote.totals.total : 0,
          createdAt: new Date().toISOString(),
        };
        state.rows.push(row);
        const order = preorder
          ? memoryOrderFromQuote(preorder.quote, {
              type: "preorder",
              customerName: input.name,
              customerPhone: input.phone,
              tableLabel: null,
              notes: null,
              booking: { id: row.id, reference: row.reference, date: row.date, time: row.time, guests: row.guests, name: row.name, status: row.status },
            })
          : null;
        return { ...row, preorder: order ? { orderToken: order.publicToken } : null };
      }),
    findByToken: async (token) => {
      const b = find(token);
      return b ? { ...b } : null;
    },
    reschedule: (token, s, maxCovers) =>
      serial(() => {
        const b = find(token);
        if (!b) throw new BookingError("NOT_FOUND");
        if (b.status !== "requested" && b.status !== "confirmed") throw new BookingError("NOT_EDITABLE");
        if (taken(s.date, s.time, b.id) + s.guests > maxCovers) throw new BookingError("SLOT_FULL");
        Object.assign(b, s, { status: "requested" });
        syncOrders(b);
        return { ...b };
      }),
    cancel: (token) =>
      serial(() => {
        const b = find(token);
        if (!b) throw new BookingError("NOT_FOUND");
        if (b.status !== "requested" && b.status !== "confirmed") throw new BookingError("NOT_EDITABLE");
        b.status = "cancelled";
        syncOrders(b);
        return { ...b };
      }),
  };
}

export function bookingStore(): BookingStore {
  const store = supabaseStore();
  if (store) return store;
  if (process.env.NODE_ENV === "production" && process.env.BOOKINGS_ALLOW_MEMORY_STORE !== "true") {
    throw new BookingError("UNAVAILABLE", "Bookings need NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in production.");
  }
  return memoryStore();
}
