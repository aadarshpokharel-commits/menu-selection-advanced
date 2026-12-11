import { pricing } from "@/data/booking";

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** 44500 → "₹445" ; 308500 → "₹3,085" */
export function formatINR(paise: number) {
  return `₹${inr.format(Math.round(paise / 100))}`;
}

export type Totals = { subtotal: number; tax: number; service: number; total: number };

/** All values in paise. The server re-runs this against database prices in Phase 5. */
export function computeTotals(subtotal: number, opts = pricing): Totals {
  const service = opts.serviceChargeEnabled ? Math.round((subtotal * opts.serviceChargePercent) / 100) : 0;
  const tax = Math.round(((subtotal + service) * opts.gstPercent) / 100);
  return { subtotal, tax, service, total: subtotal + service + tax };
}
