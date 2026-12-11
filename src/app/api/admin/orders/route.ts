import { json, problem } from "@/lib/http";
import { staffAccess } from "@/lib/auth/staff";
import { boardOrders } from "@/lib/orders/service";
import { bookingErrorResponse } from "@/lib/booking/api";

/** GET /api/admin/orders → today's board plus upcoming pre-orders (staff only). */
export async function GET() {
  const access = staffAccess();
  if (!access.ok) return problem(access.status, "STAFF_ONLY", access.message);
  try {
    return json(await boardOrders());
  } catch (e) {
    return bookingErrorResponse(e);
  }
}
