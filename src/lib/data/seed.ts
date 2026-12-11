import { categories, menuItems } from "@/data/menu";
import { barEvents, drinks as seedDrinks, gallery as seedGallery, partyBoxes as seedBoxes, special as seedSpecial } from "@/data/content";
import { bookingSettings, pricing } from "@/data/booking";
import { siteConfig } from "@/config/site";
import { themeColors } from "@/config/theme";
import type { SiteData } from "./types";

/** Seed data in the same shapes the Supabase queries return. Used when Supabase isn't configured. */

let warned = false;
function warnOnce() {
  if (warned || process.env.NODE_ENV === "test") return;
  warned = true;
  console.warn("[data] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY not set: serving seed data from src/data.");
}

export function menu() {
  warnOnce();
  return {
    categories: [...categories].sort((a, b) => a.sortOrder - b.sortOrder),
    items: [...menuItems].sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

export const drinks = () => [...seedDrinks].sort((a, b) => a.sortOrder - b.sortOrder);
export const partyBoxes = () => seedBoxes;
export const gallery = () => seedGallery;
export const special = () => seedSpecial;

export function events() {
  const order = (d: number) => (d + 6) % 7;
  return barEvents.filter((e) => e.isActive).sort((a, b) => order(a.weekday) - order(b.weekday));
}

export function siteData(): SiteData {
  warnOnce();
  const c = siteConfig;
  return {
    site: {
      brandName: c.brand.name,
      tagline: c.brand.tagline,
      eyebrow: c.brand.eyebrow,
      description: c.brand.description,
      addressLines: [...c.contact.addressLines],
      phone: c.contact.phone,
      phoneHref: c.contact.phoneHref,
      email: c.contact.email,
      hours: [...c.hours],
      instagram: { ...c.contact.instagram },
      footerHeading: c.footer.heading,
      credit: { ...c.footer.credit },
      themeColors: { ...themeColors },
      tickerItems: [...c.tickerItems],
    },
    booking: bookingSettings,
    pricing,
  };
}
