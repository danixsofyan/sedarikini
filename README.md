# sedarikini.id

The Sedarikini shop: a GEO blog, a storefront with Midtrans checkout, a product chatbot with a chat inbox, and omnichannel stock and chat sync with Shopee and TikTok Shop.

See [docs/PLAN.md](docs/PLAN.md) for the plan (in Indonesian) and [AGENTS.md](AGENTS.md) for the rules.

## Quick start

```bash
pnpm install
cp .env.example .env.local   # fill in DATABASE_URL
createdb sedarikini_dev       # or use a Supabase project
DATABASE_URL=postgresql://localhost:5432/sedarikini_dev pnpm db:migrate
pnpm dev
```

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

One Next.js app on Vercel and one Postgres database on Supabase with three schemas: `core`, `blog`, `store` ([ADR 0001](docs/adr/0001-one-database-three-schemas.md)).
