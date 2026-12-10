# ADR-0004: Use first-party session auth for the admin

- **Status:** accepted
- **Date:** 2026-12-09

## Context

Only a handful of staff sign in. Customers do not have accounts. An auth library would add OAuth tables and configuration that nothing uses.

## Decision

Email and password with argon2id hashes in `core.users`. A login creates a random 32-byte token; the cookie `sdk_session` (httpOnly, Secure in production, SameSite=Lax, 7 days) holds the token and `core.sessions` holds only its SHA-256 hash. Logins are rate limited per IP in the database. Roles (`owner`, `admin`, `editor`, `agent`) map to `{resource}:{action}` permissions checked in every page and server action. `proxy.ts` only does an optimistic cookie check; the real check runs on the server.

## Consequences

- No third-party auth dependency and nothing to migrate when the host changes.
- Password reset is manual (an owner sets a new password) until email sending exists. Superseded by [ADR 0013](0013-password-reset-by-email.md) once SMTP is configured.
