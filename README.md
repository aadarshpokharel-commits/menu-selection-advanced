# The Wok

Restaurant and cocktail-bar website: Next.js (App Router) + TypeScript + Tailwind CSS v4, Framer Motion, GSAP. Supabase, Resend and Razorpay arrive in later phases.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run typecheck
```

Without any env vars the site runs on the seed data in `src/data` (the server logs a one-line notice). Copy `.env.example` to `.env.local` and fill in the Supabase values to use the live database.

## Database (Supabase)

1. Create a project at supabase.com. From **Project Settings → API**, copy the Project URL, the `anon` key and the `service_role` key into `.env.local`.
2. Apply the schema. Either:
   - **Supabase CLI:** `npx supabase link --project-ref <ref>`, then `npx supabase db push`, then load the seed with `psql "<connection string>" -f supabase/seed.sql`; or
   - **SQL editor:** paste and run each file in `supabase/migrations/` in name order, then `supabase/seed.sql`.
3. Make yourself an admin: sign up once under **Authentication → Users → Add user**, then in the SQL editor run
   `insert into public.profiles (id, role) select id, 'admin' from auth.users where email = 'you@example.com';`
4. Restart `npm run dev`. The site now reads from Supabase.

| Command | What it does |
|---|---|
| `npm run db:seed:generate` | Rebuilds `supabase/seed.sql` from `src/data/*.ts` and `src/config/*.ts` |
| `npm test` | Unit tests: availability rules, restaurant timezone maths, calendar file, form validation, overbooking race |
| `npm run db:verify` | Runs every migration and the seed on an in-memory Postgres (no Docker needed) and checks the row-level security rules |

How data flows: pages call the cached functions in `src/lib/data/queries.ts` (`"use cache"`, tagged `menu`, `drinks`, `events`, `promos`, `site-settings` and so on). Content refreshes at least hourly; the admin panel (Phase 6) will refresh a tag the moment something is saved. Bookings and orders are never writable by the public. Phases 4 and 5 insert them from server routes using the service-role key.

## Where things live

| What | File |
| --- | --- |
| Brand name, tagline, nav, ticker items, address, phone, hours, footer | `src/config/site.ts` |
| Colour tokens (written to `:root` as CSS vars) | `src/config/theme.ts` |
| Fonts, global CSS, utilities (`.display`, `.eyebrow`, `.marquee`, `.text-outline`) | `src/app/layout.tsx`, `src/app/globals.css` |
| Logo (original flaming-wok SVG) | `src/components/brand/Logo.tsx` |
| Nav + mobile overlay, promo ticker, hero frame, footer | `src/components/layout/*` |
| Splash screen + ember particles | `src/components/splash/*` |
| Buttons, chips, reveal animations, outline marquee | `src/components/ui/*` |
| Design tokens preview | `/styleguide` |
| Seed data: menu, drinks, events, gallery, promos, booking settings | `src/data/*.ts` (generates `supabase/seed.sql`) |
| Database schema, security rules, storage bucket | `supabase/migrations/*.sql` |
| Data access (cached reads, seed fallback) | `src/lib/data/queries.ts` |
| Cart store (localStorage) and price helpers | `src/lib/cart.ts`, `src/lib/money.ts` |
| Server pricing, order store, order service | `src/lib/orders/*` |
| Checkout (cart drawer), order status page, staff board | `src/components/cart/CheckoutForm.tsx`, `src/app/(site)/order/[token]`, `src/app/admin/orders` |
| Page sections | `src/components/sections/*` |
| Dish and photo illustrations (stand-ins until real photos) | `src/components/art/*` |

Rename the restaurant by editing `brand.name` in `src/config/site.ts`.

## Bookings

- Guests pick a date (next 14 days, restaurant timezone), a time with live availability, and party size. `POST /api/bookings` validates everything again on the server and creates the booking inside a database transaction that locks the slot, so two people can never take the same last tables.
- Each booking gets a reference (`WOK-XXXXX`) and a private manage link (`/booking/<token>`) where the guest can add it to their calendar, change the date, time or party size, or cancel.
- Emails go out through Resend when `RESEND_API_KEY` and `EMAIL_FROM` are set: a confirmation with the calendar file for the guest, and a heads-up to `BOOKINGS_NOTIFY_EMAIL`. Without them the server logs what it would have sent.
- Protection: same-origin check on every change, honeypot field, rate limits (5 well-formed bookings per 10 minutes per IP; fixing typos doesn't count), and Zod validation.
- Status flow (enforced in the database): requested → confirmed / declined / cancelled; confirmed → seated / no-show / cancelled. A guest's edit puts the booking back to "requested" for staff to re-confirm.
- Without Supabase, `npm run dev` keeps bookings in memory (lost on restart) so the whole flow can be tried locally. Production refuses to take bookings without Supabase.

## Orders and pre-orders

- **Prices are always worked out on the server.** The browser sends only dish ids and quantities. The server prices them from the database (`price_cart` in SQL, `priceCart` in TypeScript for local dev), adds the service charge if it's switched on, then GST, and refuses anything sold out or unknown.
- **Pre-order with a booking:** if the guest's table has dishes, the booking form attaches them (they can untick it). The booking and the pre-order are saved together in one transaction, so neither exists without the other. Parties of `largePartyFrom` or more must pre-order at least `minimumPreorderPerGuest × guests` before tax. Cancelling or declining the booking cancels its pre-order.
- **Takeaway or at-your-table orders** (when `takeaway_enabled` is on in booking settings; it is on in the seed): "Order without a booking" in the cart opens a checkout. The guest pays at the restaurant. Razorpay is not wired in.
- **Guest order page:** `/order/<token>` shows the items, totals and progress, and refreshes itself every 15 seconds.
- **Staff order board:** `/admin/orders` has New → Preparing → Ready → Completed columns, refreshes every 5 seconds, and can chime on new orders (press "Turn sound on" once; browsers need a click before playing sound). Today's pre-orders appear at their booking time, and later ones under "Upcoming".
- **Board access until Phase 6:** it is open only in local development without Supabase. With Supabase configured, or in a production build, it shows "Staff only" until staff sign-in lands with the admin panel.

## Photos

Every dish, drink and card shows an original drawing until it has a photo. To add bundled photos, put a file named after the item's id in `public/images/<section>/`, then run `npm run photos:sync`.

| Section | File name | Used for |
| --- | --- | --- |
| `menu` | `<dish-id>.webp`, e.g. `red-oil-wontons.webp` | Hero bowl, table plates, craving chips, dessert strip. Square, shot from straight above, **transparent background** |
| `drinks` | `<drink-id>.webp` (portrait card) and `<drink-id>-top.webp` (top-down glass for the table) | Cocktail cards, table |
| `boxes` | `<box-id>.webp`, optional `<box-id>-top.webp` | Party box cards, table |
| `gallery`, `events` | `<id>.webp` (`g1`…`g8`, `e1`…`e6`) | Gallery strips and cards, event cards. Portrait |
| `special` | `weekend-special.webp` | Today's special card. Transparent background |
| `scenes` | `kitchen`, `bar`, `fire`, `steam`, `book-welcome`, `book-<category-id>` | Banners, booking background, split screen, menu book pages |

A photo uploaded to Supabase (`image_url`, and soon the admin panel) wins over the bundled file. AI-generated stand-ins should be replaced with real photos of your own dishes before launch.

## Phase status

- [x] Phase 1: foundation and design system
- [x] Phase 2: public front end with seed data
- [x] Phase 3: Supabase, migrations, seed
- [x] Phase 4: bookings
- [x] Phase 5: orders and cart (pay at the restaurant; Razorpay not added)
- [ ] Phase 6: admin panel
- [ ] Phase 7: polish and launch

## Placeholders to replace

- Logo: `WokMark` in `src/components/brand/Logo.tsx` is an original placeholder mark
- Address, phone, email, Instagram, hours: `src/config/site.ts`
- Footer "Built by" credit: `src/config/site.ts`
- Privacy and Terms pages (`/privacy`, `/terms`) do not exist yet
- All photos: every dish, drink, gallery, event and party box has `imageUrl: null` and shows an original illustration instead. The booking background (spec: woman in sunglasses at a bar) is an abstract bar illustration
- "Today's special" copy (`special` in `src/data/content.ts`)
