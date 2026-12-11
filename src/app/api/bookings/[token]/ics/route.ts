import { clientIp, problem, rateLimit, siteUrl, tooMany } from "@/lib/http";
import { manageTokenSchema } from "@/lib/booking/schema";
import { getBooking, icsFor } from "@/lib/booking/service";
import { bookingErrorResponse } from "@/lib/booking/api";

/** GET /api/bookings/:token/ics → calendar file for "Add to calendar". */
export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const limit = rateLimit(`ics:${clientIp(req)}`, 30, 10 * 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);
  const { token } = await ctx.params;
  if (!manageTokenSchema.safeParse(token).success) return problem(404, "NOT_FOUND", "We couldn't find that booking.");
  try {
    const found = await getBooking(token);
    if (!found) return problem(404, "NOT_FOUND", "We couldn't find that booking.");
    return new Response(icsFor(found.raw, found.data, siteUrl(req)), {
      headers: {
        "content-type": "text/calendar; charset=utf-8",
        "content-disposition": `attachment; filename="${found.raw.reference}.ics"`,
        "cache-control": "private, no-store",
        "x-robots-tag": "noindex",
      },
    });
  } catch (e) {
    return bookingErrorResponse(e);
  }
}
