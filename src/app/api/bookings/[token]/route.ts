import { clientIp, isSameOrigin, json, problem, rateLimit, readJson, siteUrl, tooMany } from "@/lib/http";
import { fieldErrors, manageTokenSchema, rescheduleSchema } from "@/lib/booking/schema";
import { cancelBooking, getBooking, rescheduleBooking } from "@/lib/booking/service";
import { bookingErrorResponse } from "@/lib/booking/api";

type Ctx = { params: Promise<{ token: string }> };

/**
 * The guest's private manage link. The token is an unguessable UUID sent only
 * to the guest; it is the only credential, so every method validates it and
 * is rate limited.
 */
async function guard(req: Request, ctx: Ctx, write: boolean) {
  const limit = rateLimit(`manage:${clientIp(req)}`, write ? 10 : 60, 10 * 60_000);
  if (!limit.ok) return { error: tooMany(limit.retryAfter) };
  if (write && !isSameOrigin(req)) return { error: problem(403, "FORBIDDEN", "Changes must come from this website.") };
  const { token } = await ctx.params;
  if (!manageTokenSchema.safeParse(token).success) return { error: problem(404, "NOT_FOUND", "We couldn't find that booking.") };
  return { token };
}

export async function GET(req: Request, ctx: Ctx) {
  const g = await guard(req, ctx, false);
  if ("error" in g) return g.error;
  try {
    const found = await getBooking(g.token);
    return found ? json({ booking: found.booking }) : problem(404, "NOT_FOUND", "We couldn't find that booking.");
  } catch (e) {
    return bookingErrorResponse(e);
  }
}

/** PATCH → move to another date/time or change party size. */
export async function PATCH(req: Request, ctx: Ctx) {
  const g = await guard(req, ctx, true);
  if ("error" in g) return g.error;
  const body = await readJson(req);
  const parsed = rescheduleSchema.safeParse(body);
  if (!parsed.success) return problem(422, "INVALID", "Please check the highlighted fields.", { fields: fieldErrors(parsed.error) });
  try {
    return json({ booking: await rescheduleBooking(g.token, parsed.data, siteUrl(req)) });
  } catch (e) {
    return bookingErrorResponse(e);
  }
}

/** DELETE → cancel (the row is kept with status "cancelled"). */
export async function DELETE(req: Request, ctx: Ctx) {
  const g = await guard(req, ctx, true);
  if ("error" in g) return g.error;
  try {
    return json({ booking: await cancelBooking(g.token, siteUrl(req)) });
  } catch (e) {
    return bookingErrorResponse(e);
  }
}
