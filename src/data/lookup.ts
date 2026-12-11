import type { DishArtSpec } from "./types";
import { menuItems } from "./menu";
import { drinks, partyBoxes } from "./content";

const BOX_ART: DishArtSpec = { bowl: "black", base: "#D9C29A", base2: "#A88B5A", piece: "dumpling", pieceColor: "#FFF4E0", pieceColor2: "#F2DCC0", count: 6 };

/** Illustration for anything that can sit in the cart. */
export function artFor(kind: "dish" | "drink" | "box", id: string): { dish?: DishArtSpec; drinkColor?: string } {
  if (kind === "dish") return { dish: menuItems.find((m) => m.id === id)?.art };
  if (kind === "drink") return { drinkColor: drinks.find((d) => d.id === id)?.art.accent ?? "#F4B41A" };
  if (partyBoxes.some((b) => b.id === id)) return { dish: BOX_ART };
  return {};
}
