# ADR-0009: Store images in object storage

- **Status:** accepted
- **Date:** 2026-12-09
- **Supersedes:** [ADR-0003](0003-store-images-in-postgres.md)

## Context

ADR-0003 kept image bytes in `core.media.data`. The app should be stateless, and neither the source code nor the database should hold content images: the import brought over 216 product photos (about 63 MB) in the first day, homepage assets lived in `public/`, and every backup and connection carried the blobs.

## Decision

- Image bytes live in S3-compatible object storage (Supabase Storage S3 API, path-style addressing) through `src/server/integrations/storage.ts`, using `@aws-sdk/client-s3`.
- Object key is `STORAGE_PREFIX` + `media/` + `core.media.storage_key`. Every key starts with the prefix (`sedarikini-dev/` locally, `sedarikini/` in production, as in `.env.example`), so environments never collide.
- `core.media` keeps metadata only (key, MIME type, size, width, height, alt). The bucket stays private; `GET /media/{key}` streams the object with the same immutable cache, `nosniff` and content-type headers, so URLs do not change.
- Uploads keep the ADR-0003 checks (magic bytes, 5 MB, random UUID key). The object is written first; if the row insert fails, the object is deleted. Deleting media deletes the object.
- Homepage hero and partner logos are media rows referenced by the typed `home` setting (`core.settings`), not files in `public/`.

## Consequences

- Backups of Postgres no longer cover images; the bucket needs its own retention. Moving hosts means pointing the `STORAGE_*` variables at the same bucket, not copying files.
- Each image request costs one database lookup plus one storage read; `next/image` and the immutable cache header keep that rare.
- Migration follows expand, backfill, contract: `0007_make_media_data_nullable` (expand), `scripts/migrate-media-to-storage.mjs` (backfill, verified by `HeadObject` size before nulling `data`). During the transition `/media/{key}` falls back to `data` when the object is missing.
- **Contract (follow-up):** once production has run the backfill and `select count(*) from core.media where data is not null` is 0, remove the fallback and drop `core.media.data` in its own migration.
