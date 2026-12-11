-- The Wok: core schema.
-- Prices are integers in paise (₹1 = 100 paise). Public ids used by the site and
-- the cart are the `slug` columns; `id` uuids stay internal.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'staff');
create type public.booking_status as enum ('requested', 'confirmed', 'declined', 'seated', 'no_show', 'cancelled');
create type public.order_type as enum ('preorder', 'dine_in', 'takeaway');
create type public.order_status as enum ('new', 'preparing', 'ready', 'completed', 'cancelled');
create type public.payment_status as enum ('unpaid', 'pending', 'paid', 'refunded', 'failed');
create type public.promo_kind as enum ('ticker', 'special');
create type public.drink_kind as enum ('cocktail', 'tea', 'zero');
create type public.order_item_kind as enum ('dish', 'drink', 'box');

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at current
-- ---------------------------------------------------------------------------
create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Staff profiles (one row per Supabase Auth user who can use /admin)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'staff',
  full_name text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Menu
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  sort_order integer not null default 0,
  icon text,
  stamp text,                 -- Chinese character stamp on the menu book page
  book_line text,             -- one line under the photo on the menu book page
  book_page_image text,       -- Storage URL; null = use book_art illustration
  book_art jsonb,             -- illustration recipe used until a photo exists
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  description text not null default '',
  price_paise integer not null check (price_paise >= 0),
  image_url text,
  spice_level smallint not null default 0 check (spice_level between 0 and 5),
  dietary_tags text[] not null default '{}'
    check (dietary_tags <@ array['v', 'vg', 'spicy', 'nuts', 'gf']::text[]),
  is_available boolean not null default true,      -- false = "sold out"
  is_featured boolean not null default false,      -- shown in the hero
  hero_order integer,
  ingredient_tags jsonb not null default '[]'::jsonb,  -- [{ "label": "Chilli oil", "color": "#C8281E" }]
  flavor text,                -- hero flavour line, e.g. "Fiery, tangy, salty"
  hero_title text[],          -- two hero title lines, e.g. {"Red oil","wontons"}
  art jsonb,                  -- illustration recipe used until image_url is set
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hero_title_two_lines check (hero_title is null or array_length(hero_title, 1) = 2)
);
create index menu_items_category_idx on public.menu_items (category_id, sort_order);
create index menu_items_hero_idx on public.menu_items (hero_order) where is_featured;

create table public.drinks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  number_label text not null,  -- "01" … "06" on the cocktail cards
  name text not null,
  description text not null default '',   -- ingredients line
  kind public.drink_kind not null default 'cocktail',
  price_paise integer not null check (price_paise >= 0),
  image_url text,
  dietary_tags text[] not null default '{}'
    check (dietary_tags <@ array['v', 'vg', 'spicy', 'nuts', 'gf']::text[]),
  is_available boolean not null default true,
  is_featured boolean not null default false,
  art jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.party_boxes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  serves smallint not null check (serves > 0),
  description text not null default '',
  price_paise integer not null check (price_paise >= 0),
  image_url text,
  art jsonb,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  caption text not null default '',
  group_label text not null check (group_label in ('Food & Drinks', 'Celebrations', 'Tea Pairings')),
  image_url text,
  art jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Events, promos
-- ---------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  weekday smallint check (weekday between 0 and 6),  -- 0 = Sunday; recurring weekly
  event_date date,                                   -- or a one-off date
  time_label text not null,
  blurb text not null default '',
  cta text not null default 'Book' check (cta in ('RSVP', 'Book')),
  image_url text,
  art jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_when check (weekday is not null or event_date is not null)
);

create table public.promos (
  id uuid primary key default gen_random_uuid(),
  kind public.promo_kind not null,
  text text not null,          -- ticker line, or the special's description
  eyebrow text,                -- special only
  title text,                  -- special only
  badge text,                  -- special only (sticker text)
  image_url text,
  art jsonb,
  item_slugs text[] not null default '{}',
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint promo_window check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index promos_kind_idx on public.promos (kind, sort_order) where is_active;

-- ---------------------------------------------------------------------------
-- Settings (single-row tables)
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  brand_name text not null,
  tagline text not null,
  eyebrow text not null,
  description text not null,
  address_lines text[] not null default '{}',
  phone text not null,
  email text not null,
  hours jsonb not null default '[]'::jsonb,      -- [{ "days": "Mon – Thu", "lunch": "12:00 – 15:30", "dinner": "18:30 – 23:00" }]
  social jsonb not null default '{}'::jsonb,     -- { "instagram": { "handle": "@thewok", "href": "…" } }
  footer_heading text not null,
  credit_label text,
  credit_href text,
  theme_colors jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.booking_settings (
  id smallint primary key default 1 check (id = 1),
  opening_hours jsonb not null,                  -- { "0": { "lunch": ["11:00","15:30"], "dinner": ["18:30","22:00"] }, "1": null, … }
  slot_minutes integer not null default 30 check (slot_minutes in (15, 30, 60)),
  max_covers_per_slot integer not null default 24 check (max_covers_per_slot > 0),
  max_party_size integer not null default 12 check (max_party_size > 0),
  large_party_from integer not null default 8,
  booking_window_days integer not null default 14 check (booking_window_days between 1 and 90),
  seating_options jsonb not null default '[]'::jsonb,   -- [{ "id": "indoor", "label": "Indoor", "enabled": true }]
  occasions text[] not null default '{}',
  closed_dates date[] not null default '{}',
  minimum_preorder_per_guest_paise integer not null default 0 check (minimum_preorder_per_guest_paise >= 0),
  gst_percent numeric(5, 2) not null default 5 check (gst_percent >= 0),
  service_charge_enabled boolean not null default false,
  service_charge_percent numeric(5, 2) not null default 10 check (service_charge_percent >= 0),
  takeaway_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Bookings and orders (written only by server routes; see RLS migration)
-- ---------------------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^WOK-[A-Z0-9]{5}$'),
  booking_date date not null,
  booking_time time not null,
  guests smallint not null check (guests between 1 and 60),
  name text not null check (length(name) between 1 and 120),
  phone text not null check (length(phone) between 6 and 24),
  email text,
  occasion text,
  seating text,
  notes text check (notes is null or length(notes) <= 1000),
  status public.booking_status not null default 'requested',
  preorder_total_paise integer not null default 0 check (preorder_total_paise >= 0),
  manage_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_slot_idx on public.bookings (booking_date, booking_time) where status in ('requested', 'confirmed', 'seated');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings (id) on delete set null,
  type public.order_type not null,
  status public.order_status not null default 'new',
  customer_name text,
  customer_phone text,
  notes text,
  subtotal_paise integer not null default 0 check (subtotal_paise >= 0),
  tax_paise integer not null default 0 check (tax_paise >= 0),
  service_charge_paise integer not null default 0 check (service_charge_paise >= 0),
  total_paise integer not null default 0 check (total_paise >= 0),
  payment_status public.payment_status not null default 'unpaid',
  payment_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint preorder_has_booking check (type <> 'preorder' or booking_id is not null),
  constraint totals_add_up check (total_paise = subtotal_paise + tax_paise + service_charge_paise)
);
create index orders_board_idx on public.orders (status, created_at);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  item_kind public.order_item_kind not null,
  item_slug text not null,               -- slug at time of order (menu_items / drinks / party_boxes)
  name_snapshot text not null,
  price_snapshot_paise integer not null check (price_snapshot_paise >= 0),
  quantity smallint not null check (quantity between 1 and 50)
);
create index order_items_order_idx on public.order_items (order_id);

-- ---------------------------------------------------------------------------
-- Audit log (who changed what in admin tables)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,                 -- auth.users id; null for service-role / migrations
  table_name text not null,
  row_id text,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);

create function public.write_audit_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (actor, table_name, row_id, action, old_data, new_data)
  values (
    auth.uid(),
    tg_table_name,
    coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'id', null),
    tg_op,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end;
$$;

-- updated_at + audit triggers
do $$
declare t text;
begin
  foreach t in array array['categories', 'menu_items', 'drinks', 'party_boxes', 'gallery_items', 'events', 'promos',
                           'site_settings', 'booking_settings', 'bookings', 'orders'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.touch_updated_at()', t || '_touch', t);
  end loop;
  foreach t in array array['categories', 'menu_items', 'drinks', 'party_boxes', 'gallery_items', 'events', 'promos',
                           'site_settings', 'booking_settings', 'bookings', 'orders', 'profiles'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.write_audit_log()', t || '_audit', t);
  end loop;
end;
$$;
