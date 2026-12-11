"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import type { BoardOrder } from "@/lib/orders/service";
import type { OrderStatus } from "@/lib/orders/store";
import { formatLongDate } from "@/lib/booking/time";
import { formatINR } from "@/lib/money";

const COLUMNS: { status: OrderStatus; title: string; tone: string }[] = [
  { status: "new", title: "New", tone: "bg-mustard" },
  { status: "preparing", title: "Preparing", tone: "bg-[#FF7A1A]" },
  { status: "ready", title: "Ready", tone: "bg-success" },
  { status: "completed", title: "Completed", tone: "bg-ink/30" },
];

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  new: { to: "preparing", label: "Start cooking" },
  preparing: { to: "ready", label: "Mark ready" },
  ready: { to: "completed", label: "Complete" },
};
const BACK: Partial<Record<OrderStatus, OrderStatus>> = { preparing: "new", ready: "preparing", completed: "ready" };

const POLL_MS = 5_000;
const SOUND_KEY = "wok:board:sound";

function minutesSince(iso: string, now: number) {
  return Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
}
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });

/** Two short tones; needs a user gesture first (the "Sound on" button), per browser autoplay rules. */
function chime(ctx: AudioContext) {
  const now = ctx.currentTime;
  [0, 0.22].forEach((offset, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = i ? 1046 : 784;
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.35, now + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.22);
  });
}

export function OrderBoard({ devMode }: { devMode: boolean }) {
  const [orders, setOrders] = useState<BoardOrder[] | null>(null);
  const [today, setToday] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [sound, setSound] = useState(false);
  const [now, setNow] = useState(0); // set on each load; no clock reads during prerender
  const [announce, setAnnounce] = useState("");
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef<Set<string> | null>(null);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (localStorage.getItem(SOUND_KEY) === "on") setSound(true);
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/orders", { cache: "no-store" });
      const body = await r.json();
      if (!r.ok) throw new Error(body?.error?.message ?? "Couldn't load orders.");
      const list = body.orders as BoardOrder[];
      setOrders(list);
      setToday(body.today);
      setError(null);
      setNow(Date.now());

      // New arrivals since the last poll (not on first load).
      const incoming = list.filter((o) => o.status === "new" && !o.upcoming);
      if (seen.current) {
        const added = incoming.filter((o) => !seen.current!.has(o.id));
        if (added.length) {
          setAnnounce(`${added.length} new ${added.length === 1 ? "order" : "orders"}`);
          setFresh((f) => new Set([...f, ...added.map((o) => o.id)]));
          if (sound && audio.current) chime(audio.current);
        }
      }
      seen.current = new Set([...(seen.current ?? []), ...list.map((o) => o.id)]);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [sound]);

  useEffect(() => {
    load();
    const t = window.setInterval(load, POLL_MS);
    const onVis = () => !document.hidden && load();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [load]);

  const newCount = orders?.filter((o) => o.status === "new" && !o.upcoming).length ?? 0;
  useEffect(() => {
    document.title = newCount ? `(${newCount}) Order board · Staff` : "Order board · Staff";
  }, [newCount]);

  const toggleSound = () => {
    if (!sound) {
      audio.current ??= new AudioContext();
      void audio.current.resume();
      chime(audio.current);
    }
    localStorage.setItem(SOUND_KEY, sound ? "off" : "on");
    setSound(!sound);
  };

  const move = async (o: BoardOrder, to: OrderStatus) => {
    if (to === "cancelled" && !window.confirm(`Cancel this ${o.type === "takeaway" ? "takeaway" : "order"} for ${o.customerName ?? "guest"}?`)) return;
    setBusy(o.id);
    setFresh((f) => {
      const n = new Set(f);
      n.delete(o.id);
      return n;
    });
    // optimistic
    setOrders((list) => list?.map((x) => (x.id === o.id ? { ...x, status: to } : x)) ?? null);
    try {
      const r = await fetch(`/api/admin/orders/${o.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: to }) });
      if (!r.ok) setError((await r.json().catch(() => null))?.error?.message ?? "Couldn't update that order.");
    } catch {
      setError("Couldn't reach the server. Check the connection.");
    } finally {
      setBusy(null);
      load();
    }
  };

  const todays = orders?.filter((o) => !o.upcoming) ?? [];
  const upcoming = orders?.filter((o) => o.upcoming && o.status !== "cancelled") ?? [];
  const cancelled = todays.filter((o) => o.status === "cancelled");
  const revenue = todays.filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.total, 0);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-crimson">{today ? formatLongDate(today) : "Today"}</p>
          <h1 className="display text-4xl sm:text-5xl">Order board</h1>
          <p className="mt-1 text-sm text-ink/60">
            {todays.length - cancelled.length} {todays.length - cancelled.length === 1 ? "order" : "orders"} today · {formatINR(revenue)} · updates every {POLL_MS / 1000}s
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={sound}
            className={clsx("h-10 rounded-full px-4 text-sm font-semibold", sound ? "bg-success text-paper" : "bg-ink/10 hover:bg-ink/15")}
          >
            {sound ? "🔔 Sound on" : "🔕 Turn sound on"}
          </button>
          <button type="button" onClick={load} className="h-10 rounded-full bg-ink/10 px-4 text-sm font-semibold hover:bg-ink/15">
            Refresh
          </button>
        </div>
      </div>

      {devMode && (
        <p className="mt-4 rounded-xl bg-mustard/25 px-4 py-2 text-sm">
          Development mode: no sign-in yet and orders live in memory until the server restarts. Staff sign-in arrives in Phase 6.
        </p>
      )}
      <div aria-live="assertive" className="sr-only">
        {announce}
      </div>
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-crimson/10 px-4 py-2 text-sm text-crimson">
          {error}
        </p>
      )}

      {orders === null ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label="Loading orders">
          {COLUMNS.map((c) => (
            <div key={c.status} className="h-64 animate-pulse rounded-3xl bg-ink/5" />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const list = todays.filter((o) => o.status === col.status);
            const shown = col.status === "completed" ? list.slice(-12).reverse() : list;
            return (
              <section key={col.status} aria-labelledby={`col-${col.status}`} className="rounded-3xl bg-white/70 p-3 ring-1 ring-ink/5">
                <h2 id={`col-${col.status}`} className="flex items-center gap-2 px-2 pb-2 text-sm font-bold tracking-wider uppercase">
                  <span className={clsx("h-2.5 w-2.5 rounded-full", col.tone)} />
                  {col.title}
                  <span className="ml-auto rounded-full bg-ink/5 px-2 py-0.5 text-xs tabular-nums">{list.length}</span>
                </h2>
                {shown.length === 0 ? (
                  <p className="px-2 py-6 text-center text-sm text-ink/40">Nothing here</p>
                ) : (
                  <ul className="space-y-3">
                    {shown.map((o) => (
                      <OrderCard key={o.id} o={o} now={now} busy={busy === o.id} fresh={fresh.has(o.id)} onMove={(to) => move(o, to)} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="upcoming" className="mt-8">
          <h2 id="upcoming" className="text-sm font-bold tracking-wider uppercase">
            Upcoming pre-orders <span className="text-ink/50">({upcoming.length})</span>
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {upcoming.map((o) => (
              <li key={o.id} className="rounded-2xl bg-white/70 p-3 text-sm ring-1 ring-ink/5">
                <p className="font-bold">
                  {o.booking ? `${formatLongDate(o.booking.date)} · ${o.booking.time}` : ""}
                </p>
                <p className="text-ink/60">
                  {o.booking?.reference} · {o.booking?.name} · {o.booking?.guests} guests · {formatINR(o.total)}
                </p>
                <p className="mt-1 text-ink/70">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {cancelled.length > 0 && <p className="mt-6 text-sm text-ink/50">{cancelled.length} cancelled today</p>}
    </div>
  );
}

function OrderCard({ o, now, busy, fresh, onMove }: { o: BoardOrder; now: number; busy: boolean; fresh: boolean; onMove: (to: OrderStatus) => void }) {
  const next = NEXT[o.status];
  const back = BACK[o.status];
  const waited = minutesSince(o.createdAt, now);
  const late = o.status !== "completed" && o.type !== "preorder" && waited >= 20;
  const label =
    o.type === "preorder" ? `Pre-order · ${o.booking?.reference ?? ""}` : o.type === "dine_in" ? `Table ${o.tableLabel ?? "?"}` : "Takeaway";

  return (
    <li
      className={clsx(
        "rounded-2xl bg-white p-4 shadow-sm ring-1 transition-shadow",
        fresh ? "ring-2 ring-mustard" : "ring-ink/10",
        busy && "opacity-60",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={clsx("inline-block rounded-full px-2.5 py-0.5 text-xs font-bold", o.type === "preorder" ? "bg-crimson text-paper" : o.type === "dine_in" ? "bg-maroon text-paper" : "bg-ink text-paper")}>
            {label}
          </p>
          <p className="mt-1.5 font-bold">{o.customerName ?? o.booking?.name ?? "Guest"}</p>
          {o.customerPhone && (
            <a href={`tel:${o.customerPhone.replace(/\s/g, "")}`} className="text-xs text-ink/60 underline-offset-2 hover:underline">
              {o.customerPhone}
            </a>
          )}
        </div>
        <div className="text-right text-xs">
          {o.type === "preorder" && o.booking ? (
            <p className="font-bold">
              Due {o.booking.time}
              <span className="block font-normal text-ink/55">{o.booking.guests} guests</span>
            </p>
          ) : (
            <p className={clsx("font-bold tabular-nums", late && "text-crimson")}>
              {clock(o.createdAt)}
              <span className="block font-normal">{waited} min ago</span>
            </p>
          )}
        </div>
      </div>

      <ul className="mt-3 space-y-1 border-t border-ink/10 pt-3 text-sm">
        {o.items.map((i) => (
          <li key={`${i.kind}:${i.id}`} className="flex gap-2">
            <span className="w-7 shrink-0 font-bold tabular-nums">{i.qty}×</span>
            <span>{i.name}</span>
          </li>
        ))}
      </ul>
      {o.notes && <p className="mt-2 rounded-lg bg-mustard/20 px-2.5 py-1.5 text-sm">“{o.notes}”</p>}

      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="font-bold tabular-nums">{formatINR(o.total)}</span>
        <span className="text-xs text-ink/50">{o.paymentStatus === "paid" ? "Paid" : "Pay at counter"}</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {next && (
          <button type="button" disabled={busy} onClick={() => onMove(next.to)} className="h-10 flex-1 rounded-full bg-ink px-4 text-sm font-bold text-paper hover:bg-crimson disabled:opacity-50">
            {next.label}
          </button>
        )}
        {back && (
          <button type="button" disabled={busy} onClick={() => onMove(back)} className="h-10 rounded-full bg-ink/5 px-3 text-sm font-semibold hover:bg-ink/10" aria-label={`Move back to ${back}`}>
            ↩
          </button>
        )}
        {(o.status === "new" || o.status === "preparing" || o.status === "ready") && (
          <button type="button" disabled={busy} onClick={() => onMove("cancelled")} className="h-10 rounded-full px-3 text-sm font-semibold text-crimson hover:bg-crimson/10">
            Cancel
          </button>
        )}
      </div>
    </li>
  );
}
