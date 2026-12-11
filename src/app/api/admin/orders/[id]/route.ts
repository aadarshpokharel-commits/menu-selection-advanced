import { isSameOrigin, json, problem, readJson } from "@/lib/http";
import { staffAccess } from "@/lib/auth/staff";
import { orderStatusSchema } from "@/lib/booking/schema";
import { setOrderStatus } from "@/lib/orders/service";
import { bookingErrorResponse } from "@/lib/booking/api";
import { z } from "zod";

/** PATCH /api/admin/orders/:id { status } → move an order along the kitchen flow (staff only). */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const access = staffAccess();
  if (!access.ok) return problem(access.status, "STAFF_ONLY", access.message);
  if (!isSameOrigin(req)) return problem(403, "FORBIDDEN", "Changes must come from this website.");
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return problem(404, "NOT_FOUND", "We couldn't find that order.");
  const parsed = orderStatusSchema.safeParse(await readJson(req));
  if (!parsed.success) return problem(422, "INVALID", "Unknown status.");
  try {
    return json({ order: await setOrderStatus(id, parsed.data.status) });
  } catch (e) {
    return bookingErrorResponse(e);
  }
}
