import { describe, expect, it, beforeEach, vi } from "vitest";
import { bookingSettings } from "@/data/booking";
import type { BookingConfig } from "@/lib/data/types";
import { bookableDates, checkSlotRequest, dayAvailability, fitsParty, isDateClosed, slotsForDate } from "@/lib/booking/availability";
import { addDays, weekdayOf, zonedNow, zonedTimeToUtc } from "@/lib/booking/time";
import { bookingIcs } from "@/lib/booking/ics";
import { bookingRequestSchema } from "@/lib/booking/schema";

const config: BookingConfig = {
  ...bookingSettings,
  hours: { ...bookingSettings.hours, 1: null }, // closed Mondays for these tests
  closedDates: ["2026-12-25"],
  maxCoversPerSlot: 24,
  maxPartySize: 12,
  minNoticeMinutes: 60,
  bookingWindowDays: 14,
  timezone: "Asia/Kolkata",
};
// Friday 11 Dec 2026, 18:00 in the restaurant
const now = { date: "2026-12-11", minutes: 18 * 60 };

describe("restaurant time", () => {
  it("reads the clock in the restaurant's zone, not the server's", () => {
    // 20:00 UTC on 11 Dec is 01:30 on 12 Dec in India
    expect(zonedNow("Asia/Kolkata", new Date("2026-12-11T20:00:00Z"))).toEqual({ date: "2026-12-12", minutes: 90 });
  });
  it("converts a local slot to the real instant", () => {
    expect(zonedTimeToUtc("2026-12-12", "19:30", "Asia/Kolkata").toISOString()).toBe("2026-12-12T14:00:00.000Z");
    // DST: London is UTC+1 in July
    expect(zonedTimeToUtc("2026-07-01", "19:30", "Europe/London").toISOString()).toBe("2026-07-01T18:30:00.000Z");
  });
  it("does calendar maths without timezone drift", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekdayOf("2026-12-11")).toBe(5);
  });
});

describe("availability engine", () => {
  it("builds lunch and dinner slots from opening hours", () => {
    const slots = slotsForDate(config, "2026-12-12"); // Saturday 12:00–15:30, 18:30–22:30
    expect(slots[0]).toEqual({ time: "12:00", period: "Lunch" });
    expect(slots.at(-1)).toEqual({ time: "22:30", period: "Dinner" });
    expect(slots.filter((s) => s.period === "Lunch")).toHaveLength(8);
  });

  it("marks closed weekdays and blackout dates", () => {
    expect(isDateClosed(config, "2026-12-14")).toBe(true); // Monday
    expect(isDateClosed(config, "2026-12-25")).toBe(true);
    const days = bookableDates(config, now.date);
    expect(days).toHaveLength(14);
    expect(days.find((d) => d.date === "2026-12-14")?.closed).toBe(true);
  });

  it("subtracts booked covers and hides times inside the notice period", () => {
    const view = dayAvailability(config, now.date, { "20:00": 24, "20:30": 20 }, now);
    expect(view.find((s) => s.time === "18:30")?.status).toBe("past"); // within 60 min of 18:00
    expect(view.find((s) => s.time === "19:00")?.status).toBe("open");
    expect(view.find((s) => s.time === "20:00")).toMatchObject({ status: "full", remaining: 0 });
    const almost = view.find((s) => s.time === "20:30")!;
    expect(almost.remaining).toBe(4);
    expect(fitsParty(almost, 4)).toBe(true);
    expect(fitsParty(almost, 5)).toBe(false);
  });

  it("returns nothing outside the booking window", () => {
    expect(dayAvailability(config, addDays(now.date, 14), {}, now)).toEqual([]);
    expect(dayAvailability(config, "2026-12-10", {}, now)).toEqual([]);
  });

  it("validates requests the same way the server does", () => {
    const ok = { date: "2026-12-12", time: "19:30", guests: 4 };
    expect(checkSlotRequest(config, ok, now)).toBeNull();
    expect(checkSlotRequest(config, { ...ok, date: "2026-02-30" }, now)?.code).toBe("BAD_DATE");
    expect(checkSlotRequest(config, { ...ok, date: "2027-03-01" }, now)?.code).toBe("OUT_OF_WINDOW");
    expect(checkSlotRequest(config, { ...ok, date: "2026-12-14" }, now)?.code).toBe("CLOSED");
    expect(checkSlotRequest(config, { ...ok, time: "19:45" }, now)?.code).toBe("NOT_A_SLOT");
    expect(checkSlotRequest(config, { ...ok, date: now.date, time: "18:30" }, now)?.code).toBe("TOO_SOON");
    expect(checkSlotRequest(config, { ...ok, guests: 13 }, now)?.code).toBe("PARTY_TOO_LARGE");
  });
});

describe("booking request validation", () => {
  const valid = { date: "2026-12-12", time: "19:30", guests: 2, name: "Asha Rao", countryCode: "+91", phone: "98765 43210", email: "" };
  it("accepts a normal request and cleans the phone number", () => {
    const r = bookingRequestSchema.safeParse(valid);
    expect(r.success && r.data.phone).toBe("9876543210");
  });
  it("rejects junk", () => {
    expect(bookingRequestSchema.safeParse({ ...valid, phone: "call me" }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...valid, guests: 0 }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...valid, time: "7pm" }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...valid, name: "A" }).success).toBe(false);
  });
});

describe("calendar file", () => {
  it("produces a valid UTC event with CRLF lines", () => {
    const ics = bookingIcs({
      reference: "WOK-7K2P9",
      date: "2026-12-12",
      time: "19:30",
      timezone: "Asia/Kolkata",
      title: "Table at The Wok (4)",
      description: "Booking WOK-7K2P9; see you, friend",
      location: "The Wok, Beach Plaza",
      tentative: true,
      now: new Date("2026-12-11T10:00:00Z"),
    });
    expect(ics).toContain("DTSTART:20261212T140000Z\r\n");
    expect(ics).toContain("DTEND:20261212T160000Z\r\n");
    expect(ics).toContain("STATUS:TENTATIVE");
    expect(ics).toContain("DESCRIPTION:Booking WOK-7K2P9\\; see you\\, friend");
    expect(ics.split("\r\n").every((l) => l.length <= 75)).toBe(true);
  });
});

describe("in-memory booking store (local development)", () => {
  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __wokBookings?: unknown }).__wokBookings;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  });

  it("never overbooks a slot when requests arrive at the same moment", async () => {
    const { bookingStore, BookingError } = await import("@/lib/booking/store");
    const store = bookingStore();
    const attempt = (i: number) =>
      store.create({ date: "2026-12-12", time: "20:00", guests: 2, name: `Guest ${i}`, phone: "+91 9999999999", email: null, occasion: null, seating: null, notes: null }, 24);
    const results = await Promise.allSettled(Array.from({ length: 20 }, (_, i) => attempt(i)));
    const won = results.filter((r) => r.status === "fulfilled");
    const lost = results.filter((r) => r.status === "rejected");
    expect(won).toHaveLength(12);
    expect(lost.every((r) => (r as PromiseRejectedResult).reason instanceof BookingError && (r as PromiseRejectedResult).reason.code === "SLOT_FULL")).toBe(true);
    expect(await store.coversByTime("2026-12-12")).toEqual({ "20:00": 24 });
    const refs = new Set(won.map((r) => (r as PromiseFulfilledResult<{ reference: string }>).value.reference));
    expect(refs.size).toBe(12);
  });

  it("frees covers on cancel and keeps edits within capacity", async () => {
    const { bookingStore } = await import("@/lib/booking/store");
    const store = bookingStore();
    const base = { date: "2026-12-12", time: "20:00", name: "A", phone: "+91 9999999999", email: null, occasion: null, seating: null, notes: null };
    const big = await store.create({ ...base, guests: 20 }, 24);
    const small = await store.create({ ...base, guests: 4 }, 24);
    await expect(store.reschedule(small.manageToken, { date: base.date, time: base.time, guests: 5 }, 24)).rejects.toMatchObject({ code: "SLOT_FULL" });
    await store.cancel(big.manageToken);
    await expect(store.reschedule(small.manageToken, { date: base.date, time: base.time, guests: 5 }, 24)).resolves.toMatchObject({ guests: 5, status: "requested" });
    await expect(store.cancel(big.manageToken)).rejects.toMatchObject({ code: "NOT_EDITABLE" });
  });
});
