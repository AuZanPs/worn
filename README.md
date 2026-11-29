# Worn

A private wardrobe ledger for iPhone and Android. Catalog the pieces you own,
log what you wear, and see what each one really costs per wear, which pieces
never leave the closet, and how much of your wardrobe is actually in rotation.

A ledger, not a stylist: no feed, no AI stylist, no ads. Everything lives on
the phone first and works offline. Pro adds sync and backup, unlimited pieces,
full insights and CSV export.

## Stack

| Part | Path | Tech |
| --- | --- | --- |
| Mobile app | `apps/mobile` | Expo SDK 58, React Native 0.88, expo-router, expo-sqlite, RevenueCat, expo-notifications |
| API | `apps/api` | Hono on Cloudflare Workers, D1 with Drizzle, R2 for photos, KV rate limits, Email Service, cron |
| Site | `apps/site` | Static HTML and CSS on Workers static assets |
| Shared | `packages/shared` | Zod schemas, cost-per-wear analytics, money parsing, sync merge rule |

Design follows the Bukulist system: monochrome surfaces, ink for actions,
Inter for the interface, Libre Caslon Text for display lines, IBM Plex Mono for
hang tags and figures, hairlines instead of boxes. Worn's one colour is
oxblood, used only to mark wear.

## Pricing

Free keeps up to 60 pieces with the wear log, cost per wear and reminders.
Pro is $3.99 a month, $24.99 a year or $49.99 once. See `docs/research.md`.

## Getting started

```sh
pnpm install
pnpm --filter @worn/shared test
pnpm dev:api      # wrangler dev, copy apps/api/.dev.vars.example to .dev.vars first
pnpm dev:mobile   # expo start
```

## Status

Work in progress.

Done:

- `packages/shared`: schemas, analytics (cost per wear, dormant pieces,
  rotation, streaks, activity calendar, resale net), money parsing and
  formatting, last-write-wins merge. 13 tests pass.
- `apps/api`: wrangler config, D1 migration, Drizzle schema, middleware, and
  routes for auth codes and sessions, me and account deletion, sync, photos,
  devices and health, plus RevenueCat webhook handling, mail and push helpers.
  Typechecks.
- `apps/mobile`: design tokens, theme provider, font loading, base components
  (Button, Field, Chip, Segmented, Sheet, Icon set, Text), app config, EAS
  profiles, app icons and the icon script. Data layer: SQLite migrations,
  store, queries, derived stats, settings, CSV builder, sample closet, sync
  logic, API client, purchases in test mode, notifications.
- `apps/site`: landing page, stylesheet and fonts.

Next:

- API: `src/index.ts` entry (mount routes, scheduled handler for the Sunday
  digest and hourly cleanup), the RevenueCat webhook route, and tests in
  `apps/api/test`.
- Mobile: `src/data/index.ts` exporting the contract in
  `src/data/contract.ts`, and every screen under `app/` (onboarding, closet,
  piece detail and editor, today and log, insights, outfits, paywall,
  settings, sign in). Fix the type errors in `Field.tsx` and
  `PressableScale.tsx`. Component tests.
- Site: privacy, terms and support pages, `wrangler.jsonc`, `_headers`.
- Fill in real keys: D1 and KV ids, RevenueCat keys, EAS project id.

## Licence

MIT
