import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { manageTokenSchema } from "@/lib/booking/schema";
import { getPublicOrder } from "@/lib/orders/service";
import { OrderStatusView } from "@/components/orders/OrderStatusView";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <section className="min-h-[80svh] bg-maroon-ink px-5 pt-28 pb-20 text-paper sm:px-8 lg:pt-36">
      <div className="mx-auto max-w-[640px]">
        <Suspense
          fallback={
            <div className="rounded-[28px] bg-maroon p-6 ring-1 ring-paper/10 sm:p-8" aria-busy="true" aria-label="Loading your order">
              <div className="h-10 w-2/3 animate-pulse rounded-lg bg-paper/10" />
              <div className="mt-6 h-48 animate-pulse rounded-2xl bg-paper/[0.07]" />
            </div>
          }
        >
          <OrderLoader params={params} />
        </Suspense>
      </div>
    </section>
  );
}

async function OrderLoader({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await connection();
  const order = manageTokenSchema.safeParse(token).success ? await getPublicOrder(token).catch(() => "error" as const) : null;
  if (order === "error" || !order)
    return (
      <div className="rounded-[28px] bg-maroon p-6 ring-1 ring-paper/10 sm:p-8">
        <h1 className="display text-4xl sm:text-5xl">{order === "error" ? "We can't load orders right now" : "Order not found"}</h1>
        <p className="mt-4 text-paper/75">
          {order === "error" ? "Please try again in a minute." : "This link doesn't match an order."}{" "}
          <Link href="/#table" className="font-semibold text-mustard underline underline-offset-4">
            Back to the menu
          </Link>
        </p>
      </div>
    );
  return <OrderStatusView token={token} initial={order} />;
}
