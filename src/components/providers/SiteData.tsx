"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { SiteData } from "@/lib/data/types";

const Ctx = createContext<SiteData | null>(null);

/** Settings loaded once in the root layout (from Supabase, or seed data) for client components. */
export function SiteDataProvider({ value, children }: { value: SiteData; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSiteData(): SiteData {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSiteData must be used inside <SiteDataProvider>");
  return v;
}
