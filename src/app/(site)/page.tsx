import { HeroShell } from "@/components/layout/HeroShell";
import { Hero } from "@/components/sections/Hero";
import { TableBuilder } from "@/components/sections/TableBuilder";
import { KitchenBanner } from "@/components/sections/KitchenBanner";
import { DiningGallery } from "@/components/sections/DiningGallery";
import { MenuBook, type BookSpread } from "@/components/sections/MenuBook";
import { BookingSection } from "@/components/sections/BookingSection";
import { CocktailBar } from "@/components/sections/CocktailBar";
import { SpecialPromo } from "@/components/sections/SpecialPromo";
import { EventsCarousel } from "@/components/sections/EventsCarousel";
import { SplitStations } from "@/components/sections/SplitStations";
import { cocktailNights, stationMarquee } from "@/data/content";
import type { Category, Drink, MenuItem } from "@/data/types";
import { photo } from "@/data/photos";
import { getDrinks, getEvents, getGallery, getHeroDishes, getMenu, getPartyBoxes, getSpecial } from "@/lib/data/queries";

function buildSpreads(categories: Category[], items: MenuItem[], drinks: Drink[]): BookSpread[] {
  const welcome: BookSpread = {
    id: "welcome",
    tab: "Welcome",
    title: "Welcome",
    stamp: "欢迎",
    line: "Pull up a stool. The wok is already hot.",
    art: { motif: "lantern", tone: ["#2A0607", "#7E0C2D"], accent: "#F4B41A" },
    image: photo("scenes", "book-welcome"),
    rows: [],
    welcome: true,
  };
  const cats: BookSpread[] = categories.map((c) => ({
    id: c.id,
    tab: c.name,
    title: c.name,
    stamp: c.stamp,
    line: c.bookLine,
    art: c.bookArt,
    image: c.bookPageImage,
    rows: items.filter((m) => m.categoryId === c.id).map((m) => ({
      id: m.id,
      kind: "dish",
      name: m.name,
      description: m.description,
      pricePaise: m.pricePaise,
      tags: m.dietaryTags,
      available: m.isAvailable,
    })),
  }));
  const drinksPage: BookSpread = {
    id: "drinks",
    tab: "Drinks",
    title: "Drinks",
    stamp: "饮品",
    line: "Cocktails built on tea, and teas worth sitting over.",
    art: { motif: "coupe", tone: ["#4A1208", "#E06A1A"], accent: "#F4A21A" },
    rows: drinks.map((d) => ({ id: d.id, kind: "drink", name: d.name, description: d.ingredients, pricePaise: d.pricePaise, tags: [], available: d.isAvailable })),
  };
  return [welcome, ...cats, drinksPage];
}

export default async function Home() {
  const [{ categories, items }, heroDishes, drinks, gallery, boxes, events, special] = await Promise.all([
    getMenu(),
    getHeroDishes(),
    getDrinks(),
    getGallery(),
    getPartyBoxes(),
    getEvents(),
    getSpecial(),
  ]);
  const cocktails = drinks.filter((d) => d.kind === "cocktail");
  return (
    <>
      <HeroShell>
        <Hero dishes={heroDishes} />
      </HeroShell>
      <TableBuilder categories={categories} items={items} drinks={drinks} />
      <KitchenBanner />
      <DiningGallery items={gallery} boxes={boxes} />
      <MenuBook spreads={buildSpreads(categories, items, drinks)} />
      <BookingSection />
      <CocktailBar drinks={cocktails} nights={cocktailNights} />
      {special && <SpecialPromo promo={special} />}
      <EventsCarousel events={events} />
      <SplitStations marquee={stationMarquee} />
    </>
  );
}
