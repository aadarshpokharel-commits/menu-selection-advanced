"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { cart, useCart } from "@/lib/cart";
import { computeTotals, formatINR } from "@/lib/money";
import { useSiteData } from "@/components/providers/SiteData";
import { Button } from "@/components/ui/Button";

const field = "h-11 w-full rounded-xl border border-ink/15 bg-white px-3.5 text-ink placeholder:text-ink/40 focus:border-crimson focus:outline-none aria-[invalid=true]:border-crimson";
const label = "mb-1 block text-xs font-semibold tracking-wider text-ink/60 uppercase";

/** Takeaway / dine-in order without a booking. The server prices it; pay at the restaurant. */
export function CheckoutForm() {
  const router = useRouter();
  const { lines, count, subtotal } = useCart();
  const { pricing } = useSiteData();
  const [type, setType] = useState<"takeaway" | "dine_in">("takeaway");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [soldOut, setSoldOut] = useState<{ kind: "dish" | "drink" | "box"; id: string }[]>([]);
  const [sending, setSending] = useState(false);
  const messageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (message) messageRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [message]);
  const totals = computeTotals(subtotal, pricing);
  const invalid = (k: string) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `co-${k}-err` } : {});
  const Err = ({ k }: { k: string }) => (errors[k] ? <p id={`co-${k}-err`} className="mt-1 text-xs font-semibold text-crimson">{errors[k]}</p> : null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending || !count) return;
    const fd = new FormData(e.currentTarget);
    setSending(true);
    setMessage(null);
    setErrors({});
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type,
          name: fd.get("name"),
          countryCode: fd.get("cc"),
          phone: fd.get("phone"),
          tableLabel: type === "dine_in" ? fd.get("table") : undefined,
          notes: fd.get("notes") || undefined,
          company: fd.get("company") || undefined,
          lines: lines.map((l) => ({ kind: l.kind, id: l.id, qty: l.qty })),
        }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.token) {
        cart.clear();
        cart.close();
        cart.view("summary");
        router.push(`/order/${body.token}`);
        return;
      }
      const err = body?.error;
      if (err?.fields) {
        setErrors(err.fields);
        const first = ["name", "phone", "tableLabel", "notes"].find((k) => err.fields[k]);
        const id = first === "tableLabel" ? "co-table" : `co-${first}`;
        requestAnimationFrame(() => document.getElementById(id)?.focus());
      }
      setSoldOut(err?.code === "ITEM_UNAVAILABLE" && Array.isArray(err.items) ? err.items : []);
      setMessage(err?.message ?? "Something went wrong. Please try again.");
    } catch {
      setMessage("We couldn't reach the restaurant. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="no-scrollbar -mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 pb-1">
      <button type="button" onClick={() => cart.view("summary")} className="self-start text-sm font-semibold text-ink/70 underline underline-offset-4 hover:text-crimson">
        ← Back to your table
      </button>

      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Company <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset>
        <legend className={label}>How would you like it?</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["takeaway", "Takeaway", "Collect from the counter"],
              ["dine_in", "At my table", "I'm here already"],
            ] as const
          ).map(([value, title, hint]) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => setType(value)}
              className={clsx("rounded-2xl border p-3 text-left transition-colors", type === value ? "border-crimson bg-crimson text-paper" : "border-ink/15 hover:border-ink/40")}
            >
              <span className="block text-sm font-bold">{title}</span>
              <span className={clsx("block text-xs", type === value ? "text-paper/75" : "text-ink/55")}>{hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="co-name" className={label}>Name</label>
        <input id="co-name" name="name" autoComplete="name" required maxLength={80} className={field} {...invalid("name")} />
        <Err k="name" />
      </div>
      <div>
        <label htmlFor="co-phone" className={label}>Phone</label>
        <div className="flex gap-2">
          <select name="cc" aria-label="Country code" className={clsx(field, "w-24 px-2")} defaultValue="+91">
            <option value="+91">+91</option>
            <option value="+971">+971</option>
            <option value="+44">+44</option>
            <option value="+1">+1</option>
          </select>
          <input id="co-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required maxLength={20} className={field} {...invalid("phone")} />
        </div>
        <Err k="phone" />
      </div>
      {type === "dine_in" && (
        <div>
          <label htmlFor="co-table" className={label}>Table number</label>
          <input id="co-table" name="table" required maxLength={20} className={field} placeholder="On the card at your table" {...invalid("tableLabel")} />
          <Err k="tableLabel" />
        </div>
      )}
      <div>
        <label htmlFor="co-notes" className={label}>Notes (optional)</label>
        <textarea id="co-notes" name="notes" rows={2} maxLength={500} className={clsx(field, "h-auto py-2.5")} placeholder="Less chilli, no peanuts, cutlery…" {...invalid("notes")} />
        <Err k="notes" />
      </div>

      <dl className="space-y-1 border-t border-ink/10 pt-3 text-sm text-ink/60">
        <div className="flex justify-between">
          <dt>
            {count} {count === 1 ? "item" : "items"}
          </dt>
          <dd className="tabular-nums">{formatINR(totals.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>GST{totals.service ? " and service" : ""}</dt>
          <dd className="tabular-nums">{formatINR(totals.tax + totals.service)}</dd>
        </div>
        <div className="flex items-end justify-between pt-1 text-ink">
          <dt className="eyebrow">Pay at the restaurant</dt>
          <dd className="display text-3xl tabular-nums">{formatINR(totals.total)}</dd>
        </div>
      </dl>

      <div aria-live="polite" ref={messageRef}>
        {message && (
          <div className="rounded-xl bg-crimson/10 px-4 py-3 text-sm text-crimson">
            <p>{message}</p>
            {soldOut.length > 0 && (
              <button
                type="button"
                className="mt-1 font-semibold underline underline-offset-4"
                onClick={() => {
                  soldOut.forEach((i) => cart.setQty(i.kind, i.id, 0));
                  setSoldOut([]);
                  setMessage(null);
                }}
              >
                Remove {soldOut.length === 1 ? "it" : "them"} from my table
              </button>
            )}
          </div>
        )}
      </div>

      <Button type="submit" size="lg" arrow className="w-full" disabled={sending || count === 0} aria-busy={sending}>
        {sending ? "Sending to the kitchen…" : "Place order"}
      </Button>
    </form>
  );
}
