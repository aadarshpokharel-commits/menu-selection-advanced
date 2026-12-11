/**
 * Single source of truth for brand copy, contact details and hours.
 * Rename the restaurant, change the address or hours here.
 * In Phase 3 these values move to the `site_settings` / `promos` tables;
 * this file then becomes the fallback used when the database is unreachable.
 */

export type NavLink = { label: string; href: string };
export type HoursRow = { days: string; lunch?: string; dinner: string };
export type FooterColumn = { title: string; links: NavLink[] };

export const siteConfig = {
  brand: {
    name: "The Wok",
    shortName: "Wok",
    tagline: "Fired by the wok",
    eyebrow: "The Wok · Fired to order",
    description:
      "A wok-fired kitchen and cocktail bar by the sea. Dim sum, roast and noodles cooked over serious flame, with tea pairings and nightly bar sessions.",
  },

  nav: [
    { label: "Menu", href: "/#menu" },
    { label: "Drinks", href: "/#drinks" },
    { label: "Events", href: "/#events" },
    { label: "Book a Table", href: "/#book" },
    { label: "Contact", href: "/#contact" },
  ] satisfies NavLink[],

  bookCta: { label: "Book a Table", href: "/#book" },
  accountHref: "/admin",

  tickerItems: [
    "New brunch, Saturday and Sunday",
    "Covered tables open tonight",
    "Private beach cabanas for celebrations",
    "Tea pairings menu now pouring",
    "Live wok station evenings",
  ],

  contact: {
    addressLines: ["Beach Plaza", "Seafront Promenade", "Your City"],
    phone: "+91 98765 43210",
    phoneHref: "tel:+919876543210",
    email: "hello@thewok.example",
    instagram: { handle: "@thewok", href: "https://instagram.com/" },
  },

  hours: [
    { days: "Mon – Thu", lunch: "12:00 – 15:30", dinner: "18:30 – 23:00" },
    { days: "Fri – Sat", lunch: "12:00 – 16:00", dinner: "18:30 – 00:30" },
    { days: "Sun", lunch: "11:00 – 16:00", dinner: "18:30 – 22:30" },
  ] satisfies HoursRow[],

  footer: {
    heading: "Let's Raise a Glass Together.",
    columns: [
      {
        title: "Explore",
        links: [
          { label: "Food menu", href: "/#menu" },
          { label: "Drinks", href: "/#drinks" },
          { label: "Events", href: "/#events" },
          { label: "Gallery", href: "/#gallery" },
        ],
      },
      {
        title: "Reservations",
        links: [
          { label: "Book a table", href: "/#book" },
          { label: "Book the bar", href: "/#book" },
          { label: "Group enquiries", href: "/#contact" },
        ],
      },
    ] satisfies FooterColumn[],
    legal: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ] satisfies NavLink[],
    credit: { label: "Built by Your Studio", href: "#" },
  },

  /** Splash timings (ms): shown once per browser session. */
  splash: { minMs: 1600, maxMs: 3000 },
} as const;

export type SiteConfig = typeof siteConfig;
