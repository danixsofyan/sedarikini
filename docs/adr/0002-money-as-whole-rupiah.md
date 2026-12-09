# ADR-0002: Store money as whole rupiah in bigint

- **Status:** accepted
- **Date:** 2026-12-09

## Context

The standard allows `NUMERIC(18,2)` or integer minor units. The shop sells only in rupiah, which has no minor unit in practice, and Midtrans, Shopee, and TikTok Shop all send whole-rupiah integers.

## Decision

Money columns are `bigint` in whole rupiah, read as JavaScript numbers (`mode: 'number'`, exact up to 9 quadrillion). Order totals are checked in the database: `total = subtotal + shipping_cost - discount`.

## Consequences

No decimal library and no string conversions at the payment and marketplace boundaries. A second currency would need a migration to minor units.
