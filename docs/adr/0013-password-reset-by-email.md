# ADR-0013: Reset admin passwords by email through optional SMTP

- **Status:** accepted
- **Date:** 2026-12-10

## Context

ADR 0004 left password reset manual: the owner sets a new password. The owner asked for the login, forgot password, and reset password pages to work like Pebisnice, which mails a reset link through SMTP with nodemailer. Sedarikini had no mailer, and SMTP credentials may not exist when the site launches.

## Decision

- Send mail with `nodemailer` over SMTP (`src/server/integrations/mailer.ts`), like Pebisnice. `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `MAIL_FROM` are optional as a group: all five or none. A partial set fails at startup.
- Without SMTP, `/admin/forgot-password` shows no form and tells the admin to contact the owner on WhatsApp (the number from Admin > Pengaturan). No email is attempted.
- A reset token is 32 random bytes. `core.password_reset_tokens` stores only its SHA-256 hash, the user, `expires_at` (30 minutes), and `used_at`. A new request replaces the user's earlier tokens.
- The reset is single use: the token is marked used with a conditional update (`used_at is null`) before the password changes. A successful reset sets a new argon2id hash, deletes all of the user's sessions and reset tokens, and writes `user.password_reset` to the audit log. Changing the password or the email also deletes outstanding reset tokens.
- The request form always answers with the same neutral message. The lookup and the email run in `after()`, so the response time does not reveal whether the account exists. Mail failures are logged, not shown.
- Both forms are rate limited per IP (10 per minute); the request form is also limited per email address (5 per 15 minutes).
- The token travels in the link's query string (`/admin/reset-password?token=…`), as reset links require. The reset page sets `referrer: no-referrer` and loads nothing from other origins.

## Consequences

- Admins can reset their own password once SMTP is configured; until then the manual path of ADR 0004 stays.
- `after()` is best effort: if the process stops before the email is sent, the admin requests a new link.
- `nodemailer` is a new runtime dependency.
