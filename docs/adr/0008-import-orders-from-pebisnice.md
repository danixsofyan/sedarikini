# ADR-0008: Import Shopee order history from Pebisnice

- **Status:** accepted
- **Date:** 2026-12-09

## Context

Pebisnice already synced 1,744 Sedarikini Shopee orders (September 2025 onwards) with items, cost of goods, and marketplace fees. Re-syncing that history from Shopee would be slow, limited by the API's history window, and would lose the recorded costs.

## Decision

A one-off, idempotent script (`scripts/import-pebisnice-orders.mjs`) reads the Pebisnice project read-only and upserts orders by `(channel, external_order_id)`, using the same `SHP-{order_sn}` code as the Shopee sync, so later syncs update the same rows. It creates a disconnected Shopee channel account for the shop if none exists. Items keep their SKU and are linked to a variant when the SKU matches. Fees go to a new `store.order_fees` table, cost of goods to `order_items.unit_cost`, and the raw Shopee payload to `orders.marketplace_payload`. Historical orders do not move stock. While Pebisnice keeps syncing Shopee, a scheduled workflow (`pebisnice-sync.yml`, every two hours) re-runs the import, so Sedarikini never holds Shopee tokens of its own: two apps refreshing tokens for the same shop and partner would invalidate each other.

The catalog is imported once by `scripts/import-pebisnice-catalog.mjs`. 89 of 199 Pebisnice variants had no SKU and several SKUs were shared, so `scripts/data/pebisnice-sku-map.csv` assigns each variant a unique SKU (kept, taken from Shopee, or generated). Variants with no sales and no stock are imported inactive. Products start as drafts.

## Consequences

- Net revenue is `total − sum(order_fees)`. Six Pebisnice orders stored a net amount that contradicts their own fee rows; the import keeps the fee rows.
- Variant cost (`product_variants.unit_cost`) is copied into new order items, so profit stays computable after the move.
