# Architecture

## Flow
Staff-only delivery manager; there is no public shop (`/` redirects to `/admin`).
1. **Orders in** → CSV import of the shop's export (`/admin/import`, format below) or staff entry for phone and walk-in orders (`/admin/orders` → New Order: `createOrder` validates postcode and slot with `domain/delivery/delivery-rules.ts` and prices lines from D1 via `domain/order/manual-order.ts`, source `manual`).
2. **Admin** → today's dashboard, moves orders `PAID → PREPARING → READY` (or bulk "mark day ready"), customers (one row per customer email, from orders), products, fleet, staff (Google emails with role `admin` or `driver`).
3. **Driver** → signs in with Google, picks the day's `READY` orders, "Load the van": addresses are geocoded (Google Geocoding, cached on the order), the stop order is planned on drive times from Google Routes `computeRouteMatrix` (≤ 25 points, one call per plan; straight-line fallback) with `planByCost` (nearest neighbour + 2-opt), orders become `OUT_FOR_DELIVERY` and customers are emailed. The route page lets the driver drag stops and section breaks, re-plan, open each section in Google Maps, and mark each stop delivered/failed with a note and optional photo (R2). Delivered/failed updates the order and emails the customer (photo link included).

## Fleet and route planner (demo build first)
Built on pure domain modules so the Worker can adopt them once vans and places have D1 tables:
- `domain/route/assign-vans.ts` — sweep by compass bearing from the office, respecting each van's capacity.
- `domain/route/day-plan.ts` — walks a van's day (drive → stop or break → … → drive home) into a timeline. Each lunch or rest break ends one **sub-route** and starts the next; a break can be at a saved place (detour) or on the road.
- `domain/route/driver-hours.ts` — UK guardrails, each citing GOV.UK or legislation.gov.uk. Vans ≤ 3.5 t (GB domestic rules): 10 h driving, 11 h duty, a 20-minute mid-day break when working over 6 h (Working Time Regulations 1998 reg 12), Highway Code advice of 15 minutes every 2 h, 11 h daily rest. Over 3.5 t (assimilated rules, tachograph): 45 minutes after 4 h 30 driving (or 15 then 30), 9 h daily driving (10 h twice a week), Road Transport WTR 2005 break totals. Errors block **Start Route**; warnings show. Not legal advice.
- `utilities/map-links.ts` — hand-off to Google Maps (≤ 9 waypoints), Apple Maps (multi-stop, iOS 18.4+), Waze (one stop) and `geo:` for any map app. Coordinates only.
- `features/route-planner/OsmMap` — dependency-free OpenStreetMap map with attribution; tile policy in `external-integrations.mdc`.
- Demo wiring: `src/demo/fleet.ts` (vans, places, main office, assignments, route plans in the browser store), `DayBoard` at `/driver`, `RoutePlanner` at `/driver/route/$id`, `FleetPage` at `/admin/fleet`. Start and end default to the main office and can be any saved place.
- `domain/route/vehicle-check.ts` — DVSA daily walkaround check (van list; HGV items added over 3.5 t). Each item OK or Defect ("Not fitted" only for optional kit). **Start Route** needs a finished check with no defects, as well as a driver and passing hours checks. Stored on the route; locked once the van sets off.
- **Driver route wizard** (`/driver/route/$id`, demo): the default view walks the driver through six steps: Review Stops → Breaks And Hours → Vehicle Check → Start → Deliver (one stop at a time, with a "break due" card) → Day Done (follow-ups for failed stops). The step is held in the URL (`?step=`), so the phone's back button works. Step rules live in `domain/route/route-wizard.ts` (pure and tested); each gate blocks Next with its reason. `?view=planner` shows everything on one page for planners at a desk; both views share the parts in `features/route-planner/` (PlanList, RouteMap, RouteSettings, RouteSummary, StartPanel, VehicleCheckPanel).
- Next: an experimental customer portal (delivery updates, live van location, doorstep photo).

## Records (CRUD)
| Record | Id in URL | Create | Edit | Delete |
|---|---|---|---|---|
| Order | `id` | New Order (priced from D1) or CSV | Until it leaves on a van; items re-priced only if replaced; address change clears the map position | Any status except out for delivery; removes items and route stops |
| Customer | `email` | Their first order | Change email = move or merge all their orders | Erase all their orders (kept if on the road) |
| Product | `slug` | New Product | Name, description, category, image, sizes, published | Deletes sizes; past orders keep their own name and price |
| Staff | `email` | New Staff Member | Role, active (not your own admin access) | Not yourself; taken off any van |
| Van / place | `id` | Fleet (demo) | Fleet detail (demo) | Van: not while on the road. Place: not the main office or one a route uses |

## Order status
`PAID → PREPARING → READY → OUT_FOR_DELIVERY → DELIVERED | FAILED`; `FAILED → READY` to retry; any pre-delivery state or `DELIVERED/FAILED → REFUNDED`. See `domain/order/order-transitions.ts`. Updates are optimistic (`WHERE status = from`).

## Security model
- Session: HS256 JWT cookie `booker_session` (8h, httpOnly, Lax). Role is re-read from D1 `staff` on every request, so deactivating staff locks them out immediately. `BOOTSTRAP_ADMIN_EMAIL` is always admin.
- Every staff server function calls `requireStaff(role...)`; drivers only see their own routes. Mutating API routes check same-origin `Origin`.
- Delivery photos are served from unguessable keys at `/photos/stops/<uuid>.<ext>` (linked from customer emails); keys are validated by regex before touching R2.

## CSV order import (test data)
Header row: `external_ref, customer_email, recipient_name, recipient_phone, address_line1, address_line2, city, postcode, delivery_date, slot, gift_message, items`. `items` = `Name:qty:price;Name:qty:price` (price in £). `slot` ∈ `standard|same_day|morning`. Re-importing an `external_ref` is a no-op. Sample: `docs/sample-orders.csv`.

## Deliberate simplifications (upgrade paths)
- Route order is a heuristic on the drive-time matrix. The matrix is billed per element (points²; 25 points = 625 elements, inside the 10,000 free monthly Essentials cap for a few plans a day). Upgrade: cache the matrix per day, or Google Route Optimization.
- Google Maps deep links carry ≤ 9 waypoints per section.
- No daily cron yet: add a Workers cron trigger that calls the same insert function as the CSV import.
- The live Worker still starts and ends at one depot (from `DEPOT_*`); saved places, vans and breaks are demo-only until their D1 tables exist.
- No Playwright e2e yet; D1 behaviour is covered by `tests/dal.test.ts`.

## Public demo (GitHub Pages)
A static build of the same app for the owner's portfolio, with made-up data only. `.github/workflows/pages.yml` builds it with `DEMO_BASE` (the Pages sub-path) and `VITE_DEMO=1`:
- `vite.config.ts` swaps each `~/data/*/*-actions` module (and `fetch-staff`) for the same-named file in `src/demo/`, with the same exports. They run the real domain rules (`canTransition`, `buildManualOrder`, `planByCost`, `buildTimeline`, `checkDriverHours`, CSV parser) against an in-browser store (`demo-store.ts`, `localStorage`, reseeded daily). No D1, R2, Google or Resend calls; server routes never run. Map tiles come from OpenStreetMap in the browser.
- Test data (`demo-seed.ts`) is Harry Potter themed: fictional names and addresses on fake `HP`/`WZ` postcodes, `.test` emails, Ofcom drama-range phone numbers, `TEST-` order refs.
- `IS_DEMO` (`features/demo-mode/is-demo.ts`) shows the hazard banner, corner badge and TEST DATA watermark, and switches the driver pages to the in-browser fleet planner (no photo upload). It is a build-time constant, so none of this ships in the production Worker.
- No sign-in: everyone is the demo admin, so `/admin` (dashboard) and `/driver` are open.

Demo data covers every feature (`FEATURE_EXAMPLES` in `demo-seed.ts`, checked by `tests/route-planning.test.ts`).
