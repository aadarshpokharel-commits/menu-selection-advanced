/**
 * Runs every migration plus seed.sql against an in-memory Postgres (PGlite) and
 * checks constraints and Row Level Security. No Docker or Supabase account needed.
 * Run: npm run db:verify
 *
 * A small shim stands in for the parts of Supabase that aren't plain Postgres:
 * the auth schema (auth.users, auth.uid()), the anon/authenticated roles, and
 * storage.buckets / storage.objects.
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { categories, menuItems } from "../src/data/menu";
import { barEvents, drinks, gallery, partyBoxes } from "../src/data/content";
import { siteConfig } from "../src/config/site";

const root = resolve(__dirname, "..");
const SHIM = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
`;
// Supabase's default privileges: new tables and functions in public are usable by
// anon/authenticated, and RLS (plus explicit revokes in migrations) decides the rest.
const DEFAULT_PRIVILEGES = `
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
`;

let failures = 0;
const ok = (msg: string) => console.log(`  ✓ ${msg}`);
const fail = (msg: string) => {
  failures++;
  console.log(`  ✗ ${msg}`);
};

async function main() {
  const db = new PGlite();
  await db.exec(SHIM);
  await db.exec(DEFAULT_PRIVILEGES);

  const migrations = readdirSync(resolve(root, "supabase/migrations")).filter((f) => f.endsWith(".sql")).sort();
  for (const f of migrations) {
    await db.exec(readFileSync(resolve(root, "supabase/migrations", f), "utf8"));
    ok(`migration ${f}`);
  }
  await db.exec(readFileSync(resolve(root, "supabase/seed.sql"), "utf8"));
  ok("seed.sql");

  const count = async (sql: string) => Number((await db.query<{ n: number }>(sql)).rows[0].n);

  console.log("\nSeed contents");
  const expect: [string, number][] = [
    ["categories", categories.length],
    ["menu_items", menuItems.length],
    ["drinks", drinks.length],
    ["party_boxes", partyBoxes.length],
    ["gallery_items", gallery.length],
    ["events", barEvents.length],
    ["promos", siteConfig.tickerItems.length + 1],
    ["site_settings", 1],
    ["booking_settings", 1],
  ];
  for (const [t, n] of expect) {
    const got = await count(`select count(*)::int n from public.${t}`);
    got === n ? ok(`${t}: ${got} rows`) : fail(`${t}: expected ${n}, got ${got}`);
  }
  const heroes = await db.query<{ slug: string }>("select slug from public.menu_items where is_featured order by hero_order");
  const heroSlugs = heroes.rows.map((r) => r.slug).join(",");
  heroSlugs === "red-oil-wontons,kung-pao-prawns,black-pepper-chicken,garlic-broccoli"
    ? ok(`hero order: ${heroSlugs}`)
    : fail(`hero order wrong: ${heroSlugs}`);

  // users for role tests
  const ADMIN = "00000000-0000-0000-0000-0000000000a1";
  const STAFF = "00000000-0000-0000-0000-0000000000b2";
  const NOBODY = "00000000-0000-0000-0000-0000000000c3";
  await db.exec(`
    insert into auth.users (id, email) values ('${ADMIN}', 'admin@test'), ('${STAFF}', 'staff@test'), ('${NOBODY}', 'guest@test');
    insert into public.profiles (id, role) values ('${ADMIN}', 'admin'), ('${STAFF}', 'staff');
    insert into public.bookings (reference, booking_date, booking_time, guests, name, phone)
      values ('WOK-7K2P9', current_date + 1, '19:30', 4, 'Test Guest', '+919876543210');
    update public.events set is_active = false where slug = 'e6';
  `);

  const rejectsSql = async (label: string, sql: string) => {
    try {
      await db.exec(sql);
      fail(`${label} was accepted`);
    } catch {
      ok(`${label} is rejected`);
    }
  };

  /** Run statements as a role; returns error message or null. */
  async function as(role: "anon" | "authenticated" | "service_role", sub: string | null, sql: string) {
    try {
      await db.exec("begin");
      await db.exec(`set local role ${role}`);
      if (sub) await db.exec(`select set_config('request.jwt.claim.sub', '${sub}', true)`);
      const res = await db.query<Record<string, unknown>>(sql);
      await db.exec("commit");
      return { rows: res.rows, affected: res.affectedRows ?? 0, error: null as string | null };
    } catch (e) {
      await db.exec("rollback");
      return { rows: [], affected: 0, error: (e as Error).message };
    }
  }

  console.log("\nAnonymous visitor");
  let r = await as("anon", null, "select count(*)::int n from public.menu_items");
  Number(r.rows[0]?.n) === menuItems.length ? ok("can read the menu") : fail(`menu read: ${r.error ?? r.rows[0]?.n}`);
  r = await as("anon", null, "select count(*)::int n from public.events");
  Number(r.rows[0]?.n) === barEvents.length - 1 ? ok("hidden events are not visible") : fail(`events visible: ${r.rows[0]?.n} ${r.error ?? ""}`);
  r = await as("anon", null, "select * from public.bookings");
  r.error ? ok("cannot read bookings") : fail(`read ${r.rows.length} bookings`);
  r = await as("anon", null, "insert into public.bookings (reference, booking_date, booking_time, guests, name, phone) values ('WOK-AAAAA', current_date, '12:00', 2, 'x', '1234567')");
  r.error ? ok("cannot insert bookings directly") : fail("inserted a booking");
  r = await as("anon", null, "update public.menu_items set price_paise = 1");
  !r.error && r.affected === 0 ? ok("cannot change prices (0 rows updated)") : r.error ? ok("cannot change prices (denied)") : fail(`updated ${r.affected} prices`);
  r = await as("anon", null, "select * from public.audit_log");
  r.error ? ok("cannot read audit log") : fail("read audit log");

  console.log("\nSigned-in user without a staff profile");
  r = await as("authenticated", NOBODY, "select count(*)::int n from public.bookings");
  Number(r.rows[0]?.n) === 0 ? ok("sees no bookings") : fail(`sees ${r.rows[0]?.n} bookings ${r.error ?? ""}`);
  r = await as("authenticated", NOBODY, "update public.menu_items set is_available = false where slug = 'mapo-tofu'");
  r.affected === 0 ? ok("cannot mark dishes sold out") : fail(`updated ${r.affected} ${r.error ?? ""}`);

  console.log("\nStaff");
  r = await as("authenticated", STAFF, "select count(*)::int n from public.bookings");
  Number(r.rows[0]?.n) === 1 ? ok("can read bookings") : fail(`bookings: ${r.rows[0]?.n} ${r.error ?? ""}`);
  r = await as("authenticated", STAFF, "update public.menu_items set is_available = false where slug = 'mapo-tofu'");
  r.affected === 1 && !r.error ? ok("can mark a dish sold out") : fail(`sold out: ${r.affected} ${r.error ?? ""}`);
  r = await as("authenticated", STAFF, "update public.menu_items set price_paise = 100 where slug = 'mapo-tofu'");
  r.error ? ok("cannot change prices") : fail("staff changed a price");
  r = await as("authenticated", STAFF, "update public.site_settings set phone = '0'");
  r.affected === 0 ? ok("cannot change site settings") : fail(`changed settings ${r.error ?? ""}`);
  r = await as("authenticated", STAFF, "select count(*)::int n from public.events");
  Number(r.rows[0]?.n) === barEvents.length ? ok("sees hidden events (for the editor)") : fail(`events: ${r.rows[0]?.n}`);

  console.log("\nAdmin");
  r = await as("authenticated", ADMIN, "update public.menu_items set price_paise = 46500 where slug = 'red-oil-wontons'");
  r.affected === 1 && !r.error ? ok("can change prices") : fail(`price: ${r.error}`);
  r = await as("authenticated", ADMIN, "select count(*)::int n from public.audit_log where actor is not null");
  Number(r.rows[0]?.n) >= 2 ? ok(`audit log records who changed what (${r.rows[0]?.n} entries with an actor)`) : fail(`audit: ${r.rows[0]?.n} ${r.error ?? ""}`);

  console.log("\nBookings (capacity and status flow)");
  const cap = Number((await db.query<{ c: number }>("select max_covers_per_slot c from public.booking_settings")).rows[0].c);
  const slot = "current_date + 1, '19:30'";
  r = await as("anon", null, `select * from public.create_booking(${slot}, 2, 'A', '+911234567', null, null, null, null)`);
  r.error ? ok("visitors cannot call create_booking directly") : fail("anon created a booking via RPC");
  r = await as("authenticated", NOBODY, "select * from public.slot_covers(current_date, current_date + 14)");
  r.error ? ok("visitors cannot read slot covers directly") : fail("authenticated read slot_covers");

  // seed booking holds 4 covers at this slot; fill the rest
  r = await as("service_role", null, `select * from public.create_booking(${slot}, ${cap - 4}, 'Big Party', '+919999999999', 'a@b.co', 'Birthday', 'indoor', 'Cake at 9')`);
  const bigRef = String(r.rows[0]?.reference ?? "");
  !r.error && /^WOK-[A-HJKMNP-Z2-9]{5}$/.test(bigRef) ? ok(`server creates a booking up to capacity (${bigRef})`) : fail(`create: ${r.error ?? bigRef}`);
  r = await as("service_role", null, `select * from public.create_booking(${slot}, 1, 'One More', '+919999999998', null, null, null, null)`);
  r.error?.includes("SLOT_FULL") ? ok("one cover over capacity is refused (SLOT_FULL)") : fail(`overbooked: ${r.error ?? "accepted"}`);
  r = await as("service_role", null, "select covers from public.slot_covers(current_date + 1, current_date + 1) where booking_time = '19:30'");
  Number(r.rows[0]?.covers) === cap ? ok(`slot_covers reports ${cap}/${cap}`) : fail(`slot_covers: ${JSON.stringify(r.rows)} ${r.error ?? ""}`);

  await db.exec(`update public.bookings set status = 'cancelled' where reference = '${bigRef}'`);
  r = await as("service_role", null, `select * from public.create_booking(${slot}, 2, 'After Cancel', '+919999999997', null, null, null, null)`);
  !r.error ? ok("a cancellation frees the covers again") : fail(`after cancel: ${r.error}`);

  const token = (await db.query<{ t: string }>("select manage_token t from public.bookings where reference = 'WOK-7K2P9'")).rows[0].t;
  r = await as("service_role", null, `select * from public.reschedule_booking('${token}', current_date + 2, '20:00', 6)`);
  !r.error && r.rows[0]?.guests === 6 && r.rows[0]?.status === "requested" ? ok("guest can move a booking via its manage token") : fail(`reschedule: ${r.error ?? JSON.stringify(r.rows)}`);
  r = await as("service_role", null, `select * from public.reschedule_booking('${token}', current_date + 2, '20:00', ${cap + 1})`);
  r.error?.includes("SLOT_FULL") ? ok("moving into a full slot is refused") : fail(`reschedule over cap: ${r.error ?? "accepted"}`);
  r = await as("service_role", null, "select * from public.reschedule_booking('00000000-0000-0000-0000-000000000000', current_date + 2, '20:00', 2)");
  r.error?.includes("NOT_FOUND") ? ok("unknown manage token is refused") : fail(`bad token: ${r.error ?? "accepted"}`);

  await rejectsSql("requested → seated", "update public.bookings set status = 'seated' where reference = 'WOK-7K2P9'");
  try {
    await db.exec("update public.bookings set status = 'confirmed' where reference = 'WOK-7K2P9'; update public.bookings set status = 'seated' where reference = 'WOK-7K2P9';");
    ok("requested → confirmed → seated is allowed");
  } catch (e) {
    fail(`status flow: ${(e as Error).message}`);
  }
  r = await as("service_role", null, `select * from public.reschedule_booking('${token}', current_date + 3, '20:00', 2)`);
  r.error?.includes("NOT_EDITABLE") ? ok("a seated booking can no longer be edited by the guest") : fail(`edit seated: ${r.error ?? "accepted"}`);

  console.log("\nOrders (server pricing, pre-orders, kitchen flow)");
  const priceOf = async (table: string, slug: string) =>
    Number((await db.query<{ p: number }>(`select price_paise p from public.${table} where slug = '${slug}'`)).rows[0].p);
  const settings = (await db.query<{ gst: string; svc_on: boolean; svc: string; minpp: number; large: number }>(
    "select gst_percent gst, service_charge_enabled svc_on, service_charge_percent svc, minimum_preorder_per_guest_paise minpp, large_party_from large from public.booking_settings",
  )).rows[0];
  const expectTotals = (sub: number) => {
    const service = settings.svc_on ? Math.round((sub * Number(settings.svc)) / 100) : 0;
    const tax = Math.round(((sub + service) * Number(settings.gst)) / 100);
    return { sub, service, tax, total: sub + service + tax };
  };
  const cartJson = (lines: unknown) => `'${JSON.stringify(lines)}'::jsonb`;

  r = await as("anon", null, `select * from public.place_order('takeaway', ${cartJson([{ kind: "dish", id: "kung-pao-prawns", qty: 1 }])})`);
  r.error ? ok("visitors cannot call place_order directly") : fail("anon placed an order");

  await db.exec("update public.booking_settings set takeaway_enabled = false");
  r = await as("service_role", null, `select * from public.place_order('takeaway', ${cartJson([{ kind: "dish", id: "kung-pao-prawns", qty: 1 }])})`);
  r.error?.includes("ORDERS_DISABLED") ? ok("takeaway is refused while switched off") : fail(`takeaway off: ${r.error ?? "accepted"}`);
  await db.exec("update public.booking_settings set takeaway_enabled = true");

  // tampered cart: extra price fields are ignored, duplicates merge
  const tampered = [
    { kind: "dish", id: "kung-pao-prawns", qty: 2, unitPaise: 1, price: 1 },
    { kind: "drink", id: "yuzu-sunset", qty: 1, unitPaise: 1 },
    { kind: "dish", id: "kung-pao-prawns", qty: 1 },
  ];
  r = await as("service_role", null, `select * from public.place_order('takeaway', ${cartJson(tampered)}, null, 'Asha', '+91 9876543210', null, 'Extra chilli')`);
  const expected = expectTotals(3 * (await priceOf("menu_items", "kung-pao-prawns")) + (await priceOf("drinks", "yuzu-sunset")));
  const got = r.rows[0] as Record<string, number> | undefined;
  got && got.subtotal_paise === expected.sub && got.tax_paise === expected.tax && got.service_charge_paise === expected.service && got.total_paise === expected.total
    ? ok(`prices come from the database, not the cart (₹${expected.total / 100} incl. GST; client said ₹0.03)`)
    : fail(`pricing: ${r.error ?? JSON.stringify(got)} expected ${JSON.stringify(expected)}`);
  const items = (await db.query<{ n: number; q: number }>(`select count(*)::int n, sum(quantity)::int q from public.order_items where order_id = '${got?.id}'`)).rows[0];
  items.n === 2 && items.q === 4 ? ok("duplicate lines merge into one item row") : fail(`items: ${JSON.stringify(items)}`);

  for (const [label, lines] of [
    ["quantity 0", [{ kind: "dish", id: "kung-pao-prawns", qty: 0 }]],
    ["quantity 2.5", [{ kind: "dish", id: "kung-pao-prawns", qty: 2.5 }]],
    ["unknown kind", [{ kind: "car", id: "kung-pao-prawns", qty: 1 }]],
    ["empty cart", []],
    ["31 lines", Array.from({ length: 31 }, () => ({ kind: "dish", id: "kung-pao-prawns", qty: 1 }))],
  ] as const) {
    r = await as("service_role", null, `select * from public.place_order('takeaway', ${cartJson(lines)})`);
    r.error?.includes("BAD_CART") ? ok(`${label} is rejected`) : fail(`${label}: ${r.error ?? "accepted"}`);
  }
  r = await as("service_role", null, `select * from public.place_order('takeaway', ${cartJson([{ kind: "dish", id: "mapo-tofu", qty: 1 }, { kind: "dish", id: "no-such-dish", qty: 1 }])})`);
  r.error?.includes("ITEM_UNAVAILABLE") ? ok("sold-out and unknown items are refused") : fail(`unavailable: ${r.error ?? "accepted"}`);
  try {
    await db.query(`select * from public.price_cart(${cartJson([{ kind: "dish", id: "mapo-tofu", qty: 1 }, { kind: "dish", id: "no-such-dish", qty: 1 }])})`);
    fail("price_cart accepted sold-out items");
  } catch (e) {
    const detail = (e as { detail?: string }).detail ?? "";
    detail === "dish:mapo-tofu,dish:no-such-dish" ? ok(`the error names them (${detail})`) : fail(`detail: ${detail}`);
  }

  // booking + pre-order, atomically
  const bookingsBefore = Number((await db.query<{ n: number }>("select count(*)::int n from public.bookings")).rows[0].n);
  const big = settings.large;
  r = await as("service_role", null, `select * from public.create_booking_with_preorder(current_date + 4, '19:00', ${big}, 'Party', '+919000000000', null, null, null, null, ${cartJson([{ kind: "dish", id: "garlic-broccoli", qty: 1 }])})`);
  const bookingsAfter = Number((await db.query<{ n: number }>("select count(*)::int n from public.bookings")).rows[0].n);
  r.error?.includes("PREORDER_TOO_SMALL") && bookingsAfter === bookingsBefore
    ? ok(`a party of ${big} with a too-small pre-order is refused, and no booking is left behind`)
    : fail(`small preorder: ${r.error ?? "accepted"} (${bookingsBefore}→${bookingsAfter})`);

  const qty = Math.ceil((big * settings.minpp) / (await priceOf("party_boxes", "dim-sum-party-box")));
  r = await as("service_role", null, `select * from public.create_booking_with_preorder(current_date + 4, '19:00', ${big}, 'Party', '+919000000000', 'p@x.co', 'Birthday', 'Indoor', null, ${cartJson([{ kind: "box", id: "dim-sum-party-box", qty }])})`);
  const pre = r.rows[0] as { id: string; order_id: string } | undefined;
  const linked = pre
    ? (await db.query<{ bt: number; ot: number; t: string }>(`select b.preorder_total_paise bt, o.total_paise ot, o.type::text t from public.bookings b join public.orders o on o.booking_id = b.id where b.id = '${pre.id}'`)).rows[0]
    : undefined;
  linked && linked.bt === linked.ot && linked.t === "preorder"
    ? ok(`booking and pre-order are created together (pre-order ₹${linked.ot / 100} recorded on the booking)`)
    : fail(`with preorder: ${r.error ?? JSON.stringify(linked)}`);
  r = await as("service_role", null, `select * from public.place_order('preorder', ${cartJson([{ kind: "dish", id: "garlic-broccoli", qty: 1 }])}, '${pre?.id}')`);
  r.error ? ok("a booking can't get a second open pre-order") : fail("second preorder accepted");

  await rejectsSql("order new → ready", `update public.orders set status = 'ready' where id = '${pre?.order_id}'`);
  try {
    await db.exec(`update public.orders set status = 'preparing' where id = '${got?.id}'; update public.orders set status = 'ready' where id = '${got?.id}'; update public.orders set status = 'completed' where id = '${got?.id}';`);
    ok("order new → preparing → ready → completed is allowed");
  } catch (e) {
    fail(`order flow: ${(e as Error).message}`);
  }
  await db.exec(`update public.bookings set status = 'cancelled' where id = '${pre?.id}'`);
  const preStatus = (await db.query<{ s: string }>(`select status::text s from public.orders where id = '${pre?.order_id}'`)).rows[0].s;
  preStatus === "cancelled" ? ok("cancelling a booking cancels its pre-order") : fail(`preorder after cancel: ${preStatus}`);
  r = await as("authenticated", NOBODY, "select count(*)::int n from public.orders");
  Number(r.rows[0]?.n) === 0 ? ok("signed-in non-staff see no orders") : fail(`orders visible: ${r.rows[0]?.n}`);
  r = await as("authenticated", STAFF, "select count(*)::int n from public.order_items");
  Number(r.rows[0]?.n) > 0 ? ok("staff can read order items for the board") : fail(`staff items: ${r.error ?? r.rows[0]?.n}`);

  console.log("\nConstraints");
  const rejects = async (label: string, sql: string) => {
    try {
      await db.exec(sql);
      fail(`${label} was accepted`);
    } catch {
      ok(`${label} is rejected`);
    }
  };
  await rejects("unknown dietary tag", "update public.menu_items set dietary_tags = '{halal-ish}' where slug = 'mapo-tofu'");
  await rejects("spice level 9", "update public.menu_items set spice_level = 9 where slug = 'mapo-tofu'");
  await rejects("negative price", "update public.drinks set price_paise = -1 where slug = 'yuzu-sunset'");
  await rejects("bad booking reference", "insert into public.bookings (reference, booking_date, booking_time, guests, name, phone) values ('ABC', current_date, '12:00', 2, 'x', '1234567')");
  await rejects("pre-order without booking", "insert into public.orders (type) values ('preorder')");
  await rejects("totals that don't add up", "insert into public.orders (type, subtotal_paise, tax_paise, total_paise) values ('takeaway', 1000, 50, 2000)");
  await rejects("second settings row", "insert into public.site_settings (id, brand_name, tagline, eyebrow, description, phone, email, footer_heading) values (2,'a','b','c','d','e','f','g')");

  await db.close();
  console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
