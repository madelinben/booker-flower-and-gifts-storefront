# Predeploy checklist

- [ ] `pnpm predeploy` green
- [ ] Real D1 `database_id` and R2 bucket in `wrangler.jsonc`; remote migrations applied
- [ ] Worker secrets set (see `.cursor/rules/project-environment.mdc`)
- [ ] Google OAuth redirect URI and Resend sender domain verified; Routes API enabled on the Maps key with a budget alert
- [ ] Maps API key restricted (Geocoding + Static Maps, server only) with billing alert
- [ ] Real logo, photography and prices replace placeholders; palette re-checked against brand
- [ ] First admin signs in via `BOOTSTRAP_ADMIN_EMAIL`, adds drivers on `/admin/staff`
- [ ] Test order end to end: CSV import or New Order → admin ready → driver route → delivered with photo → customer emails received
- [ ] Lighthouse mobile pass on `/admin`, `/driver`, `/driver/route/*`; axe pass; tap targets ≥ 40px
- [ ] `robots`/sitemap/JSON-LD added (see `seo.mdc` TODO)
