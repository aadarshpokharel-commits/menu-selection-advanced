"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { clsx } from "clsx";
import { useSiteData } from "@/components/providers/SiteData";
import { cart, useCart } from "@/lib/cart";
import { formatINR } from "@/lib/money";
import { PhotoArt } from "@/components/art/PhotoArt";
import { photo } from "@/data/photos";
import { Button } from "@/components/ui/Button";
import { DateStrip, FieldError, GuestStepper, TimeSlots, fieldLabel as label, useAvailability, useBookableDays } from "@/components/booking/pickers";
import { BookingConfirmation, type Confirmed } from "@/components/booking/BookingConfirmation";

const WORDS = ["Seriously", "Dangerously"];

const field =
  "h-12 w-full rounded-xl border border-paper/15 bg-paper/[0.06] px-4 text-paper placeholder:text-paper/40 focus:border-mustard focus:outline-none aria-[invalid=true]:border-[#FF9AAE]";

type Errors = Record<string, string>;

export function BookingSection() {
  const [word, setWord] = useState(0);
  const { count, subtotal, lines } = useCart();
  const [attach, setAttach] = useState(true);
  const { booking: bookingSettings, site } = useSiteData();
  const days = useBookableDays(bookingSettings);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [guests, setGuests] = useState(2);
  const [seating, setSeating] = useState(() => bookingSettings.seatingOptions.find((s) => s.enabled)?.id ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [soldOut, setSoldOut] = useState<{ kind: "dish" | "drink" | "box"; id: string }[]>([]);
  const [sending, setSending] = useState(false);
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const availability = useAvailability(date);

  useEffect(() => {
    const t = window.setInterval(() => setWord((w) => (w + 1) % WORDS.length), 3000);
    return () => window.clearInterval(t);
  }, []);

  // Pick the first open day once the strip is built.
  useEffect(() => {
    if (!date && days.length) setDate((days.find((d) => !d.closed) ?? days[0]).date);
  }, [days, date]);

  // Drop a chosen time if it no longer fits (party grew, or someone else took it).
  useEffect(() => {
    if (!time) return;
    const s = availability.slots.find((x) => x.time === time);
    if (availability.slots.length && (!s || s.status !== "open" || s.remaining < guests)) setTime(null);
  }, [availability.slots, guests, time]);

  const minPreorder = guests * bookingSettings.minimumPreorderPerGuestPaise;
  const large = guests >= bookingSettings.largePartyFrom;
  const err = (k: string) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `b-${k}-err` } : {});

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;
    const fd = new FormData(e.currentTarget);
    const next: Errors = {};
    if (!date) next.date = "Pick a date.";
    if (!time) next.time = "Pick a time.";
    if (String(fd.get("name") ?? "").trim().length < 2) next.name = "Tell us your name.";
    if (String(fd.get("phone") ?? "").replace(/\D/g, "").length < 6) next.phone = "Enter a phone number we can call.";
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) {
      formRef.current?.querySelector<HTMLElement>(`[aria-invalid="true"], #b-${Object.keys(next)[0]}`)?.focus();
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          date,
          time,
          guests,
          name: fd.get("name"),
          countryCode: fd.get("cc"),
          phone: fd.get("phone"),
          email: fd.get("email") ?? "",
          occasion: fd.get("occasion") || undefined,
          seating: seating || undefined,
          notes: fd.get("notes") || undefined,
          company: fd.get("company") || undefined,
          preorder: attach && lines.length ? lines.map((l) => ({ kind: l.kind, id: l.id, qty: l.qty })) : undefined,
        }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.booking) {
        setConfirmed(body as Confirmed);
        if (body.preorder) cart.clear();
        document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (res.ok) {
        setFormError("Thanks, we've received your request.");
        return;
      }
      const error = body?.error;
      if (error?.fields) setErrors(error.fields as Errors);
      else if (error?.field) setErrors({ [error.field]: error.message });
      setSoldOut(error?.code === "ITEM_UNAVAILABLE" && Array.isArray(error.items) ? error.items : []);
      if (error?.code === "SLOT_FULL") {
        setTime(null);
        availability.reload();
      }
      setFormError(error?.message ?? "Something went wrong. Please try again, or call us.");
    } catch {
      setFormError("We couldn't reach the restaurant. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    setConfirmed(null);
    setTime(null);
    setErrors({});
    setFormError(null);
    availability.reload();
  };

  return (
    <section id="book" aria-labelledby="book-title" className="relative isolate overflow-hidden bg-maroon-ink py-16 text-paper lg:py-24">
      <PhotoArt spec={{ motif: "bar", tone: ["#120404", "#4A0A22"], accent: "#F4B41A" }} seed="book-bg" src={photo("scenes", "bar")} sizes="100vw" className="absolute inset-0 -z-10 opacity-70" label="The bar at night" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-maroon-ink/60 via-transparent to-maroon-ink lg:bg-gradient-to-r lg:from-maroon-ink/30 lg:to-maroon-ink/90" />

      <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)] gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:items-center lg:px-12">
        <div aria-hidden className="display min-w-0 text-[clamp(3.6rem,16vw,6rem)] leading-[0.85] lg:text-[clamp(5rem,8.2vw,9.5rem)]">
          <div className="relative h-[0.9em] overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={WORDS[word]}
                className="block text-mustard"
                initial={{ y: "100%" }}
                animate={{ y: "0%" }}
                exit={{ y: "-100%" }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                {WORDS[word]}
              </motion.span>
            </AnimatePresence>
          </div>
          <span className="text-outline block text-paper">Good</span>
        </div>

        <div className="min-w-0 rounded-[28px] bg-maroon/95 p-5 shadow-2xl ring-1 ring-paper/10 backdrop-blur sm:p-8">
          <h2 id="book-title" className="display text-5xl sm:text-6xl">
            Book a <span className="text-mustard">table</span>
          </h2>

          {confirmed ? (
            <BookingConfirmation result={confirmed} onReset={reset} />
          ) : (
          <form ref={formRef} className="mt-6 space-y-6" onSubmit={submit} noValidate aria-describedby="b-form-err">
            {/* honeypot */}
            <div aria-hidden className="absolute -left-[9999px]">
              <label>
                Company <input name="company" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            <fieldset className="min-w-0" aria-describedby={errors.date ? "b-date-err" : undefined}>
              <legend className={label}>Date</legend>
              <DateStrip
                days={days}
                value={date}
                onChange={(d) => {
                  setDate(d);
                  setTime(null);
                  setErrors(({ date: _d, time: _t, ...rest }) => rest);
                }}
              />
              <FieldError id="b-date-err" message={errors.date} />
            </fieldset>

            <fieldset className="min-w-0" id="b-time" tabIndex={-1} aria-describedby={errors.time ? "b-time-err" : undefined}>
              <legend className={label}>Time</legend>
              <TimeSlots
                availability={availability}
                guests={guests}
                value={time}
                onChange={(t) => {
                  setTime(t);
                  setErrors(({ time: _t, ...rest }) => rest);
                }}
              />
              <FieldError id="b-time-err" message={errors.time} />
            </fieldset>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className={label} id="guests-label">
                  Guests
                </p>
                <GuestStepper value={guests} onChange={setGuests} max={bookingSettings.maxPartySize} labelId="guests-label" />
              </div>
              {guests >= bookingSettings.maxPartySize && (
                <a
                  href={`mailto:${site.email}?subject=${encodeURIComponent(`Group enquiry: more than ${bookingSettings.maxPartySize} guests`)}`}
                  className="text-sm font-semibold text-mustard underline underline-offset-4"
                >
                  More than {bookingSettings.maxPartySize}? Group enquiry
                </a>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="b-name" className={label}>Name</label>
                <input id="b-name" name="name" autoComplete="name" required maxLength={80} className={field} placeholder="Your name" {...err("name")} />
                <FieldError id="b-name-err" message={errors.name} />
              </div>
              <div>
                <label htmlFor="b-phone" className={label}>Phone</label>
                <div className="flex gap-2">
                  <select name="cc" aria-label="Country code" className={clsx(field, "w-24 px-2")} defaultValue="+91">
                    <option value="+91">+91</option>
                    <option value="+971">+971</option>
                    <option value="+44">+44</option>
                    <option value="+1">+1</option>
                  </select>
                  <input id="b-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required maxLength={20} className={field} placeholder="98765 43210" {...err("phone")} />
                </div>
                <FieldError id="b-phone-err" message={errors.phone ?? errors.countryCode} />
              </div>
              <div>
                <label htmlFor="b-email" className={label}>Email (optional)</label>
                <input id="b-email" name="email" type="email" autoComplete="email" maxLength={160} className={field} placeholder="you@example.com" {...err("email")} />
                <FieldError id="b-email-err" message={errors.email} />
              </div>
              <div>
                <label htmlFor="b-occasion" className={label}>Occasion (optional)</label>
                <select id="b-occasion" name="occasion" className={field} defaultValue="">
                  <option value="">None</option>
                  {bookingSettings.occasions.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>

            <fieldset className="min-w-0">
              <legend className={label}>Seating</legend>
              <div className="flex flex-wrap gap-2">
                {bookingSettings.seatingOptions
                  .filter((s) => s.enabled)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSeating(s.id)}
                      aria-pressed={seating === s.id}
                      className={clsx("h-10 rounded-full px-4 text-sm font-semibold", seating === s.id ? "bg-paper text-ink" : "bg-paper/[0.07] hover:bg-paper/15")}
                    >
                      {s.label}
                    </button>
                  ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="b-notes" className={label}>Notes (optional)</label>
              <textarea id="b-notes" name="notes" rows={2} maxLength={500} className={clsx(field, "h-auto py-3")} placeholder="Allergies, high chair, a window if you can…" {...err("notes")} />
              <FieldError id="b-notes-err" message={errors.notes} />
            </div>

            {large && (
              <p className={clsx("rounded-xl px-4 py-3 text-sm", attach && count > 0 && subtotal >= minPreorder ? "bg-success/20" : "bg-mustard/15 text-mustard")}>
                Parties of {bookingSettings.largePartyFrom}+ pre-order at least {formatINR(bookingSettings.minimumPreorderPerGuestPaise)} per guest ({formatINR(minPreorder)}).{" "}
                {!(attach && count > 0) ? (
                  <a href="#table" className="font-semibold underline underline-offset-4">Set your table</a>
                ) : subtotal < minPreorder ? (
                  <>Add {formatINR(minPreorder - subtotal)} more.</>
                ) : (
                  <>Your table covers it.</>
                )}
              </p>
            )}
            {count > 0 && (
              <div className="rounded-xl bg-success/20 px-4 py-3 text-sm" id="b-preorder" tabIndex={-1} aria-describedby={errors.preorder ? "b-preorder-err" : undefined}>
                <label className="flex cursor-pointer items-center gap-3">
                  <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} className="h-4 w-4 accent-[var(--mustard)]" />
                  <span>
                    {attach ? "Pre-order attached" : "Attach my table as a pre-order"}: {count} {count === 1 ? "item" : "items"}, {formatINR(subtotal)} before GST
                  </span>
                </label>
                {attach && <p className="mt-1 pl-7 text-xs text-paper/65">We price it from today&apos;s menu when you book. Pay at the restaurant.</p>}
                <FieldError id="b-preorder-err" message={errors.preorder} />
              </div>
            )}
            {count === 0 && errors.preorder && <FieldError id="b-preorder-err" message={errors.preorder} />}

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button type="submit" size="lg" arrow className="w-full sm:w-auto" disabled={sending} aria-busy={sending}>
                {sending ? "Holding your table…" : "Request my table"}
              </Button>
              {bookingSettings.seatingOptions.some((o) => o.id === "bar" && o.enabled) && (
                <button
                  type="button"
                  onClick={() => {
                    setSeating("bar");
                    document.getElementById("b-time")?.focus();
                  }}
                  className="text-sm font-semibold text-paper/80 underline underline-offset-4 hover:text-mustard"
                >
                  Book the bar
                </button>
              )}
            </div>
            <div aria-live="polite" id="b-form-err">
              {formError && (
                <div className="rounded-xl bg-crimson/40 px-4 py-3 text-sm">
                  <p>{formError}</p>
                  {soldOut.length > 0 && (
                    <button
                      type="button"
                      className="mt-2 font-semibold underline underline-offset-4"
                      onClick={() => {
                        soldOut.forEach((i) => cart.setQty(i.kind, i.id, 0));
                        setSoldOut([]);
                        setFormError(null);
                        setErrors(({ preorder: _p, ...rest }) => rest);
                      }}
                    >
                      Remove {soldOut.length === 1 ? "it" : "them"} from my table
                    </button>
                  )}
                </div>
              )}
            </div>
          </form>
          )}
        </div>
      </div>
    </section>
  );
}
