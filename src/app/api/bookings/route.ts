import { clientIp, isSameOrigin, json, problem, rateLimit, readJson, siteUrl, tooMany } from "@/lib/http";
import { bookingRequestSchema, fieldErrors } from "@/lib/booking/schema";
import { createBooking } from "@/lib/booking/service";
import { bookingErrorResponse } from "@/lib/booking/api";

/** POST /api/bookings → request a table. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return problem(403, "FORBIDDEN", "Bookings must come from this website.");

  const ip = clientIp(req);
  // Any attempt: a loose cap so nobody can hammer the endpoint.
  const attempts = rateLimit(`book:any:${ip}`, 30, 10 * 60_000);
  if (!attempts.ok) return tooMany(attempts.retryAfter);

  const body = await readJson(req);
  if (body === null) return problem(400, "BAD_REQUEST", "Send the booking as JSON.");

  const parsed = bookingRequestSchema.safeParse(body);
  if (!parsed.success) return problem(422, "INVALID", "Please check the highlighted fields.", { fields: fieldErrors(parsed.error) });

  // Well-formed submissions: the real limit. Fixing typos doesn't use it up.
  const submits = rateLimit(`book:${ip}`, 5, 10 * 60_000);
  if (!submits.ok) return tooMany(submits.retryAfter);

  // Honeypot: pretend success so bots learn nothing, but store nothing.
  if (parsed.data.company) {
    console.warn(`[bookings] honeypot filled from ${ip}; ignored`);
    return json({ ok: true }, 201);
  }

  try {
    const result = await createBooking(parsed.data, siteUrl(req));
    return json(result, 201);
  } catch (e) {
    return bookingErrorResponse(e);
  }
}
