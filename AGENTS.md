# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, Copilot, and others) working in this repository. Humans should read it too.

## Before you write any code

Do these at the start of **every** session, including after context compaction:

1. Read this file completely.
2. Read [docs/engineering-standard.md](docs/engineering-standard.md). It is the binding standard for this repository.
3. Read [docs/quality.md](docs/quality.md) to see what is measured and what is still open.
4. Skim the ADRs in [docs/adr/](docs/adr/) that touch the area you are changing.
5. Read `.agents/HANDOFF.md` (gitignored), and your persistent memory for this project. Continue from "Next steps".
6. Run `git status` and `git log --oneline -10` so you know the current state.

If a request conflicts with the standard, stop and ask. Do not silently deviate, and do not silently comply.

## Session continuity

Compaction, resume, clear, and switching agents all lose context. Keep `.agents/HANDOFF.md` current, with these sections:

- Current goal (quote the user's latest instruction)
- Done (verified), each item with its proof
- In progress
- Next steps
- Decisions and constraints
- Gotchas
- How to verify

Update it after each milestone, before long-running commands, and before you stop. Move lasting knowledge into memory, this file, an ADR, or the docs. Claude Code injects the handoff automatically through `.claude/hooks/session-context.sh` on every session start, including after compaction.

## Project

- **What it is:** sedarikini.my.id, the Sedarikini shop: a GEO blog, a storefront with Midtrans checkout, an admin inbox for stored conversations, and omnichannel stock sync with Shopee and TikTok Shop (Tokopedia). Customers contact the shop through WhatsApp; the public chat widget and the chatbot were removed ([ADR 0006](docs/adr/0006-catalog-grounded-chatbot.md)).
- **Stack:** Next.js 16 (App Router), TypeScript strict, Tailwind v4, Drizzle ORM on PostgreSQL (Supabase), zod 4, Vitest.
- **Owner:** Personal project.
- **Production:** https://sedarikini.my.id (not live yet)
- **Deploys from:** `main` via Vercel (Git integration)

## Commands

| Purpose           | Command                                                                         |
| ----------------- | ------------------------------------------------------------------------------- |
| Install           | `pnpm install`                                                                  |
| Dev server        | `pnpm dev`                                                                      |
| Lint (0 warnings) | `pnpm lint`                                                                     |
| Format check      | `pnpm format:check`                                                             |
| Typecheck         | `pnpm typecheck`                                                                |
| Tests             | `pnpm test` (set `TEST_DATABASE_URL` to include the database integration tests) |
| Migrations        | `pnpm db:generate` (create), `pnpm db:migrate` (apply)                          |

Definition of done for every change: all of the checks above pass on the **whole** repository, the behavior was observed in the running app, and the docs, `.env.example`, and `CHANGELOG.md` are updated. Do not run production builds locally; CI builds.

## Non-negotiable rules

- No secrets in code, commits, logs, or URLs. `.env*` files are never committed; `.env.example` lists exactly what the code reads.
- Validate every input on the server with a schema. Check authorization and ownership from the session on every endpoint.
- Required configuration fails hard. Never write `process.env.X || 'default'` outside the env module.
- No debug logging (`console.log`). No swallowed errors. No stack traces in responses.
- Use parameterized queries only. Sanitize user HTML on write. Detect upload types from magic bytes.
- Migrations are generated from the schema, make one change each, and are never edited after being applied.
- Table names: personal project, no prefix (PT APi project: `tr_` reference, `tt_` transactional, `tj_` junction, `th_` immutable history, then plural snake_case; personal project: no prefix). If this line is still a placeholder, ask "Is this a PT APi project?" before designing tables. Details in the PostgreSQL part of docs/engineering-standard.md.
- Commits follow Conventional Commits in English, imperative, with a subject of at most 72 characters, one feature per commit. No `Co-Authored-By` trailers and no AI attribution.
- Never force-push or push directly to protected branches. Destructive or outward-facing actions need explicit approval in the conversation.
- No code comments, except a non-obvious external constraint, a `WORKAROUND:`, or a tool directive.

## Project-specific rules

- **One database, three Postgres schemas** ([ADR 0001](docs/adr/0001-one-database-three-schemas.md)): `core` (auth, settings, media, audit), `blog`, and `store`. Nothing lives in `public`, which Supabase exposes through its REST API.
- **Money is whole rupiah in `bigint`** ([ADR 0002](docs/adr/0002-money-as-whole-rupiah.md)). Never floats, never decimal strings.
- **Stock has one source of truth:** `store.product_variants.stock_qty`, changed only together with an append-only row in `store.inventory_movements`, in one transaction. Marketplaces receive the pushed value; they never own it.
- **Marketplace events are idempotent:** every webhook or polled event is stored in `store.channel_events` under a unique `(channel, event_key)` before it is processed.
- **Personal data is encrypted in the app:** customer phone numbers and addresses are stored only in `*_enc` columns.
- Read configuration only through `env` from `src/lib/env.ts`.
- Public pages (blog, products) are static with ISR and never read cookies, headers, or the session.
- User-facing text is Indonesian (EYD V); identifiers, logs, and comments are English.

## Where things live

| Path               | Contents                                                                      |
| ------------------ | ----------------------------------------------------------------------------- |
| `src/app/`         | Routes, pages, route handlers (`api/`)                                        |
| `src/core/schema/` | Drizzle schema: `core.ts`, `blog.ts`, `store.ts`                              |
| `src/lib/`         | `env.ts`, `db.ts`, shared server utilities                                    |
| `src/server/`      | Services, repositories, integrations (Midtrans, Shopee, TikTok Shop, storage) |
| `drizzle/`         | SQL migrations                                                                |
| `tests/`           | Integration tests                                                             |
| `docs/`            | Plan, ADRs, engineering standard, quality bar                                 |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
