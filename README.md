# sedarikini.my.id

The Sedarikini shop: a GEO blog, a storefront with Midtrans checkout, an admin inbox for stored conversations, and omnichannel stock sync with Shopee and TikTok Shop. Customers contact the shop through WhatsApp.

See [docs/PLAN.md](docs/PLAN.md) for the plan (in Indonesian) and [AGENTS.md](AGENTS.md) for the rules.

## Quick start

```bash
pnpm install
cp .env.example .env.local   # fill in DATABASE_URL
createdb sedarikini_dev       # or use a Supabase project
DATABASE_URL=postgresql://localhost:5432/sedarikini_dev pnpm db:migrate
DATABASE_URL=postgresql://localhost:5432/sedarikini_dev node scripts/bootstrap.mjs you@example.com "Your Name" ./owner.txt
pnpm dev
```

`scripts/bootstrap.mjs` creates the first owner (the generated password is written to the file you name, mode 600) Sign in at `/admin/login`.

To bring over Shopee orders already synced in Pebisnice (orders, items with cost of goods, and marketplace fees), put the Pebisnice database URL in a file (mode 600) and run:

```bash
DATABASE_URL=... node scripts/import-pebisnice-orders.mjs ./pebisnice-url.txt <project-id> --dry-run
```

Import the catalog first, with the cleaned SKU map, so order items link to variants:

```bash
DATABASE_URL=... node scripts/import-pebisnice-catalog.mjs ./pebisnice-url.txt <project-id> scripts/data/pebisnice-sku-map.csv
```

Drop `--dry-run` to commit. The import is idempotent: re-running updates statuses and replaces items and fees instead of duplicating orders (ADR 0008). The `Pebisnice order sync` workflow repeats it every two hours using the `DATABASE_URL` and `PEBISNICE_DATABASE_URL` repository secrets.

After the catalog, bring over the product photos with `DATABASE_URL=... STORAGE_...=... node scripts/import-pebisnice-images.mjs ./pebisnice-url.txt <project-id> [--dry-run]`. It maps each Pebisnice product to its Sedarikini product through the SKU map, downloads up to six full-size Shopee images per product (sequentially, with a timeout and three retries), checks them like an admin upload (JPEG, PNG, or WebP by magic bytes, at most 5 MB), uploads them to object storage, and records them in `core.media` and `store.product_images`. Products that already have images are skipped, so re-running is safe. Draft products that end up with an image and an active variant become `active`, and an empty `summary` is filled from the first sentence of the description.

### Images and homepage assets

Image bytes live in S3-compatible object storage (Supabase Storage S3 API) under `STORAGE_PREFIX` + `media/{key}`; `core.media` keeps only metadata, and `/media/{key}` streams the object ([ADR 0009](docs/adr/0009-images-in-object-storage.md)). With `.env.local` loaded:

```bash
node scripts/migrate-media-to-storage.mjs             # move legacy core.media.data bytes to storage, then null them
node scripts/upload-site-assets.mjs <assets-dir>      # hero.png + partners/*.png -> media rows and the 'home' setting
```

Both are sequential and idempotent. The homepage hero image and partner logos come from the `home` setting; when it is empty the hero renders without its image and the partner section is hidden. The settings cache lasts hours, so a run against production shows after the cache expires or the next settings save.

`GET /api/health` returns `{ status, commit }`.

## Scripts

| Command                                | What it does                                                          |
| -------------------------------------- | --------------------------------------------------------------------- |
| `pnpm dev`                             | Development server                                                    |
| `pnpm lint`                            | ESLint, zero warnings                                                 |
| `pnpm format` / `pnpm format:check`    | Prettier                                                              |
| `pnpm typecheck`                       | `tsc --noEmit`                                                        |
| `pnpm test`                            | Vitest; set `TEST_DATABASE_URL` to run the database integration tests |
| `pnpm db:generate` / `pnpm db:migrate` | Create / apply migrations                                             |

## Architecture

One Next.js app on Vercel and one Postgres database on Supabase with three schemas: `core`, `blog`, `store` ([ADR 0001](docs/adr/0001-one-database-three-schemas.md)). Code follows route, service, repository layers: `src/app` (pages, route handlers, server actions), `src/server/services`, `src/server/repositories`, `src/server/integrations` (Midtrans, Shopee, Meta, TikTok).

| Path                                                          | Purpose                                                                                                         |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `/`, `/products`, `/blog`                                     | Storefront and GEO blog                                                                                         |
| `/cart`, `/checkout`, `/orders/{code}`                        | Cart, Midtrans checkout, order status                                                                           |
| `/llms.txt`, `/llms-full.txt`, `/blog/{slug}.md`              | Content for AI search engines                                                                                   |
| `/admin`                                                      | Admin panel                                                                                                     |
| `POST /api/v1/orders`, `GET /api/health`                      | Checkout (Midtrans Snap) and the running commit                                                                 |
| `POST /api/v1/webhooks/midtrans`, `POST /api/webhooks/shopee` | Payment and marketplace notifications                                                                           |
| `GET /api/cron/daily`                                         | Shopee reconciliation and event retries (Bearer `CRON_SECRET`)                                                  |
| `POST /api/v1/posts/import`                                   | Import `content/posts` into the database without GitHub Actions (Bearer `CRON_SECRET`, `?dry_run=1` rolls back) |

The API contract (bodies, status codes, error codes) is in [docs/openapi.yaml](docs/openapi.yaml).

### Integrations to configure

| Variable                                                                                                     | Where it comes from                                                                                           |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `MIDTRANS_SERVER_KEY`                                                                                        | Midtrans dashboard; set notification URL to `https://sedarikini.my.id/api/v1/webhooks/midtrans`               |
| `META_CAPI_ACCESS_TOKEN`, `TIKTOK_EVENTS_ACCESS_TOKEN`                                                       | Meta Events Manager, TikTok Events Manager (pixel IDs go in Admin > Pengaturan)                               |
| `SHOPEE_PARTNER_ID`, `SHOPEE_PARTNER_KEY`                                                                    | Shopee Open Platform app; push URL `https://sedarikini.my.id/api/webhooks/shopee`                             |
| `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY` | Supabase > Storage > S3 connection (endpoint includes `/storage/v1/s3`); required in production               |
| `STORAGE_PREFIX`                                                                                             | Object key prefix: `sedarikini-dev/` locally, `sedarikini/` in production                                     |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`                                          | SMTP relay for password reset emails; all five or none ([ADR 0013](docs/adr/0013-password-reset-by-email.md)) |

Shopee chat and TikTok Shop are not connected yet ([ADR 0005](docs/adr/0005-marketplace-sync-scope.md)).
