import { clientIp, json, problem, rateLimit, tooMany } from "@/lib/http";
import { manageTokenSchema } from "@/lib/booking/schema";
import { getPublicOrder } from "@/lib/orders/service";
import { bookingErrorResponse } from "@/lib/booking/api";

/** GET /api/orders/:token → the guest's order status (polled by the status page). */
export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const limit = rateLimit(`order-status:${clientIp(req)}`, 120, 10 * 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);
  const { token } = await ctx.params;
  if (!manageTokenSchema.safeParse(token).success) return problem(404, "NOT_FOUND", "We couldn't find that order.");
  try {
    const order = await getPublicOrder(token);
    return order ? json({ order }) : problem(404, "NOT_FOUND", "We couldn't find that order.");
  } catch (e) {
    return bookingErrorResponse(e);
  }
}
