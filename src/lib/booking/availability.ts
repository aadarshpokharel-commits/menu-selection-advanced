import type { BookingConfig } from "@/lib/data/types";
import { addDays, fromMinutes, isValidIsoDate, toMinutes, weekdayOf, type ZonedNow } from "./time";

/**
 * The availability engine. Pure functions shared by the browser (to draw the
 * picker) and the server (to validate a request). The server is the authority:
 * capacity is re-checked inside the database transaction that creates the booking.
 */

export type Period = "Lunch" | "Dinner";
export type Slot = { time: string; period: Period };
export type SlotView = Slot & {
  /** covers still free in this slot */
  remaining: number;
  /** past = too late to book online today */
  status: "open" | "full" | "past";
};
export type DayView = { date: string; closed: boolean };

type Rules = Pick<BookingConfig, "hours" | "slotMinutes" | "closedDates" | "bookingWindowDays" | "minNoticeMinutes" | "maxCoversPerSlot" | "maxPartySize">;

export function slotsForDate(config: Pick<BookingConfig, "hours" | "slotMinutes">, isoDate: string): Slot[] {
  const h = config.hours[weekdayOf(isoDate)];
  if (!h) return [];
  const out: Slot[] = [];
  for (const [period, [from, to]] of [["Lunch", h.lunch], ["Dinner", h.dinner]] as const) {
    for (let m = toMinutes(from); m <= toMinutes(to); m += config.slotMinutes) out.push({ time: fromMinutes(m), period });
  }
  return out;
}

export function isDateClosed(config: Pick<BookingConfig, "hours" | "closedDates">, isoDate: string) {
  return !config.hours[weekdayOf(isoDate)] || config.closedDates.includes(isoDate);
}

/** The dates shown in the date strip, starting today (restaurant time). */
export function bookableDates(config: Pick<BookingConfig, "hours" | "closedDates" | "bookingWindowDays">, today: string): DayView[] {
  return Array.from({ length: config.bookingWindowDays }, (_, i) => {
    const date = addDays(today, i);
    return { date, closed: isDateClosed(config, date) };
  });
}

export function inWindow(config: Pick<BookingConfig, "bookingWindowDays">, isoDate: string, today: string) {
  return isoDate >= today && isoDate <= addDays(today, config.bookingWindowDays - 1);
}

function isPast(config: Pick<BookingConfig, "minNoticeMinutes">, isoDate: string, time: string, now: ZonedNow) {
  return isoDate < now.date || (isoDate === now.date && toMinutes(time) < now.minutes + config.minNoticeMinutes);
}

/** Every slot on a date with its free covers, given covers already taken per "HH:MM". */
export function dayAvailability(config: Rules, isoDate: string, taken: Record<string, number>, now: ZonedNow): SlotView[] {
  if (isDateClosed(config, isoDate) || !inWindow(config, isoDate, now.date)) return [];
  return slotsForDate(config, isoDate).map((s) => {
    const remaining = Math.max(0, config.maxCoversPerSlot - (taken[s.time] ?? 0));
    const status = isPast(config, isoDate, s.time, now) ? "past" : remaining === 0 ? "full" : "open";
    return { ...s, remaining, status };
  });
}

/** Whether a slot can take a party of this size (what the picker greys out as "Full"). */
export function fitsParty(slot: SlotView, guests: number) {
  return slot.status === "open" && slot.remaining >= guests;
}

export type RequestProblem =
  | { code: "BAD_DATE" | "OUT_OF_WINDOW" | "CLOSED" | "NOT_A_SLOT" | "TOO_SOON"; field: "date" | "time"; message: string }
  | { code: "PARTY_TOO_LARGE"; field: "guests"; message: string };

/** Rules a request must meet before capacity is even checked. */
export function checkSlotRequest(config: Rules, req: { date: string; time: string; guests: number }, now: ZonedNow): RequestProblem | null {
  if (!isValidIsoDate(req.date)) return { code: "BAD_DATE", field: "date", message: "That date doesn't look right." };
  if (!inWindow(config, req.date, now.date))
    return { code: "OUT_OF_WINDOW", field: "date", message: `We take online bookings for the next ${config.bookingWindowDays} days.` };
  if (isDateClosed(config, req.date)) return { code: "CLOSED", field: "date", message: "We're closed that day." };
  if (!slotsForDate(config, req.date).some((s) => s.time === req.time))
    return { code: "NOT_A_SLOT", field: "time", message: "Please pick one of the listed times." };
  if (isPast(config, req.date, req.time, now))
    return { code: "TOO_SOON", field: "time", message: "That time is too close to book online. Call us and we'll do our best." };
  if (req.guests > config.maxPartySize)
    return { code: "PARTY_TOO_LARGE", field: "guests", message: `Online bookings are for up to ${config.maxPartySize} guests. Send us a group enquiry instead.` };
  return null;
}
