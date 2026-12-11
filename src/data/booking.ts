import type { BookingConfig, Pricing } from "@/lib/data/types";

/**
 * Seed values for the `booking_settings` row. The live values come from the
 * database (src/lib/data/queries.ts); these are used for seeding and as the
 * fallback when Supabase isn't configured.
 */
export const bookingSettings: BookingConfig = {
  /** 0 = Sunday … 6 = Saturday. null = closed. */
  hours: {
    0: { lunch: ["11:00", "15:30"], dinner: ["18:30", "22:00"] },
    1: { lunch: ["12:00", "15:00"], dinner: ["18:30", "22:30"] },
    2: { lunch: ["12:00", "15:00"], dinner: ["18:30", "22:30"] },
    3: { lunch: ["12:00", "15:00"], dinner: ["18:30", "22:30"] },
    4: { lunch: ["12:00", "15:00"], dinner: ["18:30", "22:30"] },
    5: { lunch: ["12:00", "15:30"], dinner: ["18:30", "22:30"] },
    6: { lunch: ["12:00", "15:30"], dinner: ["18:30", "22:30"] },
  },
  slotMinutes: 30,
  maxCoversPerSlot: 24,
  maxPartySize: 12,
  seatingOptions: [
    { id: "indoor", label: "Indoor", enabled: true },
    { id: "bar", label: "Bar", enabled: true },
    { id: "terrace", label: "Covered terrace", enabled: true },
    { id: "cabana", label: "Private cabana", enabled: true },
  ],
  occasions: ["Birthday", "Anniversary", "Date night", "Corporate"],
  closedDates: [],
  /** paise per guest when a pre-order is attached to a large party */
  minimumPreorderPerGuestPaise: 60000,
  largePartyFrom: 8,
  bookingWindowDays: 14,
  takeawayEnabled: true,
  timezone: "Asia/Kolkata",
  minNoticeMinutes: 60,
};

/** Seed tax and service charge (admin-editable in Phase 6). */
export const pricing: Pricing = {
  gstPercent: 5,
  serviceChargeEnabled: false,
  serviceChargePercent: 10,
};

// Slot generation and booking rules live in src/lib/booking/availability.ts.
