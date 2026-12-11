-- Orders: server-side pricing, pre-orders attached to bookings, status flow.
--
-- The browser only ever sends item ids and quantities. Prices, availability,
-- service charge and GST are taken from the database inside the same
-- transaction that writes the order, so a tampered cart can't change a total.

alter table public.orders
  add column public_token uuid not null unique default gen_random_uuid(),  -- guest's order-status link
  add column table_label text check (table_label is null or length(table_label) <= 20);

create unique index orders_one_preorder_per_booking on public.orders (booking_id)
  where type = 'preorder' and status <> 'cancelled';

-- Kitchen flow: new → preparing → ready → completed; anything open can be cancelled;
-- one step back is allowed to undo a mis-tap.
create function public.guard_order_status() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status and not (
    (old.status = 'new' and new.status in ('preparing', 'cancelled')) or
    (old.status = 'preparing' and new.status in ('ready', 'new', 'cancelled')) or
    (old.status = 'ready' and new.status in ('completed', 'preparing', 'cancelled')) or
    (old.status = 'completed' and new.status = 'ready')
  ) then
    raise exception 'Order status cannot change from % to %', old.status, new.status using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger orders_status_flow before update of status on public.orders
  for each row execute function public.guard_order_status();

/**
 * Price a cart: p_lines = [{ "kind": "dish"|"drink"|"box", "id": "<slug>", "qty": 1..20 }].
 * Raises BAD_CART for malformed input and ITEM_UNAVAILABLE (detail = comma-separated
 * kind:slug list) when anything is unknown or sold out.
 */
create function public.price_cart(p_lines jsonb)
returns table (item_kind public.order_item_kind, item_slug text, name text, unit_paise integer, quantity integer)
language plpgsql stable security definer set search_path = public as $$
declare
  missing text;
begin
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) = 0 or jsonb_array_length(p_lines) > 30 then
    raise exception 'BAD_CART' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_lines) l
    where coalesce(l ->> 'kind', '') not in ('dish', 'drink', 'box')
       or coalesce(l ->> 'id', '') !~ '^[a-z0-9-]{1,80}$'
       or jsonb_typeof(l -> 'qty') is distinct from 'number'
       or (l ->> 'qty')::numeric not between 1 and 20
       or (l ->> 'qty')::numeric <> floor((l ->> 'qty')::numeric)
  ) then
    raise exception 'BAD_CART' using errcode = 'P0001';
  end if;

  -- every line, merged by item, joined to its current price and availability
  return query
  with cart as (
    select l ->> 'kind' as kind, l ->> 'id' as slug, least(20, sum((l ->> 'qty')::integer))::integer as qty
    from jsonb_array_elements(p_lines) l
    group by 1, 2
  ),
  catalog as (
    select 'dish'::text as kind, m.slug, m.name, m.price_paise, m.is_available from public.menu_items m
    union all select 'drink', d.slug, d.name, d.price_paise, d.is_available from public.drinks d
    union all select 'box', x.slug, x.name, x.price_paise, x.is_available from public.party_boxes x
  ),
  priced as (
    select c.kind, c.slug, c.qty, k.name, k.price_paise, coalesce(k.is_available, false) as ok
    from cart c left join catalog k on k.kind = c.kind and k.slug = c.slug
  ),
  check_missing as (
    select string_agg(p.kind || ':' || p.slug, ',' order by p.kind, p.slug) as missing from priced p where not p.ok
  )
  select p.kind::public.order_item_kind, p.slug, p.name, p.price_paise, p.qty
  from priced p, check_missing m
  where public.assert_cart_available(m.missing)
  order by p.kind, p.slug;
end;
$$;

create function public.assert_cart_available(p_missing text) returns boolean
language plpgsql volatile as $$
begin
  if p_missing is not null then
    raise exception 'ITEM_UNAVAILABLE' using errcode = 'P0001', detail = p_missing;
  end if;
  return true;
end;
$$;

/**
 * Write a priced order. Service charge and GST come from booking_settings, using
 * the same rounding as src/lib/money.ts (service on subtotal, GST on subtotal + service).
 */
create function public.place_order(
  p_type public.order_type,
  p_lines jsonb,
  p_booking_id uuid default null,
  p_customer_name text default null,
  p_customer_phone text default null,
  p_table_label text default null,
  p_notes text default null
) returns table (id uuid, public_token uuid, subtotal_paise integer, service_charge_paise integer, tax_paise integer, total_paise integer)
language plpgsql volatile security definer set search_path = public as $$
declare
  s public.booking_settings%rowtype;
  sub integer;
  svc integer;
  tax integer;
  priced jsonb;
  new_order public.orders%rowtype;
begin
  select * into s from public.booking_settings where booking_settings.id = 1;
  if p_type <> 'preorder' and not s.takeaway_enabled then
    raise exception 'ORDERS_DISABLED' using errcode = 'P0001';
  end if;

  select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) into priced from public.price_cart(p_lines) p;

  select coalesce(sum((x ->> 'unit_paise')::integer * (x ->> 'quantity')::integer), 0)::integer into sub
  from jsonb_array_elements(priced) x;
  svc := case when s.service_charge_enabled then round(sub * s.service_charge_percent / 100.0)::integer else 0 end;
  tax := round((sub + svc) * s.gst_percent / 100.0)::integer;

  insert into public.orders as o (booking_id, type, customer_name, customer_phone, table_label, notes,
                                  subtotal_paise, service_charge_paise, tax_paise, total_paise)
  values (p_booking_id, p_type, nullif(p_customer_name, ''), nullif(p_customer_phone, ''), nullif(p_table_label, ''), nullif(p_notes, ''),
          sub, svc, tax, sub + svc + tax)
  returning * into new_order;

  insert into public.order_items (order_id, item_kind, item_slug, name_snapshot, price_snapshot_paise, quantity)
  select new_order.id, (x ->> 'item_kind')::public.order_item_kind, x ->> 'item_slug', x ->> 'name',
         (x ->> 'unit_paise')::integer, (x ->> 'quantity')::integer
  from jsonb_array_elements(priced) x;

  if p_booking_id is not null then
    update public.bookings set preorder_total_paise = new_order.total_paise where bookings.id = p_booking_id;
  end if;

  return query select new_order.id, new_order.public_token, sub, svc, tax, sub + svc + tax;
end;
$$;

/**
 * Booking plus pre-order in one transaction: if the cart can't be priced (sold
 * out, too small for a large party) the booking isn't created either.
 */
create function public.create_booking_with_preorder(
  p_date date,
  p_time time,
  p_guests integer,
  p_name text,
  p_phone text,
  p_email text,
  p_occasion text,
  p_seating text,
  p_notes text,
  p_lines jsonb
) returns table (id uuid, reference text, manage_token uuid, status public.booking_status, order_id uuid, order_token uuid)
language plpgsql volatile security definer set search_path = public as $$
declare
  s public.booking_settings%rowtype;
  b record;
  o record;
begin
  select * into s from public.booking_settings where booking_settings.id = 1;
  select * into b from public.create_booking(p_date, p_time, p_guests, p_name, p_phone, p_email, p_occasion, p_seating, p_notes);
  select * into o from public.place_order('preorder', p_lines, b.id, p_name, p_phone, null, null);

  if p_guests >= s.large_party_from and o.subtotal_paise < p_guests * s.minimum_preorder_per_guest_paise then
    raise exception 'PREORDER_TOO_SMALL' using errcode = 'P0001',
      detail = (p_guests * s.minimum_preorder_per_guest_paise)::text;
  end if;

  return query select b.id, b.reference, b.manage_token, b.status, o.id, o.public_token;
end;
$$;

-- Cancelling a booking cancels its pre-order too.
create function public.cancel_preorder_with_booking() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('cancelled', 'declined') and old.status is distinct from new.status then
    update public.orders set status = 'cancelled'
    where booking_id = new.id and type = 'preorder' and orders.status in ('new', 'preparing');
  end if;
  return new;
end;
$$;
create trigger bookings_cancel_preorder after update of status on public.bookings
  for each row execute function public.cancel_preorder_with_booking();

revoke all on function public.price_cart(jsonb) from public, anon, authenticated;
revoke all on function public.place_order(public.order_type, jsonb, uuid, text, text, text, text) from public, anon, authenticated;
revoke all on function public.create_booking_with_preorder(date, time, integer, text, text, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.price_cart(jsonb) to service_role;
grant execute on function public.place_order(public.order_type, jsonb, uuid, text, text, text, text) to service_role;
grant execute on function public.create_booking_with_preorder(date, time, integer, text, text, text, text, text, text, jsonb) to service_role;
