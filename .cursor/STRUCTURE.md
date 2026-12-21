# Structure

## Scripts
`dev`, `build`, `preview`, `test` (vitest), `lint`, `lint:fix`, `typecheck`, `check` (entry files + lint:fix + lint + typecheck), `pipeline` / `predeploy` (typecheck, lint, test, build), `db:migrate:local`, `db:migrate`.

## Routes
`/` redirects to `/admin`. No public pages.
Auth: `/auth/login`, `/auth/callback`, `/auth/logout` (POST).
Admin (role admin): `/admin`, `/admin/orders`, `/admin/customers`, `/admin/products`, `/admin/import`, `/admin/fleet` (demo build only for now), `/admin/staff`.
Driver (role driver|admin): `/driver` (demo: day board), `/driver/route/$id` (demo: route planner).
API: `/api/stop-photo`, `/api/route-map`, `/photos/*`.

## Docs
`docs/ARCHITECTURE.md`, `docs/PREDEPLOY_CHECKLIST.md`, `docs/sample-orders.csv`.
