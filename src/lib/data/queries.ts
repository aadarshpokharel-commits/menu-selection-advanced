import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicSupabase } from "@/lib/supabase/public";
import type { BarEvent, Category, DishArtSpec, Drink, GalleryItem, MenuItem, PartyBox, PhotoArtSpec, SpecialPromo } from "@/data/types";
import type { BookingConfig, OpeningHours, Pricing, SiteData, SiteSettings } from "./types";
import * as seed from "./seed";

/**
 * Read side of the site. Every function is cached with `"use cache"` and tagged,
 * so the admin panel (Phase 6) can call `updateTag(TAGS.menu)` after an edit and
 * the change shows on the next request. Without Supabase env vars, the same
 * functions return the seed data in src/data, so the site still runs locally.
 */
export const TAGS = {
  menu: "menu",
  drinks: "drinks",
  boxes: "party-boxes",
  gallery: "gallery",
  events: "events",
  promos: "promos",
  site: "site-settings",
  booking: "booking-settings",
} as const;

class DataError extends Error {
  constructor(what: string, cause: unknown) {
    super(`Could not load ${what} from Supabase: ${cause instanceof Error ? cause.message : JSON.stringify(cause)}`);
    this.name = "DataError";
  }
}

const FALLBACK_ART: PhotoArtSpec = { motif: "flames", tone: ["#1F0607", "#7A1E10"], accent: "#FF7A1A" };
const FALLBACK_DISH: DishArtSpec = { bowl: "white", base: "#E9D2B0", base2: "#B89A6A", piece: "chunk", pieceColor: "#C98A4A", count: 8 };

/* ------------------------------------------------------------------ menu */

type CategoryRow = { id: string; slug: string; name: string; sort_order: number; stamp: string | null; book_line: string | null; book_page_image: string | null; book_art: PhotoArtSpec | null };
type MenuRow = {
  slug: string;
  category_id: string;
  name: string;
  description: string;
  price_paise: number;
  image_url: string | null;
  spice_level: number;
  dietary_tags: string[];
  is_available: boolean;
  is_featured: boolean;
  hero_order: number | null;
  ingredient_tags: MenuItem["ingredientTags"] | null;
  flavor: string | null;
  hero_title: string[] | null;
  art: DishArtSpec | null;
  sort_order: number;
};

export async function getMenu(): Promise<{ categories: Category[]; items: MenuItem[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.menu);

  const db = publicSupabase();
  if (!db) return seed.menu();

  const [cats, items] = await Promise.all([
    db.from("categories").select("id, slug, name, sort_order, stamp, book_line, book_page_image, book_art").order("sort_order"),
    db
      .from("menu_items")
      .select("slug, category_id, name, description, price_paise, image_url, spice_level, dietary_tags, is_available, is_featured, hero_order, ingredient_tags, flavor, hero_title, art, sort_order")
      .order("sort_order"),
  ]);
  if (cats.error) throw new DataError("categories", cats.error);
  if (items.error) throw new DataError("menu items", items.error);

  const categories: Category[] = (cats.data as CategoryRow[]).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    sortOrder: c.sort_order,
    stamp: c.stamp ?? "",
    bookLine: c.book_line ?? "",
    bookPageImage: c.book_page_image,
    bookArt: c.book_art ?? FALLBACK_ART,
  }));

  return {
    categories,
    items: (items.data as MenuRow[]).map((m) => ({
      id: m.slug,
      categoryId: m.category_id,
      name: m.name,
      description: m.description,
      pricePaise: m.price_paise,
      imageUrl: m.image_url,
      spiceLevel: Math.min(5, Math.max(0, m.spice_level)) as MenuItem["spiceLevel"],
      dietaryTags: m.dietary_tags as MenuItem["dietaryTags"],
      isAvailable: m.is_available,
      isFeatured: m.is_featured,
      heroOrder: m.hero_order,
      ingredientTags: m.ingredient_tags ?? [],
      sortOrder: m.sort_order,
      flavor: m.flavor ?? undefined,
      heroTitle: m.hero_title?.length === 2 ? [m.hero_title[0], m.hero_title[1]] : undefined,
      art: m.art ?? FALLBACK_DISH,
    })),
  };
}

export async function getHeroDishes(): Promise<MenuItem[]> {
  const { items } = await getMenu();
  return items
    .filter((m) => m.isFeatured && m.heroOrder != null && m.isAvailable)
    .sort((a, b) => (a.heroOrder ?? 0) - (b.heroOrder ?? 0));
}

/* ---------------------------------------------------------------- drinks */

type DrinkRow = { slug: string; number_label: string; name: string; description: string; kind: Drink["kind"]; price_paise: number; image_url: string | null; is_available: boolean; art: PhotoArtSpec | null; sort_order: number };

export async function getDrinks(): Promise<Drink[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.drinks);

  const db = publicSupabase();
  if (!db) return seed.drinks();
  const { data, error } = await db
    .from("drinks")
    .select("slug, number_label, name, description, kind, price_paise, image_url, is_available, art, sort_order")
    .order("sort_order");
  if (error) throw new DataError("drinks", error);
  return (data as DrinkRow[]).map((d) => ({
    id: d.slug,
    number: d.number_label,
    name: d.name,
    ingredients: d.description,
    kind: d.kind,
    pricePaise: d.price_paise,
    imageUrl: d.image_url,
    isAvailable: d.is_available,
    sortOrder: d.sort_order,
    art: d.art ?? FALLBACK_ART,
  }));
}

/* ----------------------------------------------------------- party boxes */

type BoxRow = { slug: string; name: string; serves: number; description: string; price_paise: number; image_url: string | null; art: PhotoArtSpec | null; is_available: boolean };

export async function getPartyBoxes(): Promise<PartyBox[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.boxes);

  const db = publicSupabase();
  if (!db) return seed.partyBoxes();
  const { data, error } = await db
    .from("party_boxes")
    .select("slug, name, serves, description, price_paise, image_url, art, is_available")
    .eq("is_available", true)
    .order("sort_order");
  if (error) throw new DataError("party boxes", error);
  return (data as BoxRow[]).map((b) => ({ id: b.slug, name: b.name, serves: b.serves, description: b.description, pricePaise: b.price_paise, imageUrl: b.image_url, art: b.art ?? FALLBACK_ART }));
}

/* --------------------------------------------------------------- gallery */

type GalleryRow = { slug: string; title: string; caption: string; group_label: GalleryItem["group"]; image_url: string | null; art: PhotoArtSpec | null };

export async function getGallery(): Promise<GalleryItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.gallery);

  const db = publicSupabase();
  if (!db) return seed.gallery();
  const { data, error } = await db.from("gallery_items").select("slug, title, caption, group_label, image_url, art").eq("is_active", true).order("sort_order");
  if (error) throw new DataError("gallery", error);
  return (data as GalleryRow[]).map((g) => ({ id: g.slug, title: g.title, caption: g.caption, group: g.group_label, imageUrl: g.image_url, art: g.art ?? FALLBACK_ART }));
}

/* ---------------------------------------------------------------- events */

type EventRow = { slug: string; title: string; weekday: number | null; event_date: string | null; time_label: string; blurb: string; cta: BarEvent["cta"]; image_url: string | null; is_active: boolean; art: PhotoArtSpec | null };

/** Active events in week order, Monday first (one-off dates use their weekday). */
export async function getEvents(): Promise<BarEvent[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.events);

  const db = publicSupabase();
  if (!db) return seed.events();
  const { data, error } = await db.from("events").select("slug, title, weekday, event_date, time_label, blurb, cta, image_url, is_active, art").eq("is_active", true).order("sort_order");
  if (error) throw new DataError("events", error);
  const order = (d: number) => (d + 6) % 7;
  return (data as EventRow[])
    .map((e) => ({
      id: e.slug,
      title: e.title,
      weekday: e.weekday ?? new Date(`${e.event_date}T12:00:00`).getDay(),
      time: e.time_label,
      blurb: e.blurb,
      cta: e.cta,
      imageUrl: e.image_url,
      isActive: e.is_active,
      art: e.art ?? FALLBACK_ART,
    }))
    .sort((a, b) => order(a.weekday) - order(b.weekday));
}

/* ---------------------------------------------------------------- promos */

type PromoRow = { id: string; kind: "ticker" | "special"; text: string; eyebrow: string | null; title: string | null; badge: string | null; image_url: string | null; art: DishArtSpec | null; item_slugs: string[]; starts_at: string | null; ends_at: string | null; is_active: boolean };

async function getPromos(): Promise<PromoRow[] | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.promos);

  const db = publicSupabase();
  if (!db) return null;
  const { data, error } = await db
    .from("promos")
    .select("id, kind, text, eyebrow, title, badge, image_url, art, item_slugs, starts_at, ends_at, is_active")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw new DataError("promos", error);
  return data as PromoRow[];
}

/**
 * Today's special, if one is switched on. The start/end window is checked
 * against the time this cache entry was built; with the `hours` profile it
 * flips within an hour of the boundary (or immediately after an admin edit).
 */
export async function getSpecial(): Promise<SpecialPromo | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.promos);

  const rows = await getPromos();
  const now = new Date();
  const candidates: SpecialPromo[] = rows
    ? rows
        .filter((p) => p.kind === "special")
        .map((p) => ({
          id: p.id,
          isActive: p.is_active,
          startsAt: p.starts_at,
          endsAt: p.ends_at,
          eyebrow: p.eyebrow ?? "Today's",
          title: p.title ?? "Special food menu",
          line: p.text,
          badge: p.badge ?? "This weekend only",
          itemIds: p.item_slugs,
          imageUrl: p.image_url,
          art: p.art ?? FALLBACK_DISH,
        }))
    : [seed.special()];
  return (
    candidates.find(
      (p) => p.isActive && (!p.startsAt || now >= new Date(p.startsAt)) && (!p.endsAt || now <= new Date(p.endsAt)),
    ) ?? null
  );
}

/* -------------------------------------------------------------- settings */

type SiteRow = {
  brand_name: string;
  tagline: string;
  eyebrow: string;
  description: string;
  address_lines: string[];
  phone: string;
  email: string;
  hours: SiteSettings["hours"];
  social: { instagram?: { handle: string; href: string } };
  footer_heading: string;
  credit_label: string | null;
  credit_href: string | null;
  theme_colors: Record<string, string>;
};

type BookingRow = {
  opening_hours: Record<string, { lunch: [string, string]; dinner: [string, string] } | null>;
  slot_minutes: number;
  max_covers_per_slot: number;
  max_party_size: number;
  large_party_from: number;
  booking_window_days: number;
  seating_options: BookingConfig["seatingOptions"];
  occasions: string[];
  closed_dates: string[];
  minimum_preorder_per_guest_paise: number;
  gst_percent: number | string;
  service_charge_enabled: boolean;
  service_charge_percent: number | string;
  takeaway_enabled: boolean;
  timezone: string;
  min_notice_minutes: number;
};

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

export async function getSiteData(): Promise<SiteData> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.site, TAGS.booking, TAGS.promos);

  const db = publicSupabase();
  if (!db) return seed.siteData();

  const [site, booking, promos] = await Promise.all([
    db
      .from("site_settings")
      .select("brand_name, tagline, eyebrow, description, address_lines, phone, email, hours, social, footer_heading, credit_label, credit_href, theme_colors")
      .eq("id", 1)
      .single(),
    db
      .from("booking_settings")
      .select("opening_hours, slot_minutes, max_covers_per_slot, max_party_size, large_party_from, booking_window_days, seating_options, occasions, closed_dates, minimum_preorder_per_guest_paise, gst_percent, service_charge_enabled, service_charge_percent, takeaway_enabled, timezone, min_notice_minutes")
      .eq("id", 1)
      .single(),
    getPromos(),
  ]);
  if (site.error) throw new DataError("site settings", site.error);
  if (booking.error) throw new DataError("booking settings", booking.error);

  const s = site.data as SiteRow;
  const b = booking.data as BookingRow;
  const hours: OpeningHours = {};
  for (let d = 0; d < 7; d++) hours[d] = b.opening_hours[String(d)] ?? null;

  return {
    site: {
      brandName: s.brand_name,
      tagline: s.tagline,
      eyebrow: s.eyebrow,
      description: s.description,
      addressLines: s.address_lines,
      phone: s.phone,
      phoneHref: telHref(s.phone),
      email: s.email,
      hours: s.hours,
      instagram: s.social.instagram ?? { handle: "", href: "" },
      footerHeading: s.footer_heading,
      credit: { label: s.credit_label ?? "", href: s.credit_href ?? "#" },
      themeColors: s.theme_colors,
      tickerItems: (promos ?? []).filter((p) => p.kind === "ticker").map((p) => p.text),
    },
    booking: {
      hours,
      slotMinutes: b.slot_minutes,
      maxCoversPerSlot: b.max_covers_per_slot,
      maxPartySize: b.max_party_size,
      largePartyFrom: b.large_party_from,
      bookingWindowDays: b.booking_window_days,
      seatingOptions: b.seating_options,
      occasions: b.occasions,
      closedDates: b.closed_dates,
      minimumPreorderPerGuestPaise: b.minimum_preorder_per_guest_paise,
      takeawayEnabled: b.takeaway_enabled,
      timezone: b.timezone,
      minNoticeMinutes: b.min_notice_minutes,
    },
    pricing: {
      gstPercent: Number(b.gst_percent),
      serviceChargeEnabled: b.service_charge_enabled,
      serviceChargePercent: Number(b.service_charge_percent),
    } satisfies Pricing,
  };
}

/** Copyright year, computed when the cache entry is built (Cache Components disallow a bare `new Date()` in render). */
export async function getCurrentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
