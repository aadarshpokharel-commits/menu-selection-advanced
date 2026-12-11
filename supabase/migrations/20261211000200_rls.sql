-- Row Level Security.
--  * Menu content and settings: anyone can read; only admins write.
--  * Bookings, orders, order items: no public access at all. The site inserts them
--    from server routes using the service-role key (which bypasses RLS) after
--    validating input and re-pricing from the database. Staff read and update them.
--  * Profiles: users see their own row; admins manage everyone.
--  * Audit log: admins read; rows are written only by the audit trigger.

-- Role helpers (security definer so they can read profiles regardless of RLS)
create function public.current_role_name() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_role_name() = 'admin', false);
$$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_role_name() in ('admin', 'staff'), false);
$$;

revoke all on function public.write_audit_log() from public;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.drinks enable row level security;
alter table public.party_boxes enable row level security;
alter table public.gallery_items enable row level security;
alter table public.events enable row level security;
alter table public.promos enable row level security;
alter table public.site_settings enable row level security;
alter table public.booking_settings enable row level security;
alter table public.bookings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.audit_log enable row level security;

-- ---------------------------------------------------------------------------
-- Public content: read for everyone, write for admins
-- (sold-out dishes stay readable so the site can show "Sold out")
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['categories', 'menu_items', 'drinks', 'party_boxes', 'site_settings', 'booking_settings'] loop
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_read', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin_write', t);
  end loop;

  -- hidden rows are visible to staff (for the admin editor) but not to the public
  foreach t in array array['gallery_items', 'events', 'promos'] loop
    execute format('create policy %I on public.%I for select to anon, authenticated using (is_active or public.is_staff())', t || '_read', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin_write', t);
  end loop;
end;
$$;

-- Staff can toggle "sold out" during service without full admin rights
create policy menu_items_staff_availability on public.menu_items
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy drinks_staff_availability on public.drinks
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- Bookings and orders: staff only (public writes go through server routes)
-- ---------------------------------------------------------------------------
create policy bookings_staff_read on public.bookings for select to authenticated using (public.is_staff());
create policy bookings_staff_insert on public.bookings for insert to authenticated with check (public.is_staff());
create policy bookings_staff_update on public.bookings for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy bookings_admin_delete on public.bookings for delete to authenticated using (public.is_admin());

create policy orders_staff_read on public.orders for select to authenticated using (public.is_staff());
create policy orders_staff_update on public.orders for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy orders_admin_delete on public.orders for delete to authenticated using (public.is_admin());

create policy order_items_staff_read on public.order_items for select to authenticated using (public.is_staff());

-- ---------------------------------------------------------------------------
-- Profiles and audit
-- ---------------------------------------------------------------------------
create policy profiles_self_read on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_admin_write on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy audit_admin_read on public.audit_log for select to authenticated using (public.is_admin());

-- Table privileges (RLS still applies on top of these)
revoke all on public.bookings, public.orders, public.order_items, public.audit_log from anon;

-- Staff (non-admin) updates to dishes and drinks may only change availability.
create function public.guard_staff_availability_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and (to_jsonb(new) - 'is_available' - 'updated_at') is distinct from (to_jsonb(old) - 'is_available' - 'updated_at') then
    raise exception 'Staff can only change availability (sold out) on %', tg_table_name
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger menu_items_staff_guard before update on public.menu_items
  for each row execute function public.guard_staff_availability_update();
create trigger drinks_staff_guard before update on public.drinks
  for each row execute function public.guard_staff_availability_update();
