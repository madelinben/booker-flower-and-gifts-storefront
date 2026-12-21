# Structure

## Scripts
`dev`, `build`, `preview`, `test` (vitest), `lint`, `lint:fix`, `typecheck`, `check` (entry files + lint:fix + lint + typecheck), `pipeline` / `predeploy` (typecheck, lint, test, build), `db:migrate:local`, `db:migrate`.

## Routes
`/` redirects to `/admin`. No public pages.
Auth: `/auth/login`, `/auth/callback`, `/auth/logout` (POST).
Admin (role admin): `/admin`, `/admin/orders` + `/admin/orders/$id`, `/admin/customers` + `/admin/customers/$email`, `/admin/products` + `/admin/products/$slug`, `/admin/import`, `/admin/fleet` + `/admin/fleet/vans/$id` + `/admin/fleet/places/$id` (fleet is demo build only for now), `/admin/staff` + `/admin/staff/$email`.
Every record: list page (with an inline New form) → detail page by id (view, edit, delete). Ids render through `components/RecordLink`; lists through `components/DataTable`; admin and driver share `features/staff-nav/StaffBar`.
Driver (role driver|admin): `/driver` (demo: day board), `/driver/route/$id` (demo: route planner).
API: `/api/stop-photo`, `/api/route-map`, `/photos/*`.

## Docs
`docs/ARCHITECTURE.md`, `docs/PREDEPLOY_CHECKLIST.md`, `docs/sample-orders.csv`.
