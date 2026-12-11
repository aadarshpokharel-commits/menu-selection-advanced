import type { Metadata } from "next";
import { staffAccess } from "@/lib/auth/staff";
import { OrderBoard } from "@/components/orders/OrderBoard";

export const metadata: Metadata = { title: "Order board" };

export default function OrdersPage() {
  const access = staffAccess();
  if (!access.ok)
    return (
      <div className="mx-auto max-w-xl px-6 py-20">
        <h1 className="display text-4xl text-crimson">Staff only</h1>
        <p className="mt-3 text-ink/70">{access.message}</p>
      </div>
    );
  return <OrderBoard devMode={access.mode === "dev-open"} />;
}
