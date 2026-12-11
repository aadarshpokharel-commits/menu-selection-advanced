import { zonedTimeToUtc } from "./time";

/** A single-event iCalendar file (RFC 5545) for "Add to calendar". */
export function bookingIcs(opts: {
  reference: string;
  date: string;
  time: string;
  durationMinutes?: number;
  timezone: string;
  title: string;
  description: string;
  location: string;
  url?: string;
  cancelled?: boolean;
  /** not yet confirmed by the restaurant */
  tentative?: boolean;
  now?: Date;
}) {
  const start = zonedTimeToUtc(opts.date, opts.time, opts.timezone);
  const end = new Date(start.getTime() + (opts.durationMinutes ?? 120) * 60_000);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  // Lines longer than 75 octets must be folded (approximated by characters)
  const fold = (line: string) => line.match(/.{1,73}/g)!.join("\r\n ");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Wok//Bookings//EN",
    "CALSCALE:GREGORIAN",
    `METHOD:${opts.cancelled ? "CANCEL" : "PUBLISH"}`,
    "BEGIN:VEVENT",
    `UID:${opts.reference.toLowerCase()}@bookings.thewok`,
    `DTSTAMP:${stamp(opts.now ?? new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(opts.title)}`,
    `DESCRIPTION:${esc(opts.description)}`,
    `LOCATION:${esc(opts.location)}`,
    ...(opts.url ? [`URL:${opts.url}`] : []),
    `STATUS:${opts.cancelled ? "CANCELLED" : opts.tentative ? "TENTATIVE" : "CONFIRMED"}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(opts.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
