# ADR-0017: Require Google sign-in to place an order

- **Status:** accepted
- **Date:** 2026-12-10

## Context

ADR-0015 made Google sign-in optional at checkout. The owner now wants every web order tied to a buyer account, so buyers always find their orders under "Pesanan saya" and the shop knows who ordered. Anyone holding an order code must still be able to track that order without an account.

## Decision

- `POST /api/v1/orders` (and its deprecated alias `/api/checkout`) answers 401 without a valid `sdk_customer` session, and stores the buyer in `orders.customer_id`.
- The checkout page shows a sign-in screen until `GET /api/v1/me` reports a signed-in buyer. The cart lives in the browser, so it survives the Google round trip.
- `/orders` lists the signed-in buyer's orders (by `customer_id`, or by the blind index of their verified Google email for earlier guest orders) and offers a "track by order code" form for everyone. `/orders/{code}` stays public.

## Consequences

- Buyers without a Google account cannot order on the website; they can still order through WhatsApp or the marketplaces.
- Checkout depends on `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`; without them the sign-in screen says sign-in is unavailable.
