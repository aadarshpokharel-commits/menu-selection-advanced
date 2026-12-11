import { redirect } from "next/navigation";

/** The dashboard arrives with the admin panel in Phase 6; until then /admin opens the order board. */
export default function AdminHome() {
  redirect("/admin/orders");
}
