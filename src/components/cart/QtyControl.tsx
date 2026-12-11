"use client";

import { AnimatePresence, motion } from "framer-motion";
import { clsx } from "clsx";
import { cart, useCart, type CartInput } from "@/lib/cart";
import { MinusIcon, PlusIcon } from "@/components/ui/Icons";

/** Circular + that becomes a − qty + stepper once the item is in the cart. */
export function QtyControl({
  item,
  tone = "light",
  size = "md",
  disabled,
}: {
  item: CartInput;
  tone?: "light" | "dark";
  size?: "sm" | "md";
  disabled?: boolean;
}) {
  const { qtyOf } = useCart();
  const qty = qtyOf(item.kind, item.id);
  const dim = size === "sm" ? "h-8 min-w-8" : "h-10 min-w-10";
  const btn = clsx(
    "grid place-items-center rounded-full transition-[transform,background-color] duration-200 active:scale-90",
    size === "sm" ? "h-8 w-8" : "h-10 w-10",
  );

  if (disabled) {
    return <span className={clsx("eyebrow", tone === "light" ? "text-ink/40" : "text-paper/50")}>Sold out</span>;
  }

  return (
    <div className={clsx("relative flex items-center justify-end", dim)}>
      <AnimatePresence initial={false} mode="popLayout">
        {qty === 0 ? (
          <motion.button
            key="add"
            type="button"
            onClick={() => cart.add(item)}
            aria-label={`Add ${item.name}`}
            className={clsx(btn, "bg-mustard text-ink shadow-[0_4px_12px_-6px_rgb(0_0_0/0.4)] hover:bg-[#ffc23a]")}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
          >
            <PlusIcon />
          </motion.button>
        ) : (
          <motion.div
            key="stepper"
            className={clsx(
              "flex items-center gap-0.5 rounded-full p-0.5",
              tone === "light" ? "bg-ink/[0.06] text-ink" : "bg-paper/10 text-paper",
            )}
            initial={{ width: 40, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button type="button" className={clsx(btn, "hover:bg-ink/10")} onClick={() => cart.setQty(item.kind, item.id, qty - 1)} aria-label={`Remove one ${item.name}`}>
              <MinusIcon />
            </button>
            <span className="min-w-6 text-center text-sm font-bold tabular-nums" aria-live="polite" aria-label={`${qty} in your table`}>
              {qty}
            </span>
            <button type="button" className={clsx(btn, "bg-mustard text-ink")} onClick={() => cart.add(item)} aria-label={`Add one more ${item.name}`}>
              <PlusIcon />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
