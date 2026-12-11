import type { BarEvent, Drink, GalleryItem, PartyBox, SpecialPromo } from "./types";
import { photo, withPhotos } from "./photos";

/* ---------------- Drinks ---------------- */
export const drinks: Drink[] = withPhotos("drinks", [
  {
    id: "jasmine-negroni",
    number: "01",
    name: "Jasmine Negroni",
    ingredients: "Jasmine-infused gin, Campari, sweet vermouth",
    pricePaise: 79500,
    imageUrl: null,
    kind: "cocktail",
    isAvailable: true,
    sortOrder: 1,
    art: { motif: "rocks", tone: ["#3B0D0F", "#A8123E"], accent: "#D8352A" },
  },
  {
    id: "oolong-fashioned",
    number: "02",
    name: "Oolong Fashioned",
    ingredients: "Oolong-washed bourbon, demerara, orange bitters",
    pricePaise: 84500,
    imageUrl: null,
    kind: "cocktail",
    isAvailable: true,
    sortOrder: 2,
    art: { motif: "rocks", tone: ["#1F0607", "#6B3A12"], accent: "#C8781E" },
  },
  {
    id: "yuzu-sunset",
    number: "03",
    name: "Yuzu Sunset",
    ingredients: "Tequila, yuzu, blood orange, chilli salt rim",
    pricePaise: 74500,
    imageUrl: null,
    kind: "cocktail",
    isAvailable: true,
    sortOrder: 3,
    art: { motif: "coupe", tone: ["#4A1208", "#E06A1A"], accent: "#F4A21A" },
  },
  {
    id: "lychee-spritz",
    number: "04",
    name: "Lychee Spritz",
    ingredients: "Lychee, elderflower, prosecco, soda",
    pricePaise: 69500,
    imageUrl: null,
    kind: "cocktail",
    isAvailable: true,
    sortOrder: 4,
    art: { motif: "spritz", tone: ["#3B0D0F", "#C24A6A"], accent: "#F6C8D0" },
  },
  {
    id: "plum-smoke-sour",
    number: "05",
    name: "Plum Smoke Sour",
    ingredients: "Umeshu, smoked whisky, lemon, egg white",
    pricePaise: 77500,
    imageUrl: null,
    kind: "cocktail",
    isAvailable: true,
    sortOrder: 5,
    art: { motif: "coupe", tone: ["#1F0607", "#5A1A3A"], accent: "#B04A7A" },
  },
  {
    id: "ginger-highball",
    number: "06",
    name: "Ginger Highball",
    ingredients: "Japanese whisky, fresh ginger, lemongrass soda",
    pricePaise: 64500,
    imageUrl: null,
    kind: "cocktail",
    isAvailable: true,
    sortOrder: 6,
    art: { motif: "highball", tone: ["#2A0E0A", "#B0762A"], accent: "#F4D27A" },
  },
  {
    id: "jasmine-pearl-pot",
    number: "T1",
    name: "Jasmine Pearl (pot)",
    ingredients: "Hand-rolled green tea, jasmine blossom",
    pricePaise: 29500,
    imageUrl: null,
    kind: "tea",
    isAvailable: true,
    sortOrder: 7,
    art: { motif: "teapot", tone: ["#24301F", "#6E7A3A"], accent: "#E9D2B0" },
  },
  {
    id: "iron-goddess-oolong",
    number: "T2",
    name: "Iron Goddess Oolong (pot)",
    ingredients: "Roasted Tieguanyin, orchid finish",
    pricePaise: 34500,
    imageUrl: null,
    kind: "tea",
    isAvailable: true,
    sortOrder: 8,
    art: { motif: "teapot", tone: ["#2A140A", "#7A4A1E"], accent: "#E9D2B0" },
  },
  {
    id: "salted-lime-soda",
    number: "Z1",
    name: "Salted Lime Soda",
    ingredients: "Fresh lime, sea salt, soda (zero proof)",
    pricePaise: 19500,
    imageUrl: null,
    kind: "zero",
    isAvailable: true,
    sortOrder: 9,
    art: { motif: "highball", tone: ["#1F2A14", "#5E8A2A"], accent: "#D8F0A0" },
  },
]);

export const cocktails = () => drinks.filter((d) => d.kind === "cocktail").sort((a, b) => a.sortOrder - b.sortOrder);

export const cocktailNights = ["Lychee Spritz", "Champagne Nights", "Sunset Sessions", "Neon Fridays", "Tea & Tonic", "Wok & Roll"];

/* ---------------- Party boxes ---------------- */
export const partyBoxes: PartyBox[] = withPhotos("boxes", [
  {
    id: "dim-sum-party-box",
    name: "Dim Sum Party Box",
    serves: 4,
    description: "24 pieces across siu mai, har gow, potstickers and bao",
    pricePaise: 245000,
    imageUrl: null,
    art: {
      motif: "steamer",
      tone: ["#3B0D0F", "#8A3A1E"],
      accent: "#E9D2B0",
    },
  },
  {
    id: "wok-box",
    name: "Wok Box",
    serves: 2,
    description: "Kung pao prawns, black pepper chicken, garlic broccoli, fried rice",
    pricePaise: 165000,
    imageUrl: null,
    art: { motif: "flames", tone: ["#1F0607", "#7A1E10"], accent: "#FF7A1A" },
  },
  {
    id: "roast-platter",
    name: "Roast Platter",
    serves: 6,
    description: "Half duck, crispy pork belly, char siu, pancakes and sauces",
    pricePaise: 395000,
    imageUrl: null,
    art: { motif: "duck", tone: ["#2B0A0B", "#9A3A16"], accent: "#D9822B" },
  },
]);

/* ---------------- Gallery ---------------- */
export const gallery: GalleryItem[] = withPhotos("gallery", [
  { id: "g1", title: "Wok hei", caption: "Flames up to the hood, rice in the air.", group: "Food & Drinks", imageUrl: null, art: { motif: "flames", tone: ["#1F0607", "#7A1E10"], accent: "#FF7A1A" } },
  { id: "g2", title: "Morning folds", caption: "Every dumpling pleated by hand before noon.", group: "Food & Drinks", imageUrl: null, art: { motif: "steamer", tone: ["#3B0D0F", "#8A4A2A"], accent: "#E9D2B0" } },
  { id: "g3", title: "Jasmine Negroni", caption: "Our first cocktail, still our favourite.", group: "Food & Drinks", imageUrl: null, art: { motif: "rocks", tone: ["#3B0D0F", "#A8123E"], accent: "#D8352A" } },
  { id: "g4", title: "Lantern room", caption: "Twelve seats under red paper light.", group: "Celebrations", imageUrl: null, art: { motif: "lantern", tone: ["#2A0607", "#7E0C2D"], accent: "#F4B41A" } },
  { id: "g5", title: "Beach cabanas", caption: "Private cabanas for birthdays and anniversaries.", group: "Celebrations", imageUrl: null, art: { motif: "sun", tone: ["#3B0D0F", "#E0702A"], accent: "#F4B41A" } },
  { id: "g6", title: "Noodle pull", caption: "Stretched, slapped, and into the wok.", group: "Food & Drinks", imageUrl: null, art: { motif: "noodles", tone: ["#2A0E0A", "#8A3A16"], accent: "#F4B41A" } },
  { id: "g7", title: "Tea pairings", caption: "Oolong with roast, jasmine with dim sum.", group: "Tea Pairings", imageUrl: null, art: { motif: "teapot", tone: ["#24301F", "#6E7A3A"], accent: "#E9D2B0" } },
  { id: "g8", title: "The bar at night", caption: "Low light, loud wok, cold glasses.", group: "Celebrations", imageUrl: null, art: { motif: "bar", tone: ["#1F0607", "#5A0E2A"], accent: "#F4B41A" } },
]);

/* ---------------- Events (weekday: 0 Sun … 6 Sat) ---------------- */
export const barEvents: BarEvent[] = withPhotos("events", [
  { id: "e1", title: "After Work", weekday: 2, time: "17:30 – 20:00", blurb: "Half-price dim sum baskets with any cocktail.", cta: "Book", imageUrl: null, isActive: true, art: { motif: "rocks", tone: ["#1F0607", "#6B3A12"], accent: "#C8781E" } },
  { id: "e2", title: "Duck Night", weekday: 3, time: "19:00 onwards", blurb: "Whole roast duck carved tableside, pancakes and plum.", cta: "Book", imageUrl: null, isActive: true, art: { motif: "duck", tone: ["#2B0A0B", "#9A3A16"], accent: "#D9822B" } },
  { id: "e3", title: "Chef's Choice", weekday: 4, time: "19:30 – 22:30", blurb: "Seven courses, no menu, trust the wok.", cta: "Book", imageUrl: null, isActive: true, art: { motif: "flames", tone: ["#1F0607", "#7A1E10"], accent: "#FF7A1A" } },
  { id: "e4", title: "Sunset Sessions", weekday: 5, time: "17:00 – 20:00", blurb: "DJ on the deck, Yuzu Sunsets by the jug.", cta: "RSVP", imageUrl: null, isActive: true, art: { motif: "sun", tone: ["#3B0D0F", "#E0702A"], accent: "#F4B41A" } },
  { id: "e5", title: "Book the Bar", weekday: 6, time: "Private hire", blurb: "Take over the bar for up to 40 guests.", cta: "Book", imageUrl: null, isActive: true, art: { motif: "bar", tone: ["#1F0607", "#5A0E2A"], accent: "#F4B41A" } },
  { id: "e6", title: "Slow Sundays", weekday: 0, time: "12:00 – 16:00", blurb: "Long brunch, tea pairings, nowhere to be.", cta: "RSVP", imageUrl: null, isActive: true, art: { motif: "teapot", tone: ["#24301F", "#6E7A3A"], accent: "#E9D2B0" } },
]);

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Active events in week order, Monday first. */
export function getEvents() {
  const order = (d: number) => (d + 6) % 7;
  return barEvents.filter((e) => e.isActive).sort((a, b) => order(a.weekday) - order(b.weekday));
}

/* ---------------- Today's special ---------------- */
export const special: SpecialPromo = {
  id: "weekend-special",
  isActive: true,
  startsAt: null,
  endsAt: null,
  eyebrow: "Today's",
  title: "Special food menu",
  line: "This weekend only: whole steamed sea bass, ginger and scallion, with a jasmine pearl pot.",
  badge: "Weekend only",
  itemIds: ["crystal-prawn-har-gow", "kung-pao-prawns"],
  imageUrl: photo("special", "weekend-special"),
  art: { bowl: "white", base: "#E9D2B0", base2: "#B89A6A", piece: "slice", pieceColor: "#F4E6D0", pieceColor2: "#C9A27A", garnish: ["scallion", "chili", "oil"], count: 5 },
};

export function isPromoLive(p: { isActive: boolean; startsAt: string | null; endsAt: string | null }, now = new Date()) {
  if (!p.isActive) return false;
  if (p.startsAt && now < new Date(p.startsAt)) return false;
  if (p.endsAt && now > new Date(p.endsAt)) return false;
  return true;
}

export const stationMarquee = ["Wok hei", "Dim sum", "Fired to order", "Since the first flame"];
