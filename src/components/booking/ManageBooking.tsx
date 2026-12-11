"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import type { PublicBooking } from "@/lib/booking/service";
import { formatLongDate } from "@/lib/booking/time";
import { useSiteData } from "@/components/providers/SiteData";
import { Button, ButtonAnchor } from "@/components/ui/Button";
import { DateStrip, FieldError, GuestStepper, TimeSlots, fieldLabel, useAvailability, useBookableDays } from "./pickers";

const STATUS: Record<PublicBooking["status"], { label: string; tone: string; note: string }> = {
  requested: { label: "Requested", tone: "bg-mustard text-ink", note: "We've got your request and will confirm it shortly." },
  confirmed: { label: "Confirmed", tone: "bg-success text-paper", note: "Your table is confirmed. See you soon." },
  declined: { label: "Declined", tone: "bg-crimson text-paper", note: "Sorry, we couldn't fit this one in. Please try another time." },
  seated: { label: "Seated", tone: "bg-success text-paper", note: "Enjoy your meal." },
  no_show: { label: "Missed", tone: "bg-paper/20 text-paper", note: "We missed you at this booking." },
  cancelled: { label: "Cancelled", tone: "bg-paper/20 text-paper", note: "This booking is cancelled." },
};

type Mode = "view" | "edit" | "cancel";

export function ManageBooking({ token, initial }: { token: string; initial: PublicBooking }) {
  const { site, booking: config } = useSiteData();
  const [b, setB] = useState(initial);
  const [mode, setMode] = useState<Mode>("view");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const call = async (method: "PATCH" | "DELETE", body?: unknown) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/bookings/${token}`, {
        method,
        headers: body ? { "content-type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) return { ok: false as const, error: data?.error as { code: string; message: string; field?: string; fields?: Record<string, string> } | undefined };
      setB(data.booking);
      return { ok: true as const };
    } catch {
      return { ok: false as const, error: { code: "NETWORK", message: "We couldn't reach the restaurant. Check your connection and try again." } };
    } finally {
      setBusy(false);
    }
  };

  const status = STATUS[b.status];

  return (
    <div className="rounded-[28px] bg-maroon p-6 shadow-2xl ring-1 ring-paper/10 sm:p-8">
      <p className="eyebrow text-mustard">Your booking</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="display text-4xl tracking-wide tabular-nums sm:text-5xl">{b.reference}</h1>
        <span className={clsx("rounded-full px-3 py-1 text-xs font-bold tracking-wider uppercase", status.tone)}>{status.label}</span>
      </div>
      <p className="mt-3 text-paper/75">{status.note}</p>

      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-2xl bg-paper/[0.07] p-5 text-sm">
        <dt className="text-paper/60">Name</dt>
        <dd className="font-semibold">{b.name}</dd>
        <dt className="text-paper/60">When</dt>
        <dd className="font-semibold">
          {formatLongDate(b.date)} at {b.time}
        </dd>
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
        {b.notes && (
          <>
            <dt className="text-paper/60">Notes</dt>
            <dd className="font-semibold break-words">{b.notes}</dd>
          </>
        )}
      </dl>

      <div aria-live="polite" className="mt-4">
        {message && <p className={clsx("rounded-xl px-4 py-3 text-sm", message.ok ? "bg-success/25" : "bg-crimson/40")}>{message.text}</p>}
      </div>

      {mode === "view" && (
        <div className="mt-4 flex flex-wrap gap-2">
          {b.status !== "cancelled" && b.status !== "declined" && (
            <ButtonAnchor href={`/api/bookings/${token}/ics`} download={`${b.reference}.ics`} arrow>
              Add to calendar
            </ButtonAnchor>
          )}
          {b.manageable && (
            <>
              <Button variant="ghost-light" onClick={() => setMode("edit")}>
                Change booking
              </Button>
              <Button variant="ghost-light" onClick={() => setMode("cancel")}>
                Cancel booking
              </Button>
            </>
          )}
          {!b.manageable && b.status !== "cancelled" && (
            <p className="w-full text-sm text-paper/60">
              To change this booking, call us on{" "}
              <a href={site.phoneHref} className="font-semibold text-mustard underline underline-offset-4">
                {site.phone}
              </a>
              .
            </p>
          )}
          {b.status === "cancelled" && (
            <Link href="/#book" className="text-sm font-semibold text-mustard underline underline-offset-4">
              Book a new table
            </Link>
          )}
        </div>
      )}

      {mode === "cancel" && (
        <div className="mt-4 rounded-2xl bg-crimson/30 p-5" role="alertdialog" aria-labelledby="cancel-title" aria-describedby="cancel-desc">
          <h2 id="cancel-title" className="display text-2xl">
            Cancel this booking?
          </h2>
          <p id="cancel-desc" className="mt-2 text-sm text-paper/80">
            We&apos;ll release your table for {formatLongDate(b.date)} at {b.time}. This can&apos;t be undone online.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="crimson"
              disabled={busy}
              autoFocus
              onClick={async () => {
                const r = await call("DELETE");
                setMode("view");
                setMessage(r.ok ? { ok: true, text: "Your booking is cancelled." } : { ok: false, text: r.error?.message ?? "Couldn't cancel. Please call us." });
              }}
            >
              {busy ? "Cancelling…" : "Yes, cancel it"}
            </Button>
            <Button variant="ghost-light" disabled={busy} onClick={() => setMode("view")}>
              Keep my booking
            </Button>
          </div>
        </div>
      )}

      {mode === "edit" && (
        <EditForm
          booking={b}
          maxParty={config.maxPartySize}
          busy={busy}
          onCancel={() => setMode("view")}
          onSave={async (next) => {
            const r = await call("PATCH", next);
            if (r.ok) {
              setMode("view");
              setMessage({ ok: true, text: "Booking changed. We'll re-confirm the new time shortly." });
              return null;
            }
            return r.error ?? { code: "ERROR", message: "Couldn't save the change." };
          }}
        />
      )}
    </div>
  );
}

function EditForm({
  booking,
  maxParty,
  busy,
  onCancel,
  onSave,
}: {
  booking: PublicBooking;
  maxParty: number;
  busy: boolean;
  onCancel: () => void;
  onSave: (next: { date: string; time: string; guests: number }) => Promise<null | { code: string; message: string; field?: string }>;
}) {
  const { booking: config } = useSiteData();
  const days = useBookableDays(config);
  const [date, setDate] = useState(booking.date);
  const [time, setTime] = useState<string | null>(booking.time);
  const [guests, setGuests] = useState(booking.guests);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const availability = useAvailability(date);
  // The guest's own covers are free to them in their current slot.
  const bonus = date === booking.date ? { time: booking.time, covers: booking.guests } : null;

  useEffect(() => {
    if (!time || !availability.slots.length) return;
    const s = availability.slots.find((x) => x.time === time);
    const own = bonus && bonus.time === time ? bonus.covers : 0;
    if (!s || (s.status !== "open" && !own) || s.remaining + own < guests) setTime(null);
  }, [availability.slots, guests, time, bonus]);

  const unchanged = date === booking.date && time === booking.time && guests === booking.guests;

  return (
    <form
      className="mt-4 space-y-5 rounded-2xl bg-paper/[0.05] p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!time) return setError({ field: "time", message: "Pick a time." });
        const problem = await onSave({ date, time, guests });
        if (problem) {
          setError(problem);
          if (problem.code === "SLOT_FULL") {
            setTime(null);
            availability.reload();
          }
        }
      }}
    >
      <h2 className="display text-2xl">Change booking</h2>
      <fieldset className="min-w-0">
        <legend className={fieldLabel}>Date</legend>
        <DateStrip
          days={days}
          value={date}
          onChange={(d) => {
            setDate(d);
            setTime(null);
            setError(null);
          }}
        />
      </fieldset>
      <fieldset className="min-w-0">
        <legend className={fieldLabel}>Time</legend>
        <TimeSlots availability={availability} guests={guests} value={time} onChange={(t) => (setTime(t), setError(null))} bonus={bonus} />
      </fieldset>
      <div>
        <p className={fieldLabel} id="edit-guests">
          Guests
        </p>
        <GuestStepper value={guests} onChange={setGuests} max={maxParty} labelId="edit-guests" />
      </div>
      <FieldError id="edit-err" message={error?.message} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" arrow disabled={busy || unchanged || !time}>
          {busy ? "Saving…" : "Save change"}
        </Button>
        <Button type="button" variant="ghost-light" onClick={onCancel} disabled={busy}>
          Never mind
        </Button>
      </div>
    </form>
  );
}
