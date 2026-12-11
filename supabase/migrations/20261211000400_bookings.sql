-- Bookings: capacity-safe creation and rescheduling.
--
-- Capacity is checked inside the same transaction as the insert, under a
-- transaction-scoped advisory lock keyed on the slot. Two guests requesting the
-- last covers at the same moment are serialised: the second one sees the first
-- one's row and gets SLOT_FULL. These functions are callable only with the
-- service-role key (the site's server routes), never from the browser.

alter table public.booking_settings
  add column timezone text not null default 'Asia/Kolkata',
  add column min_notice_minutes integer not null default 60 check (min_notice_minutes between 0 and 1440);

-- Statuses that hold a table
create function public.booking_holds_table(s public.booking_status) returns boolean
language sql immutable as $$ select s in ('requested', 'confirmed', 'seated') $$;

-- Covers already taken per slot, for the availability API
create function public.slot_covers(p_from date, p_to date)
returns table (booking_date date, booking_time time, covers integer)
language sql stable security definer set search_path = public as $$
  select b.booking_date, b.booking_time, sum(b.guests)::integer
  from public.bookings b
  where b.booking_date between p_from and p_to and public.booking_holds_table(b.status)
  group by b.booking_date, b.booking_time;
$$;

create function public.new_booking_reference() returns text
language plpgsql volatile as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- no 0/O, 1/I/L
  ref text := 'WOK-';
begin
  for i in 1..5 loop
    ref := ref || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return ref;
end;
$$;

create function public.lock_slot(p_date date, p_time time) returns void
language sql volatile as $$
  select pg_advisory_xact_lock(hashtextextended('booking-slot:' || p_date::text || ' ' || p_time::text, 0));
$$;

/**
 * Create a booking if the slot still has room. Raises SLOT_FULL (P0001) otherwise.
 * Slot validity (opening hours, booking window, notice) is checked by the server
 * route before calling; this function guarantees capacity.
 */
create function public.create_booking(
  p_date date,
  p_time time,
  p_guests integer,
  p_name text,
  p_phone text,
  p_email text,
  p_occasion text,
  p_seating text,
  p_notes text
) returns table (id uuid, reference text, manage_token uuid, status public.booking_status)
language plpgsql volatile security definer set search_path = public as $$
declare
  cap integer;
  taken integer;
  new_ref text;
begin
  select max_covers_per_slot into cap from public.booking_settings where booking_settings.id = 1;
  perform public.lock_slot(p_date, p_time);

  select coalesce(sum(b.guests), 0) into taken
  from public.bookings b
  where b.booking_date = p_date and b.booking_time = p_time and public.booking_holds_table(b.status);

  if taken + p_guests > cap then
    raise exception 'SLOT_FULL' using errcode = 'P0001', detail = format('%s of %s covers taken', taken, cap);
  end if;

  for attempt in 1..8 loop
    new_ref := public.new_booking_reference();
    begin
      return query
        insert into public.bookings as b (reference, booking_date, booking_time, guests, name, phone, email, occasion, seating, notes)
        values (new_ref, p_date, p_time, p_guests, p_name, p_phone, nullif(p_email, ''), nullif(p_occasion, ''), nullif(p_seating, ''), nullif(p_notes, ''))
        returning b.id, b.reference, b.manage_token, b.status;
      return;
    exception when unique_violation then
      -- reference collision; try another
    end;
  end loop;
  raise exception 'Could not allocate a booking reference';
end;
$$;

/** Move a booking (guest edit via manage link). Same capacity guarantee, excluding the booking itself. */
create function public.reschedule_booking(p_token uuid, p_date date, p_time time, p_guests integer)
returns table (id uuid, reference text, booking_date date, booking_time time, guests smallint, status public.booking_status)
language plpgsql volatile security definer set search_path = public as $$
declare
  cap integer;
  taken integer;
  current_row public.bookings%rowtype;
begin
  select * into current_row from public.bookings b where b.manage_token = p_token for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if current_row.status not in ('requested', 'confirmed') then
    raise exception 'NOT_EDITABLE' using errcode = 'P0001';
  end if;

  select max_covers_per_slot into cap from public.booking_settings where booking_settings.id = 1;
  perform public.lock_slot(p_date, p_time);

  select coalesce(sum(b.guests), 0) into taken
  from public.bookings b
  where b.booking_date = p_date and b.booking_time = p_time and public.booking_holds_table(b.status) and b.id <> current_row.id;

  if taken + p_guests > cap then
    raise exception 'SLOT_FULL' using errcode = 'P0001';
  end if;

  -- A changed booking goes back to "requested" so staff re-confirm it.
  return query
    update public.bookings b
    set booking_date = p_date, booking_time = p_time, guests = p_guests, status = 'requested'
    where b.id = current_row.id
    returning b.id, b.reference, b.booking_date, b.booking_time, b.guests, b.status;
end;
$$;

-- Status flow: requested → confirmed | declined | cancelled
--              confirmed → seated | no_show | cancelled
-- (staff may also undo a mistaken seated/no_show back to confirmed)
create function public.guard_booking_status() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status and not (
    (old.status = 'requested' and new.status in ('confirmed', 'declined', 'cancelled')) or
    (old.status = 'confirmed' and new.status in ('seated', 'no_show', 'cancelled', 'requested')) or
    (old.status in ('seated', 'no_show') and new.status = 'confirmed')
  ) then
    raise exception 'Booking status cannot change from % to %', old.status, new.status using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger bookings_status_flow before update of status on public.bookings
  for each row execute function public.guard_booking_status();

revoke all on function public.create_booking(date, time, integer, text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.reschedule_booking(uuid, date, time, integer) from public, anon, authenticated;
revoke all on function public.slot_covers(date, date) from public, anon, authenticated;
grant execute on function public.create_booking(date, time, integer, text, text, text, text, text, text) to service_role;
grant execute on function public.reschedule_booking(uuid, date, time, integer) to service_role;
grant execute on function public.slot_covers(date, date) to service_role;
