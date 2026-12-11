import type { HoursRow } from "@/config/site";

export type SiteSettings = {
  brandName: string;
  tagline: string;
  eyebrow: string;
  description: string;
  addressLines: string[];
  phone: string;
  phoneHref: string;
  email: string;
  hours: HoursRow[];
  instagram: { handle: string; href: string };
  footerHeading: string;
  credit: { label: string; href: string };
  themeColors: Record<string, string>;
  tickerItems: string[];
};

export type OpeningHours = Record<number, { lunch: [string, string]; dinner: [string, string] } | null>;

export type BookingConfig = {
  hours: OpeningHours;
  slotMinutes: number;
  maxCoversPerSlot: number;
  maxPartySize: number;
  largePartyFrom: number;
  bookingWindowDays: number;
  seatingOptions: { id: string; label: string; enabled: boolean }[];
  occasions: string[];
  closedDates: string[];
  minimumPreorderPerGuestPaise: number;
  takeawayEnabled: boolean;
  /** IANA zone the restaurant runs on; dates and times are always in this zone */
  timezone: string;
  /** how soon before a slot it can still be booked online */
  minNoticeMinutes: number;
};

export type Pricing = {
  gstPercent: number;
  serviceChargeEnabled: boolean;
  serviceChargePercent: number;
};

/** Everything client components need from settings, passed down once from the root layout. */
export type SiteData = { site: SiteSettings; booking: BookingConfig; pricing: Pricing };
