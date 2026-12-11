"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cart, useCart } from "@/lib/cart";
import { formatINR, computeTotals } from "@/lib/money";
import { CloseIcon } from "@/components/ui/Icons";
import { CartSummary } from "./CartSummary";
import { CheckoutForm } from "./CheckoutForm";
import { useSiteData } from "@/components/providers/SiteData";

/** Floating "Your table" pill (all sizes once something is added) + drawer / bottom sheet. */
export function CartLayer() {
  const { open, count, subtotal, bump, view } = useCart();
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [tableVisible, setTableVisible] = useState(false);

  // On desktop the table builder has its own sticky summary, so hide the pill there.
  useEffect(() => {
    const el = document.getElementById("table");
    if (!el) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const io = new IntersectionObserver(([e]) => setTableVisible(mq.matches && e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      opener.current?.focus();
    };
  }, [open]);

  const { pricing } = useSiteData();
  const total = computeTotals(subtotal, pricing).total;

  return (
    <>
      <AnimatePresence>
        {count > 0 && !open && !tableVisible && (
          <motion.div
            className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 lg:right-6 lg:bottom-6 lg:left-auto lg:justify-end"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
          >
            <motion.button
              ref={opener}
              key={bump}
              type="button"
              onClick={() => cart.open()}
              className="flex w-full max-w-md items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-5 text-paper shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6)] ring-1 ring-paper/10 lg:w-auto"
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 0.35 }}
              aria-label={`Your table: ${count} items, ${formatINR(total)}. Open`}
            >
              <span className="grid h-7 min-w-7 place-items-center rounded-full bg-mustard px-1.5 text-xs font-bold text-ink tabular-nums">{count}</span>
              <span className="flex-1 text-left text-sm font-semibold">Your table</span>
              <span className="rounded-full bg-paper/10 px-4 py-2 text-sm font-bold tabular-nums">{formatINR(total)}</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[60]">
            <motion.div
              className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => cart.close()}
            />
            <motion.div
              ref={panel}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label={view === "checkout" ? "Checkout" : "Your table"}
              className="absolute inset-x-0 bottom-0 flex max-h-[85svh] flex-col rounded-t-[28px] bg-paper p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl outline-none sm:p-6 lg:inset-y-0 lg:right-0 lg:left-auto lg:max-h-none lg:w-[420px] lg:rounded-t-none lg:rounded-l-[28px]"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => info.offset.y > 120 && cart.close()}
            >
              <div aria-hidden className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-ink/15 lg:hidden" />
              <div className="mb-2 flex items-center justify-between">
                <h2 className="display text-4xl text-crimson">{view === "checkout" ? "Checkout" : "Your table"}</h2>
                <button type="button" onClick={() => cart.close()} className="grid h-10 w-10 place-items-center rounded-full bg-ink/5 hover:bg-ink/10" aria-label="Close">
                  <CloseIcon />
                </button>
              </div>
              {view === "checkout" ? <CheckoutForm /> : <CartSummary className="min-h-0 flex-1" />}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
