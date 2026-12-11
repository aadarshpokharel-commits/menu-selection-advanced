"use client";

import { useCallback, useEffect, useState } from "react";
import { clsx } from "clsx";
import type { BookingConfig } from "@/lib/data/types";
import { bookableDates, fitsParty, type DayView, type SlotView } from "@/lib/booking/availability";
import { formatShortDay, zonedNow } from "@/lib/booking/time";
import { MinusIcon, PlusIcon } from "@/components/ui/Icons";

export const fieldLabel = "mb-1.5 block text-xs font-semibold tracking-wider text-paper/70 uppercase";

/** Dates in the booking window, built after mount from the restaurant's own clock. */
export function useBookableDays(config: BookingConfig) {
  const [days, setDays] = useState<DayView[]>([]);
  useEffect(() => {
    setDays(bookableDates(config, zonedNow(config.timezone).date));
  }, [config]);
  return days;
}

type Availability = { slots: SlotView[]; loading: boolean; error: string | null; reload: () => void };

/** Live slot availability for a date from /api/availability. */
export function useAvailability(date: string | null): Availability {
  // Starts "loading" so the picker shows placeholders, not "no tables", before a date is chosen.
  const [state, setState] = useState<Omit<Availability, "reload">>({ slots: [], loading: true, error: null });
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    if (!date) return;
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    fetch(`/api/availability?date=${date}`, { signal: ctrl.signal, cache: "no-store" })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body?.error?.message ?? "Couldn't load times.");
        setState({ slots: body.slots as SlotView[], loading: false, error: null });
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setState({ slots: [], loading: false, error: e.message || "Couldn't load times." });
      });
    return () => ctrl.abort();
  }, [date, nonce]);

  return { ...state, reload };
}

export function DateStrip({ days, value, onChange }: { days: DayView[]; value: string | null; onChange: (date: string) => void }) {
  return (
    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {days.length === 0 && Array.from({ length: 7 }, (_, i) => <span key={i} className="h-16 w-14 shrink-0 animate-pulse rounded-2xl bg-paper/10" />)}
      {days.map(({ date, closed }) => {
        const d = formatShortDay(date);
        const on = date === value;
        return (
          <button
            key={date}
            type="button"
            disabled={closed}
            onClick={() => onChange(date)}
            aria-pressed={on}
            aria-label={d.long + (closed ? ", closed" : "")}
            className={clsx(
              "flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-2xl text-xs transition-colors",
              on ? "bg-mustard text-ink" : "bg-paper/[0.07] hover:bg-paper/15",
              closed && "cursor-not-allowed line-through opacity-30",
            )}
          >
            <span className="font-semibold uppercase opacity-75">{d.weekday}</span>
            <span className="display text-2xl leading-none">{d.day}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TimeSlots({
  availability,
  guests,
  value,
  onChange,
  bonus,
}: {
  availability: Availability;
  guests: number;
  value: string | null;
  onChange: (time: string) => void;
  /** extra covers to count as free at a given time (a guest's own booking when editing) */
  bonus?: { time: string; covers: number } | null;
}) {
  const { slots, loading, error, reload } = availability;
  if (error)
    return (
      <p className="rounded-xl bg-crimson/40 px-4 py-3 text-sm">
        {error}{" "}
        <button type="button" onClick={reload} className="font-semibold underline underline-offset-4">
          Try again
        </button>
      </p>
    );
  if (loading && !slots.length)
    return (
      <div className="flex flex-wrap gap-1.5" aria-busy="true" aria-label="Loading times">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="h-9 w-16 animate-pulse rounded-full bg-paper/10" />
        ))}
      </div>
    );
  if (!slots.length) return <p className="text-sm text-paper/60">No tables online for this day. Try another date.</p>;
  if (slots.every((s) => s.status === "past")) return <p className="text-sm text-paper/60">It's too late to book online today. Try tomorrow, or call us.</p>;

  return (
    <div className={clsx(loading && "opacity-60 transition-opacity")} aria-busy={loading}>
      {(["Lunch", "Dinner"] as const).map((period) => {
        const list = slots.filter((s) => s.period === period && s.status !== "past");
        if (!list.length) return null;
        return (
          <div key={period} className="mb-3">
            <p className="mb-1.5 text-xs text-paper/50">{period}</p>
            <div className="flex flex-wrap gap-1.5">
              {list.map((raw) => {
                const s = bonus && bonus.time === raw.time ? { ...raw, remaining: raw.remaining + bonus.covers, status: "open" as const } : raw;
                const full = !fitsParty(s, guests);
                const on = value === s.time;
                return (
                  <button
                    key={s.time}
                    type="button"
                    disabled={full}
                    onClick={() => onChange(s.time)}
                    aria-pressed={on}
                    aria-label={`${s.time}${full ? (s.remaining > 0 ? `, not enough room for ${guests}` : ", full") : ""}`}
                    className={clsx(
                      "h-9 rounded-full px-3 text-sm font-semibold tabular-nums transition-colors",
                      on ? "bg-mustard text-ink" : "bg-paper/[0.07] hover:bg-paper/15",
                      full && "cursor-not-allowed bg-transparent text-paper/35 ring-1 ring-paper/10",
                    )}
                  >
                    {s.time}
                    {full && <span className="ml-1 text-[10px] uppercase">Full</span>}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function GuestStepper({ value, onChange, max, labelId }: { value: number; onChange: (n: number) => void; max: number; labelId: string }) {
  return (
    <div className="flex items-center gap-2 rounded-full bg-paper/[0.07] p-1" role="group" aria-labelledby={labelId}>
      <button type="button" className="grid h-10 w-10 place-items-center rounded-full hover:bg-paper/15 disabled:opacity-30" onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label="Fewer guests">
        <MinusIcon />
      </button>
      <span className="display w-8 text-center text-2xl tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="grid h-10 w-10 place-items-center rounded-full bg-mustard text-ink disabled:opacity-30"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="More guests"
      >
        <PlusIcon />
      </button>
    </div>
  );
}

/** Error line under a field, wired up with aria-describedby. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-xs font-semibold text-[#FF9AAE]">
      {message}
    </p>
  );
}
