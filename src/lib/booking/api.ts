import "server-only";
import { problem } from "@/lib/http";
import { BookingRuleError } from "./service";
import { BookingError } from "./store";
import { OrderError } from "@/lib/orders/store";
import { unavailableNames } from "@/lib/orders/service";
import { formatINR } from "@/lib/money";

/** Turn booking errors into friendly JSON responses; anything unexpected is logged and hidden. */
export async function bookingErrorResponse(e: unknown) {
  if (e instanceof OrderError) return orderErrorResponse(e);
  if (e instanceof BookingRuleError) return problem(422, e.problem.code, e.problem.message, { field: e.problem.field });
  if (e instanceof BookingError) {
    switch (e.code) {
      case "SLOT_FULL":
        return problem(409, "SLOT_FULL", "Someone just took the last tables at that time. Please pick another slot.", { field: "time" });
      case "NOT_FOUND":
        return problem(404, "NOT_FOUND", "We couldn't find that booking. Check the link in your email.");
      case "NOT_EDITABLE":
        return problem(409, "NOT_EDITABLE", "This booking can't be changed online any more. Please call us.");
      case "UNAVAILABLE":
        console.error("[bookings]", e.message);
        return problem(503, "UNAVAILABLE", "Online booking is temporarily unavailable. Please call us to book.");
    }
  }
  console.error("[bookings] unexpected error", e);
  return problem(500, "SERVER_ERROR", "Something went wrong on our side. Please try again, or call us.");
}

export async function orderErrorResponse(e: OrderError) {
  switch (e.code) {
    case "ITEM_UNAVAILABLE": {
      const items = await unavailableNames(e.detail);
      const names = items.map((i) => i.name).join(", ");
      return problem(409, "ITEM_UNAVAILABLE", `Sorry, ${names} ${items.length === 1 ? "isn't" : "aren't"} available right now. Remove ${items.length === 1 ? "it" : "them"} from your table and try again.`, { field: "preorder", items });
    }
    case "PREORDER_TOO_SMALL":
      return problem(422, "PREORDER_TOO_SMALL", `For a party this size the pre-order needs to be at least ${formatINR(Number(e.detail ?? 0))} before tax. Add a few more dishes.`, { field: "preorder" });
    case "BAD_CART":
      return problem(422, "BAD_CART", "Something in your table didn't look right. Please refresh and try again.", { field: "preorder" });
    case "ORDERS_DISABLED":
      return problem(403, "ORDERS_DISABLED", "We're not taking online orders right now. Book a table and order when you arrive.");
    case "NOT_FOUND":
      return problem(404, "NOT_FOUND", "We couldn't find that order.");
    case "BAD_TRANSITION":
      return problem(409, "BAD_TRANSITION", "That order has already moved on. Refresh the board.");
    case "UNAVAILABLE":
      return problem(503, "UNAVAILABLE", "Online ordering is temporarily unavailable.");
  }
}
