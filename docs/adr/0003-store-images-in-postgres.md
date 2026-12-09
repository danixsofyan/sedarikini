# ADR-0003: Store product images in Postgres

- **Status:** superseded by ADR-0009
- **Date:** 2026-12-09

## Context

The shop has a few dozen product photos. Development runs on Vercel and Supabase, and production will move to Sumopod. An object store would add a second provider, credentials, and a migration step when the host changes.

## Decision

Keep images in `core.media.data` (`bytea`, at most 5 MB, JPEG/PNG/WebP checked by magic bytes). Serve them from `GET /media/{key}` with an immutable one-year cache header; keys are random UUIDs, so a new upload always gets a new URL. `next/image` resizes them.

## Consequences

- One backup covers data and images, and moving hosts needs no file copy.
- Database size grows with uploads. Revisit when media passes about 500 MB or when video is needed; the `storage_key` column already allows moving to an object store without changing URLs.
