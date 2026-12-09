# Security

This document describes the controls in place and the ones that still need action. It is not a certification; run a third-party assessment before storing customer data at scale.

## Reporting a vulnerability

Do not open a public issue. Use GitHub's private vulnerability reporting (Security → Report a vulnerability) or email the repository owner. Expect a first response within 3 working days. Fix targets follow the engineering standard: critical within 24 hours, high within 3 working days, medium within 2 weeks.

## In place

### Transport and headers

- HTTPS everywhere; `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
- `Content-Security-Policy`: `default-src 'self'`, scripts limited to the site and the Meta/TikTok pixel hosts, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`. Inline scripts are allowed so public pages stay static (ADR 0007).
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy`, and no `X-Powered-By`.

### Authentication and sessions

- First-party sessions (ADR 0004): passwords hashed with argon2id, an opaque random token in an httpOnly, Secure, SameSite=Lax cookie, and only its SHA-256 hash stored.
- Logging out deletes the session; changing a password revokes every session of that user.
- Login is rate limited per IP and per account. Public sign-up does not exist; the owner creates users.

### Authorization

- Roles (`owner`, `admin`, `editor`, `agent`) map to granular `{resource}:{action}` permissions, checked on the server in every action and page.
- Input is parsed with zod whitelists on every server boundary (route handlers, server actions, environment).

### Payments and webhooks

- Midtrans notifications are verified with the SHA-512 signature (constant-time comparison), the amount is matched against the stored order, and the paid transition is idempotent.
- Shopee push and API calls are signed with HMAC-SHA256.
- Checkout accepts an idempotency key; `/api/cron/daily` requires `CRON_SECRET`.

### Data protection

- Customer phone numbers, addresses, and marketplace tokens are encrypted with AES-256-GCM (`src/lib/crypto.ts`).
- Identifiers shown in the admin go through one masking helper.
- User-written Markdown is sanitized on write; JSON-LD is escaped.
- Uploads are type-checked by magic bytes, size-limited, stored under random keys, and served through the app.
- Logs are structured JSON with request IDs; passwords, tokens, cookies, and `Authorization` headers are redacted in the logger configuration.

### Auditability

- `core.audit_logs` and `store.inventory_movements` are append-only (a trigger rejects UPDATE and DELETE).

### Supply chain

- CI runs gitleaks over the full history and `pnpm audit --audit-level high` on every push.

## Needs action

1. **Least-privilege database role.** The app still connects as the database owner. Create a role with per-schema grants and switch `DATABASE_URL` before launch (ADR 0001).
2. **Rotation.** Rotate `ENCRYPTION_KEY` yearly, `CRON_SECRET` every 6 months, and the database password every 3 months, and immediately after any exposure.
3. **Testing.** No vulnerability assessment or penetration test has run yet; the status is unknown, not secure.
4. **Admin 2FA.** Consider TOTP for owner and admin accounts.
