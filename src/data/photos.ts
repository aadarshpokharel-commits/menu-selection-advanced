import { PHOTOS } from "./photos.generated";

export type PhotoSection = "menu" | "drinks" | "boxes" | "gallery" | "events" | "special" | "scenes";

/** Path of the bundled photo for an item, if one exists in public/images/<section>/<id>.* */
export function photo(section: PhotoSection, id: string): string | null {
  return PHOTOS[`${section}/${id}`] ?? null;
}

/** Fill in `imageUrl` from bundled photos where the item has none of its own. */
export function withPhotos<T extends { id: string; imageUrl: string | null }>(section: PhotoSection, items: T[]): T[] {
  return items.map((i) => (i.imageUrl ? i : { ...i, imageUrl: photo(section, i.id) }));
}
