# ADR-0015: Let buyers sign in with Google at checkout

- **Status:** accepted; optional sign-in superseded by ADR-0017
- **Date:** 2026-12-10

## Context

The owner wants buyers to sign in with Google before checkout, so their name and email are filled in and a later order history can find their orders. Checkout must still work without an account. The public pages are static and never read cookies, and the admin already has its own password sessions in `core.users` and `core.sessions`.

## Decision

- Buyers are a separate table, `store.customers`, keyed by Google's stable `sub` and holding the name and the email Google returns. The email is encrypted (`email_enc`) with a keyed hash (`email_hash`, `blindIndex`) for lookups, like other personal data. Their sessions live in `store.customer_sessions` (token hash only, 30 days) under the `sdk_customer` cookie. Admin users and sessions stay untouched, so a buyer session can never reach the admin.
- The flow is the OAuth 2.0 authorization code flow with PKCE under `/api/v1/auth/google/*`. `start` stores the state, the PKCE verifier and the return path in a 10-minute `sdk_oauth` cookie; `callback` checks the state, exchanges the code with the client secret and verifier, and reads the ID token. The token comes straight from Google's token endpoint over TLS, so the claims are checked (issuer, audience, expiry, verified email) without fetching Google's signing keys, as OpenID Connect Core 3.1.3.7 allows.
- The return path must be a same-site path; anything else falls back to `/checkout`, so the endpoint is not an open redirect.
- The checkout page stays static. The client calls `GET /api/v1/me` (never cached) to learn whether Google sign-in is configured and who is signed in, then fills empty name and email fields.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are optional. Without both, `/api/v1/me` reports `googleEnabled: false` and the button is hidden. The Google client's redirect URI is `{APP_URL}/api/v1/auth/google/callback`.

## Consequences

- Orders are not yet linked to a customer. Linking needs an `orders.customer_id` column and an order history page, which come with that feature.
- Phone numbers and addresses are not taken from Google; checkout still asks for them and stores them encrypted.
