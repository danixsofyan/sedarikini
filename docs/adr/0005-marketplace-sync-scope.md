# ADR-0005: Limit marketplace sync to Shopee stock and orders

- **Status:** accepted
- **Date:** 2026-12-09

## Context

The goal is one stock count across the website, Shopee, and TikTok Shop/Tokopedia, and one inbox for chats. Shopee Open Platform gives stock and order APIs to any registered partner app, but the seller chat API needs a separate whitelist. TikTok Shop needs an approved partner app, which the shop does not have yet.

## Decision

- The website database is the source of truth for stock. Every movement is written to the append-only `store.inventory_movements` table and pushed to linked Shopee listings (matched by SKU, case-insensitive) after the response.
- Shopee orders arrive by push (signature checked, events stored idempotently) and a daily reconciliation of the last 48 hours. They reduce stock with reason `marketplace`.
- Chats from the website go to the admin inbox. Shopee and TikTok chat stay in their own apps until access is granted; the schema already supports other channels.
- TikTok Shop is deferred until an App Key exists.

## Consequences

- Overselling is still possible in the minutes between a marketplace sale and its push; the daily reconciliation closes gaps from missed pushes.
- Adding TikTok Shop later means a new integration client and service functions, not schema changes.
