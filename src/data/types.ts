/**
 * Shapes mirror the Phase 3 Postgres tables (camelCase here, snake_case in SQL).
 * Prices are integers in paise (₹1 = 100 paise).
 */

export type DietaryTag = "v" | "vg" | "spicy" | "nuts" | "gf";

/** Illustration recipe used until real photos are uploaded (image_url is null). */
export type DishArtSpec = {
  bowl: "white" | "black" | "celadon" | "blue";
  base: string;
  base2: string;
  piece: "dumpling" | "prawn" | "chunk" | "floret" | "noodle" | "ball" | "slice" | "rice" | "pudding" | "bun" | "pancake";
  pieceColor: string;
  pieceColor2?: string;
  garnish?: ("scallion" | "sesame" | "chili" | "oil" | "peanut" | "herb" | "pepper" | "mango")[];
  count?: number;
};

export type PhotoMotif =
  | "flames"
  | "steamer"
  | "coupe"
  | "rocks"
  | "highball"
  | "spritz"
  | "lantern"
  | "teapot"
  | "noodles"
  | "bar"
  | "duck"
  | "sun"
  | "dish";

export type PhotoArtSpec = {
  motif: PhotoMotif;
  /** gradient stops for the backdrop */
  tone: [string, string];
  /** liquid / highlight colour */
  accent?: string;
  dish?: DishArtSpec;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  /** Chinese character stamp shown on the menu book page */
  stamp: string;
  /** Short line for the menu book's photo page */
  bookLine: string;
  bookPageImage: string | null;
  bookArt: PhotoArtSpec;
};

export type IngredientTag = { label: string; color: string };

export type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  pricePaise: number;
  imageUrl: string | null;
  spiceLevel: 0 | 1 | 2 | 3 | 4 | 5;
  dietaryTags: DietaryTag[];
  isAvailable: boolean;
  isFeatured: boolean;
  heroOrder: number | null;
  ingredientTags: IngredientTag[];
  sortOrder: number;
  /** Hero-only copy */
  flavor?: string;
  heroTitle?: [string, string];
  art: DishArtSpec;
};

export type Drink = {
  id: string;
  number: string;
  name: string;
  ingredients: string;
  pricePaise: number;
  imageUrl: string | null;
  kind: "cocktail" | "tea" | "zero";
  isAvailable: boolean;
  sortOrder: number;
  art: PhotoArtSpec;
};

export type PartyBox = {
  id: string;
  name: string;
  serves: number;
  description: string;
  pricePaise: number;
  imageUrl: string | null;
  art: PhotoArtSpec;
};

export type GalleryItem = {
  id: string;
  title: string;
  caption: string;
  group: "Food & Drinks" | "Celebrations" | "Tea Pairings";
  imageUrl: string | null;
  art: PhotoArtSpec;
};

export type BarEvent = {
  id: string;
  title: string;
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
  time: string;
  blurb: string;
  cta: "RSVP" | "Book";
  imageUrl: string | null;
  isActive: boolean;
  art: PhotoArtSpec;
};

export type SpecialPromo = {
  id: string;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  eyebrow: string;
  title: string;
  line: string;
  badge: string;
  itemIds: string[];
  imageUrl: string | null;
  art: DishArtSpec;
};
