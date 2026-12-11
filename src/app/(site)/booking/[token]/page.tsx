import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { manageTokenSchema } from "@/lib/booking/schema";
import { getBooking } from "@/lib/booking/service";
import { ManageBooking } from "@/components/booking/ManageBooking";

export const metadata: Metadata = {
  title: "Your booking",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function BookingPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <section className="min-h-[80svh] bg-maroon-ink px-5 pt-28 pb-20 text-paper sm:px-8 lg:pt-36">
      <div className="mx-auto max-w-[640px]">
        <Suspense fallback={<LoadingCard />}>
          <BookingLoader params={params} />
        </Suspense>
      </div>
    </section>
  );
}

async function BookingLoader({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // Per-request: reads live booking state and compares it with the current time.
  await connection();
  const found = manageTokenSchema.safeParse(token).success ? await getBooking(token).catch(() => "error" as const) : null;

  if (found === "error")
    return (
      <Notice title="We can't load bookings right now">
        Please try again in a minute, or call us and we&apos;ll sort it out.
      </Notice>
    );
  if (!found)
    return (
      <Notice title="Booking not found">
        This link doesn&apos;t match a booking. Check the link in your confirmation email, or{" "}
        <Link href="/#book" className="font-semibold text-mustard underline underline-offset-4">
          book a new table
        </Link>
        .
      </Notice>
    );
  return <ManageBooking token={token} initial={found.booking} />;
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[28px] bg-maroon p-6 ring-1 ring-paper/10 sm:p-8">
      <h1 className="display text-4xl sm:text-5xl">{title}</h1>
      <p className="mt-4 text-paper/75">{children}</p>
    </div>
  );
}

function LoadingCard() {
  return (
    <div className="rounded-[28px] bg-maroon p-6 ring-1 ring-paper/10 sm:p-8" aria-busy="true" aria-label="Loading your booking">
      <div className="h-10 w-2/3 animate-pulse rounded-lg bg-paper/10" />
      <div className="mt-6 h-40 animate-pulse rounded-2xl bg-paper/[0.07]" />
    </div>
  );
}
