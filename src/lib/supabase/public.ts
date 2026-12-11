import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Anonymous, cookie-free client for reading public content on the server.
 * Safe inside `"use cache"` functions because it never touches request data.
 * Returns null when Supabase isn't configured, so the site can run on seed data.
 */
export function publicSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { "x-client-info": "the-wok-web" } },
  });
}

export const isSupabaseConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
