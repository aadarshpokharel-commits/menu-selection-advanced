"use client";

import { clsx } from "clsx";
import { cart, useCart } from "@/lib/cart";
import { computeTotals, formatINR } from "@/lib/money";
import { useSiteData } from "@/components/providers/SiteData";
import { Button } from "@/components/ui/Button";
import { QtyControl } from "./QtyControl";

export function goToBooking() {
  cart.close();
  requestAnimationFrame(() => document.getElementById("book")?.scrollIntoView({ behavior: "smooth" }));
}

/** Line items + totals. Used in the desktop "Your Table" card and the mobile sheet. */
export function CartSummary({ tone = "light", className, compact }: { tone?: "light" | "dark"; className?: string; compact?: boolean }) {
  const { lines, count, subtotal } = useCart();
  const { pricing, booking } = useSiteData();
  const totals = computeTotals(subtotal, pricing);
  const muted = tone === "light" ? "text-ink/60" : "text-paper/65";

  return (
    <div className={clsx("flex min-h-0 flex-col", className)}>
      {lines.length === 0 ? (
        <p className={clsx("py-6 text-sm", muted)}>Your table is empty. Add a few plates and we will have them ready when you sit down.</p>
      ) : (
        <ul className={clsx("no-scrollbar -mx-1 min-h-0 flex-1 divide-y overflow-y-auto px-1", tone === "light" ? "divide-ink/10" : "divide-paper/10", compact ? "max-h-[18svh]" : "max-h-[40vh]")}>
          {lines.map((l) => (
            <li key={l.key} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{l.name}</p>
                <p className={clsx("text-xs tabular-nums", muted)}>
                  {formatINR(l.unitPaise)} × {l.qty} = {formatINR(l.unitPaise * l.qty)}
                </p>
              </div>
              <QtyControl item={l} size="sm" tone={tone} />
            </li>
          ))}
        </ul>
      )}

      <dl className={clsx("mt-3 space-y-1 border-t pt-3 text-sm", tone === "light" ? "border-ink/10" : "border-paper/15")}>
        <div className={clsx("flex justify-between", muted)}>
          <dt>Subtotal ({count} {count === 1 ? "item" : "items"})</dt>
          <dd className="tabular-nums">{formatINR(totals.subtotal)}</dd>
        </div>
        {totals.service > 0 && (
          <div className={clsx("flex justify-between", muted)}>
            <dt>Service charge ({pricing.serviceChargePercent}%)</dt>
            <dd className="tabular-nums">{formatINR(totals.service)}</dd>
          </div>
        )}
        <div className={clsx("flex justify-between", muted)}>
          <dt>GST ({pricing.gstPercent}%)</dt>
          <dd className="tabular-nums">{formatINR(totals.tax)}</dd>
        </div>
        <div className="flex items-end justify-between pt-1">
          <dt className="eyebrow">Total</dt>
          <dd className="display text-4xl tabular-nums" aria-live="polite" aria-atomic="true">
            {formatINR(totals.total)}
          </dd>
        </div>
      </dl>

      <Button arrow size={compact ? "md" : "lg"} className="mt-4 w-full" onClick={goToBooking} disabled={count === 0}>
        Order with my booking
      </Button>
      {booking.takeawayEnabled && (
        <button
          type="button"
          onClick={() => cart.open("checkout")}
          disabled={count === 0}
          className={clsx("mt-2 w-full rounded-full py-2 text-sm font-semibold underline underline-offset-4 disabled:opacity-40", tone === "light" ? "text-ink/75 hover:text-crimson" : "text-paper/80 hover:text-mustard")}
        >
          Order without a booking: takeaway or at your table
        </button>
      )}
      <p className={clsx("mt-1 text-center text-xs", muted, compact && "hidden")}>Final prices are confirmed by the restaurant when you order.</p>
    </div>
  );
}
