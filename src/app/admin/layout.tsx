import type { Metadata } from "next";
import Link from "next/link";
import { WokMark } from "@/components/brand/Logo";

export const metadata: Metadata = {
  title: { default: "Staff", template: "%s · Staff" },
  robots: { index: false, follow: false },
};

/** Staff area chrome. The full admin panel (sign-in, menu, bookings, content) arrives in Phase 6. */
export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-dvh bg-[#F1EEEA] text-ink">
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-maroon-ink text-paper">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 rounded-md" aria-label="Back to the website">
            <WokMark className="h-7 w-7" />
            <span className="display text-lg">Staff</span>
          </Link>
          <nav aria-label="Staff" className="flex gap-1 text-sm font-semibold">
            <Link href="/admin/orders" className="rounded-full bg-paper/10 px-3 py-1.5">
              Orders
            </Link>
          </nav>
        </div>
      </header>
      <main id="main">{children}</main>
    </div>
  );
}
