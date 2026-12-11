import "server-only";
import { getSiteData } from "@/lib/data/queries";
import type { SiteData } from "@/lib/data/types";
import { sendMail } from "@/lib/email";
import { checkSlotRequest, dayAvailability, type RequestProblem, type SlotView } from "./availability";
import { guestEmail, staffEmail } from "./emails";
import { bookingIcs } from "./ics";
import type { BookingRequest, RescheduleRequest } from "./schema";
import { BookingError, bookingStore, type StoredBooking } from "./store";
import { zonedNow, zonedTimeToUtc } from "./time";
import { minimumPreorder } from "@/lib/orders/pricing";
import { quoteCart } from "@/lib/orders/service";
import { OrderError } from "@/lib/orders/store";
import { formatINR } from "@/lib/money";

/** What a guest may see about a booking (no internal id or token). */
export type PublicBooking = Omit<StoredBooking, "id" | "manageToken" | "createdAt" | "phone"> & {
  /** can still be changed or cancelled online */
  manageable: boolean;
};

export class BookingRuleError extends Error {
  constructor(
    public problem:
      | RequestProblem
      | { code: "BAD_OPTION"; field: "occasion" | "seating"; message: string }
      | { code: "PREORDER_REQUIRED"; field: "preorder"; message: string },
  ) {
    super(problem.message);
  }
}

export function toPublic(b: StoredBooking, data: SiteData, now = new Date()): PublicBooking {
  const { id: _id, manageToken: _t, createdAt: _c, phone: _p, ...rest } = b;
  const starts = zonedTimeToUtc(b.date, b.time, data.booking.timezone);
  return { ...rest, manageable: (b.status === "requested" || b.status === "confirmed") && starts > now };
}

export async function availabilityFor(date: string, now = new Date()): Promise<{ date: string; slots: SlotView[] }> {
  const data = await getSiteData();
  const taken = await bookingStore().coversByTime(date);
  return { date, slots: dayAvailability(data.booking, date, taken, zonedNow(data.booking.timezone, now)) };
}

function links(base: string, token: string) {
  return { manage: `${base}/booking/${token}`, ics: `${base}/api/bookings/${token}/ics`, home: base };
}

export function icsFor(b: StoredBooking, data: SiteData, base: string) {
  return bookingIcs({
    reference: b.reference,
    date: b.date,
    time: b.time,
    timezone: data.booking.timezone,
    title: `Table at ${data.site.brandName} (${b.guests})`,
    description: `Booking ${b.reference} for ${b.guests}. Change or cancel: ${links(base, b.manageToken).manage}`,
    location: [data.site.brandName, ...data.site.addressLines].join(", "),
    url: links(base, b.manageToken).manage,
    cancelled: b.status === "cancelled",
    tentative: b.status === "requested",
  });
}

async function notify(kind: "requested" | "updated" | "cancelled", b: StoredBooking, data: SiteData, base: string) {
  const l = links(base, b.manageToken);
  const jobs: Promise<unknown>[] = [];
  if (b.email) jobs.push(sendMail(guestEmail(kind, b, data.site, l, kind === "cancelled" ? null : icsFor(b, data, base))));
  const staff = process.env.BOOKINGS_NOTIFY_EMAIL;
  if (staff) jobs.push(sendMail(staffEmail(kind, b, data.site, staff)));
  const results = await Promise.all(jobs);
  return b.email ? (results[0] as { sent: boolean }).sent : false;
}

function checkOptions(data: SiteData, occasion?: string, seating?: string) {
  if (occasion && !data.booking.occasions.includes(occasion))
    throw new BookingRuleError({ code: "BAD_OPTION", field: "occasion", message: "Choose an occasion from the list." });
  if (seating && !data.booking.seatingOptions.some((s) => s.enabled && s.id === seating))
    throw new BookingRuleError({ code: "BAD_OPTION", field: "seating", message: "That seating isn't available." });
}

export async function createBooking(input: BookingRequest, base: string, now = new Date()) {
  const data = await getSiteData();
  const problem = checkSlotRequest(data.booking, input, zonedNow(data.booking.timezone, now));
  if (problem) throw new BookingRuleError(problem);
  checkOptions(data, input.occasion || undefined, input.seating || undefined);

  // Large parties pre-order; the database re-checks the amount against its own prices.
  const minimum = minimumPreorder(input.guests, data.booking);
  if (minimum > 0 && !input.preorder?.length)
    throw new BookingRuleError({
      code: "PREORDER_REQUIRED",
      field: "preorder",
      message: `Parties of ${data.booking.largePartyFrom} or more pre-order at least ${formatINR(minimum)}. Add dishes to your table first.`,
    });
  const quote = input.preorder?.length ? await quoteCart(input.preorder) : null;
  if (quote?.unavailable.length) throw new OrderError("ITEM_UNAVAILABLE", quote.unavailable.map((u) => `${u.kind}:${u.id}`).join(","));
  if (quote && quote.totals.subtotal < minimum) throw new OrderError("PREORDER_TOO_SMALL", String(minimum));

  const seatingLabel = data.booking.seatingOptions.find((s) => s.id === input.seating)?.label ?? null;
  const booking = await bookingStore().create(
    {
      date: input.date,
      time: input.time,
      guests: input.guests,
      name: input.name,
      phone: `${input.countryCode} ${input.phone}`,
      email: input.email || null,
      occasion: input.occasion || null,
      seating: seatingLabel,
      notes: input.notes || null,
    },
    data.booking.maxCoversPerSlot,
    quote && input.preorder ? { lines: input.preorder, quote, minimumSubtotal: minimum } : null,
  );
  const emailed = await notify("requested", booking, data, base);
  const { preorder, ...stored } = booking;
  return {
    booking: toPublic(stored, data, now),
    manageToken: booking.manageToken,
    emailed,
    links: links(base, booking.manageToken),
    preorder: preorder && quote ? { orderToken: preorder.orderToken, lines: quote.lines, totals: quote.totals } : null,
  };
}

export async function getBooking(token: string) {
  const [data, b] = await Promise.all([getSiteData(), bookingStore().findByToken(token)]);
  return b ? { booking: toPublic(b, data), raw: b, data } : null;
}

export async function rescheduleBooking(token: string, req: RescheduleRequest, base: string, now = new Date()) {
  const data = await getSiteData();
  const current = await bookingStore().findByToken(token);
  if (!current) throw new BookingError("NOT_FOUND");
  if (!toPublic(current, data, now).manageable) throw new BookingError("NOT_EDITABLE");
  const problem = checkSlotRequest(data.booking, req, zonedNow(data.booking.timezone, now));
  if (problem) throw new BookingRuleError(problem);
  const minimum = minimumPreorder(req.guests, data.booking);
  if (req.guests > current.guests && minimum > current.preorderTotal)
    throw new BookingRuleError({
      code: "PREORDER_REQUIRED",
      field: "preorder",
      message: `Parties of ${data.booking.largePartyFrom} or more need a pre-order of at least ${formatINR(minimum)}. Please call us to grow this booking.`,
    });

  const updated = await bookingStore().reschedule(token, req, data.booking.maxCoversPerSlot);
  await notify("updated", updated, data, base);
  return toPublic(updated, data, now);
}

export async function cancelBooking(token: string, base: string, now = new Date()) {
  const data = await getSiteData();
  const current = await bookingStore().findByToken(token);
  if (!current) throw new BookingError("NOT_FOUND");
  if (!toPublic(current, data, now).manageable) throw new BookingError("NOT_EDITABLE");
  const cancelled = await bookingStore().cancel(token);
  await notify("cancelled", cancelled, data, base);
  return toPublic(cancelled, data, now);
}
