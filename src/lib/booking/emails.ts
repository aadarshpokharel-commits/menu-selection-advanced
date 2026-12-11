import "server-only";
import { escapeHtml, type Mail } from "@/lib/email";
import type { SiteSettings } from "@/lib/data/types";
import type { StoredBooking } from "./store";
import { formatLongDate } from "./time";
import { formatINR } from "@/lib/money";

type Kind = "requested" | "updated" | "cancelled";

const SUBJECT: Record<Kind, (b: StoredBooking, brand: string) => string> = {
  requested: (b, brand) => `Your table request at ${brand} · ${b.reference}`,
  updated: (b, brand) => `Booking changed · ${b.reference} · ${brand}`,
  cancelled: (b, brand) => `Booking cancelled · ${b.reference} · ${brand}`,
};

const INTRO: Record<Kind, string> = {
  requested: "Thanks for booking. We've got your request and will confirm it shortly.",
  updated: "Your booking has been changed. We'll re-confirm the new time shortly.",
  cancelled: "Your booking has been cancelled. We hope to see you another time.",
};

/** Guest-facing email for a booking event, with the manage link and (unless cancelled) a calendar file. */
export function guestEmail(kind: Kind, b: StoredBooking, site: SiteSettings, links: { manage: string; home: string }, ics: string | null): Mail {
  const when = `${formatLongDate(b.date)} at ${b.time}`;
  const rows: [string, string][] = [
    ["Reference", b.reference],
    ["When", when],
    ["Guests", String(b.guests)],
    ...(b.seating ? ([["Seating", b.seating]] as [string, string][]) : []),
    ...(b.occasion ? ([["Occasion", b.occasion]] as [string, string][]) : []),
    ...(b.notes ? ([["Notes", b.notes]] as [string, string][]) : []),
    ...(b.preorderTotal > 0 ? ([["Pre-order", `${formatINR(b.preorderTotal)} incl. GST, pay at the restaurant`]] as [string, string][]) : []),
  ];
  const address = site.addressLines.join(", ");

  const text = [
    `Hi ${b.name},`,
    "",
    INTRO[kind],
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    kind === "cancelled" ? `Book again: ${links.home}/#book` : `Change or cancel: ${links.manage}`,
    "",
    `${site.brandName} · ${address} · ${site.phone}`,
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#F5F5F4;font-family:Helvetica,Arial,sans-serif;color:#14100F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#3B0D0F;border-radius:24px;color:#F5F5F4">
<tr><td style="padding:28px 28px 8px">
<p style="margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#F4B41A">${escapeHtml(site.brandName)}</p>
<h1 style="margin:8px 0 0;font-size:28px;line-height:1.1;text-transform:uppercase">${kind === "cancelled" ? "Booking cancelled" : kind === "updated" ? "Booking changed" : "Table requested"}</h1>
<p style="margin:12px 0 0;font-size:15px;line-height:1.5;color:#F5F5F4cc">Hi ${escapeHtml(b.name)}, ${escapeHtml(INTRO[kind].charAt(0).toLowerCase() + INTRO[kind].slice(1))}</p>
</td></tr>
<tr><td style="padding:16px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F5F41a;border-radius:16px">
${rows.map(([k, v]) => `<tr><td style="padding:10px 16px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#F5F5F499;width:110px">${escapeHtml(k)}</td><td style="padding:10px 16px;font-size:15px;font-weight:bold">${escapeHtml(v)}</td></tr>`).join("")}
</table></td></tr>
${
  kind === "cancelled"
    ? ""
    : `<tr><td style="padding:4px 28px 8px"><a href="${escapeHtml(links.manage)}" style="display:inline-block;background:#F4B41A;color:#14100F;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">Change or cancel</a>
<p style="margin:12px 0 0;font-size:13px;color:#F5F5F499">The calendar file is attached. Keep this email: the button is your private link to this booking.</p></td></tr>`
}
<tr><td style="padding:16px 28px 28px;font-size:13px;line-height:1.5;color:#F5F5F499">${escapeHtml(site.brandName)} · ${escapeHtml(address)}<br>${escapeHtml(site.phone)} · ${escapeHtml(site.email)}</td></tr>
</table></td></tr></table></body></html>`;

  return {
    to: b.email!,
    subject: SUBJECT[kind](b, site.brandName),
    text,
    html,
    replyTo: site.email,
    attachments: ics ? [{ filename: `${b.reference}.ics`, content: ics, contentType: "text/calendar; charset=utf-8" }] : undefined,
  };
}

/** Short heads-up for the restaurant inbox. */
export function staffEmail(kind: Kind, b: StoredBooking, site: SiteSettings, to: string): Mail {
  const label = kind === "requested" ? "New booking request" : kind === "updated" ? "Booking changed by guest" : "Booking cancelled by guest";
  const lines = [
    `${label}: ${b.reference}`,
    `${formatLongDate(b.date)} at ${b.time} · ${b.guests} guests`,
    `${b.name} · ${b.phone}${b.email ? ` · ${b.email}` : ""}`,
    b.seating ? `Seating: ${b.seating}` : "",
    b.occasion ? `Occasion: ${b.occasion}` : "",
    b.notes ? `Notes: ${b.notes}` : "",
    b.preorderTotal > 0 ? `Pre-order: ${formatINR(b.preorderTotal)} (see the order board)` : "",
  ].filter(Boolean);
  return {
    to,
    subject: `${label} · ${b.reference} · ${b.guests} guests ${b.date} ${b.time}`,
    text: lines.join("\n"),
    html: `<pre style="font:14px/1.5 Helvetica,Arial,sans-serif">${lines.map(escapeHtml).join("\n")}</pre>`,
    replyTo: b.email ?? undefined,
  };
}
