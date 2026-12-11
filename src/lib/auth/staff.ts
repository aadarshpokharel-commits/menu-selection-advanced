import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/public";

export type StaffAccess = { ok: true; mode: "dev-open" } | { ok: false; status: 401 | 503; message: string };

/**
 * Who may use staff tools (the order board, and the admin panel in Phase 6).
 *
 * Until staff sign-in lands in Phase 6:
 *  - local development without Supabase: open, so the board can be tried with in-memory data;
 *  - Supabase configured, or a production build: closed. Real order data is never
 *    shown without a signed-in staff account.
 */
export function staffAccess(): StaffAccess {
  if (!isSupabaseConfigured() && process.env.NODE_ENV !== "production") return { ok: true, mode: "dev-open" };
  return { ok: false, status: 401, message: "Staff sign-in arrives with the admin panel (Phase 6). The order board stays locked until then." };
}
