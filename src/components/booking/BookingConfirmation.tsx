"use client";

import { useEffect, useRef } from "react";
import { formatLongDate } from "@/lib/booking/time";
import { formatINR } from "@/lib/money";
import { useSiteData } from "@/components/providers/SiteData";
import { ButtonAnchor } from "@/components/ui/Button";

export type Confirmed = {
  booking: { reference: string; date: string; time: string; guests: number; name: string; email: string | null; seating: string | null; occasion: string | null; status: string };
  manageToken: string;
  emailed: boolean;
  links: { manage: string; ics: string };
  preorder: {
    orderToken: string;
    lines: { kind: string; id: string; name: string; unitPaise: number; qty: number; linePaise: number }[];
    totals: { subtotal: number; service: number; tax: number; total: number };
  } | null;
};

const linkBtn = "inline-flex h-11 items-center gap-2 rounded-full bg-paper/10 px-5 text-sm font-semibold hover:bg-paper/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mustard";

export function BookingConfirmation({ result, onReset }: { result: Confirmed; onReset: () => void }) {
  const { site } = useSiteData();
  const { booking: b } = result;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const when = `${formatLongDate(b.date)} at ${b.time}`;
  const share = `Table booked at ${site.brandName}: ${when}, ${b.guests} ${b.guests === 1 ? "guest" : "guests"}. Ref ${b.reference}.`;
  const manageUrl = new URL(result.links.manage, typeof window === "undefined" ? "http://localhost" : window.location.origin);
  const icsHref = `/api/bookings/${result.manageToken}/ics`;
  const manageHref = manageUrl.pathname;

  return (
    <div className="mt-6 space-y-6">
      <div>
        <p className="eyebrow text-mustard">Request received</p>
        <h3 ref={heading} tabIndex={-1} className="display mt-2 text-4xl focus:outline-none sm:text-5xl">
          See you soon, {b.name.split(" ")[0]}
        </h3>
        <p className="mt-3 text-sm text-paper/75">
          We&apos;ll confirm your table shortly.{" "}
          {result.emailed && b.email ? <>We&apos;ve emailed the details to {b.email}.</> : <>Keep your reference handy, or save the link below.</>}
        </p>
      </div>

      <div className="rounded-2xl bg-paper/[0.07] p-5">
        <p className="text-xs font-semibold tracking-wider text-paper/60 uppercase">Booking reference</p>
        <p className="display mt-1 text-4xl tracking-wide text-mustard tabular-nums select-all">{b.reference}</p>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-paper/60">When</dt>
          <dd className="font-semibold">{when}</dd>
          <dt className="text-paper/60">Guests</dt>
          <dd className="font-semibold">{b.guests}</dd>
          {b.seating && (
            <>
              <dt className="text-paper/60">Seating</dt>
              <dd className="font-semibold">{b.seating}</dd>
            </>
          )}
          {b.occasion && (
            <>
              <dt className="text-paper/60">Occasion</dt>
              <dd className="font-semibold">{b.occasion}</dd>
            </>
          )}
          <dt className="text-paper/60">Status</dt>
          <dd className="font-semibold">Requested, awaiting confirmation</dd>
        </dl>
      </div>

      {result.preorder && (
        <div className="rounded-2xl bg-paper/[0.07] p-5">
          <p className="text-xs font-semibold tracking-wider text-paper/60 uppercase">Your pre-order</p>
          <ul className="mt-2 space-y-1 text-sm">
            {result.preorder.lines.map((l) => (
              <li key={`${l.kind}:${l.id}`} className="flex justify-between gap-4">
                <span>
                  {l.qty} × {l.name}
                </span>
                <span className="tabular-nums">{formatINR(l.linePaise)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-paper/15 pt-3 text-sm text-paper/70">
            {result.preorder.totals.service > 0 && (
              <div className="flex justify-between">
                <dt>Service charge</dt>
                <dd className="tabular-nums">{formatINR(result.preorder.totals.service)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>GST</dt>
              <dd className="tabular-nums">{formatINR(result.preorder.totals.tax)}</dd>
            </div>
            <div className="flex justify-between font-semibold text-paper">
              <dt>Total, pay at the restaurant</dt>
              <dd className="tabular-nums">{formatINR(result.preorder.totals.total)}</dd>
            </div>
          </dl>
          <a href={`/order/${result.preorder.orderToken}`} className="mt-3 inline-block text-sm font-semibold text-mustard underline underline-offset-4">
            Track this pre-order
          </a>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <ButtonAnchor href={icsHref} size="md" arrow download={`${b.reference}.ics`}>
          Add to calendar
        </ButtonAnchor>
        <a className={linkBtn} href={`https://wa.me/?text=${encodeURIComponent(`${share} ${manageUrl.origin}`)}`} target="_blank" rel="noreferrer">
          Share on WhatsApp
        </a>
        <a className={linkBtn} href={manageHref}>
          Change or cancel
        </a>
      </div>

      <button type="button" onClick={onReset} className="text-sm font-semibold text-paper/70 underline underline-offset-4 hover:text-mustard">
        Book another table
      </button>
    </div>
  );
}
