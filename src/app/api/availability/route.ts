import type { NextRequest } from "next/server";
import { clientIp, json, problem, rateLimit, tooMany } from "@/lib/http";
import { availabilityFor } from "@/lib/booking/service";
import { bookingErrorResponse } from "@/lib/booking/api";
import { isValidIsoDate } from "@/lib/booking/time";

/** GET /api/availability?date=YYYY-MM-DD → every slot that day with free covers and status. */
export async function GET(req: NextRequest) {
  const limit = rateLimit(`avail:${clientIp(req)}`, 120, 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  const date = req.nextUrl.searchParams.get("date") ?? "";
  if (!isValidIsoDate(date)) return problem(400, "BAD_DATE", "Use ?date=YYYY-MM-DD");
  try {
    return json(await availabilityFor(date));
  } catch (e) {
    return bookingErrorResponse(e);
  }
}
