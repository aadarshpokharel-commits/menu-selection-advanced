"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import type { PublicOrder } from "@/lib/orders/service";
import { formatLongDate } from "@/lib/booking/time";
import { formatINR } from "@/lib/money";
import { useSiteData } from "@/components/providers/SiteData";

const STEPS = [
  { key: "new", label: "Received" },
  { key: "preparing", label: "In the wok" },
  { key: "ready", label: "Ready" },
  { key: "completed", label: "Done" },
] as const;

const TYPE_LABEL: Record<PublicOrder["type"], string> = { preorder: "Pre-order", takeaway: "Takeaway", dine_in: "At your table" };

function headline(o: PublicOrder) {
  if (o.status === "cancelled") return "This order was cancelled";
  if (o.type === "preorder" && o.status === "new") return "Pre-order saved";
  if (o.status === "ready") return o.type === "takeaway" ? "Ready to collect" : "On its way to you";
  if (o.status === "completed") return "Enjoy your meal";
  if (o.status === "preparing") return "Cooking now";
  return "Order received";
}

/** Guest view of an order; polls for kitchen updates while it's in progress. */
export function OrderStatusView({ token, initial }: { token: string; initial: PublicOrder }) {
  const { site } = useSiteData();
  const [o, setO] = useState(initial);
  const live = o.status === "new" || o.status === "preparing" || o.status === "ready";

  useEffect(() => {
    if (!live) return;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch(`/api/orders/${token}`, { cache: "no-store" });
        if (r.ok) setO((await r.json()).order);
      } catch {}
    };
    const t = window.setInterval(tick, 15_000);
    return () => window.clearInterval(t);
  }, [live, token]);

  const stepIndex = STEPS.findIndex((s) => s.key === o.status);

  return (
    <div className="rounded-[28px] bg-maroon p-6 shadow-2xl ring-1 ring-paper/10 sm:p-8">
      <p className="eyebrow text-mustard">
        {TYPE_LABEL[o.type]}
        {o.tableLabel ? ` · Table ${o.tableLabel}` : ""}
      </p>
      <h1 className="display mt-2 text-4xl sm:text-5xl" aria-live="polite">
        {headline(o)}
      </h1>
      {o.customerFirstName && <p className="mt-2 text-paper/75">Thanks, {o.customerFirstName}.</p>}
      {o.booking && (
        <p className="mt-2 text-paper/75">
          For booking {o.booking.reference}: {formatLongDate(o.booking.date)} at {o.booking.time}, {o.booking.guests} guests. We start cooking when you arrive.
        </p>
      )}

      {o.status !== "cancelled" && (
        <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Order progress">
          {STEPS.map((s, i) => (
            <li key={s.key} aria-current={i === stepIndex ? "step" : undefined} className="text-center">
              <span className={clsx("block h-1.5 rounded-full", i <= stepIndex ? "bg-mustard" : "bg-paper/15")} />
              <span className={clsx("mt-2 block text-xs font-semibold", i <= stepIndex ? "text-paper" : "text-paper/45")}>{s.label}</span>
            </li>
          ))}
        </ol>
      )}

      <ul className="mt-6 divide-y divide-paper/10 rounded-2xl bg-paper/[0.07] px-5 text-sm">
        {o.items.map((i) => (
          <li key={`${i.kind}:${i.id}`} className="flex justify-between gap-4 py-2.5">
            <span>
              {i.qty} × {i.name}
            </span>
            <span className="tabular-nums">{formatINR(i.unitPaise * i.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-1 px-1 text-sm text-paper/70">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{formatINR(o.subtotal)}</dd>
        </div>
        {o.service > 0 && (
          <div className="flex justify-between">
            <dt>Service charge</dt>
            <dd className="tabular-nums">{formatINR(o.service)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>GST</dt>
          <dd className="tabular-nums">{formatINR(o.tax)}</dd>
        </div>
        <div className="flex items-end justify-between pt-1 text-paper">
          <dt className="eyebrow">{o.paymentStatus === "paid" ? "Paid" : "Pay at the restaurant"}</dt>
          <dd className="display text-3xl tabular-nums">{formatINR(o.total)}</dd>
        </div>
      </dl>
      <p className="mt-6 text-xs text-paper/55">
        Questions? Call{" "}
        <a href={site.phoneHref} className="font-semibold text-mustard underline underline-offset-4">
          {site.phone}
        </a>
        . {live ? "This page updates by itself." : ""}
      </p>
    </div>
  );
}
