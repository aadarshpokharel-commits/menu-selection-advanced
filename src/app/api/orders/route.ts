import { clientIp, isSameOrigin, json, problem, rateLimit, readJson, tooMany } from "@/lib/http";
import { fieldErrors, orderRequestSchema } from "@/lib/booking/schema";
import { placeOrder } from "@/lib/orders/service";
import { bookingErrorResponse } from "@/lib/booking/api";

/** POST /api/orders → takeaway or dine-in order without a booking (when enabled). Pay at the restaurant. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return problem(403, "FORBIDDEN", "Orders must come from this website.");
  const ip = clientIp(req);
  // Any attempt: a loose cap so nobody can hammer the endpoint.
  const attempts = rateLimit(`order:any:${ip}`, 30, 10 * 60_000);
  if (!attempts.ok) return tooMany(attempts.retryAfter);

  const body = await readJson(req, 16_384);
  if (body === null) return problem(400, "BAD_REQUEST", "Send the order as JSON.");
  const parsed = orderRequestSchema.safeParse(body);
  if (!parsed.success) return problem(422, "INVALID", "Please check the highlighted fields.", { fields: fieldErrors(parsed.error) });

  // Well-formed submissions: the real limit. Fixing typos doesn't use it up.
  const submits = rateLimit(`order:${ip}`, 5, 10 * 60_000);
  if (!submits.ok) return tooMany(submits.retryAfter);
  if (parsed.data.company) {
    console.warn(`[orders] honeypot filled from ${ip}; ignored`);
    return json({ ok: true }, 201);
  }
  try {
    return json(await placeOrder(parsed.data), 201);
  } catch (e) {
    return bookingErrorResponse(e);
  }
}
