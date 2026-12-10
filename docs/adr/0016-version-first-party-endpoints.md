# ADR-0016: Serve first-party endpoints under /api/v1

- **Status:** accepted
- **Date:** 2026-12-10

## Context

New endpoints (shipping, auth, `me`, cache) live under `/api/v1`, but checkout (`POST /api/checkout`) and the Midtrans notification (`POST /api/webhooks/midtrans`) predate that convention. The engineering standard asks for versioned APIs, plural-noun URLs, and at least six months of overlap with `Deprecation` and `Sunset` headers when a path changes. Some URLs are also registered outside the code: the Midtrans dashboard holds a notification URL, and pending Snap transactions carry the URL they were created with. The Shopee push URL and OAuth callback are registered in the Shopee partner console.

## Decision

- Checkout becomes `POST /api/v1/orders` and the Midtrans notification becomes `POST /api/v1/webhooks/midtrans`. New Snap transactions send the new notification URL.
- The old paths stay as thin aliases wrapped in `deprecated()` (`src/server/http/respond.ts`), which adds `Deprecation: true`, `Sunset: Thu, 10 Jun 2027 00:00:00 GMT` and a `Link` to the successor.
- Shopee paths (`/api/webhooks/shopee`, `/api/channels/shopee/*`) and the Vercel cron (`/api/cron/daily`) stay where they are: they are addresses registered with outside systems, not part of our public API, and moving them needs a console change first.

## Consequences

- Clients and docs use one versioned prefix; `docs/openapi.yaml` marks the old paths as deprecated.
- After 10 June 2027, change the notification URL in the Midtrans dashboard to the new path (if it still points at the old one) and delete both aliases.
