# ADR-0014: Charge JNE shipping rates by village, with a capped free-shipping promo

- **Status:** accepted
- **Date:** 2026-12-10

## Context

Checkout charged one flat rate (Rp15.000) to every address. The owner wants real courier fees and a promo: from a minimum order of Rp50.000 the store pays up to Rp15.000 of the fee. A Jakarta parcel at Rp15.000 then ships free, and a Sumatra parcel at Rp30.000 costs the buyer Rp15.000. The owner also wants buyers to type their village or district and have the rest of the address filled in.

JNE's tariff API (`POST {JNE_API_URL}/tracing/api/pricedev`) prices a parcel between two JNE codes by weight in whole kilograms. JNE publishes the codes as `list_origin.xls` (607 origins) and `list_dest.xlsx` (82,959 villages with district, city, province, postal code and tariff code). The same integration already runs in JumpaPay's `jabar-app`.

## Decision

- Store JNE's lists in `store.jne_origins` and `store.jne_areas` (migration 0009). The lists are converted to `scripts/data/jne/origins.tsv` and `destinations.tsv.gz` and loaded by `scripts/import-jne-areas.mjs`, which replaces both tables in one transaction. The manual workflow "Import JNE areas" runs it against production; a new JNE list means a new data file and a rerun.
- Search villages with `ILIKE` on a generated, lower-cased `search` column (village, district, city, province, postal code) backed by a `pg_trgm` GIN index. Every typed word must match. `GET /api/v1/shipping/areas?q=` returns up to 20 villages.
- Checkout sends `areaId` (the village) and `service` instead of free-text city and postal code. The order stores the street address with the village and district, the city with the province, and JNE's postal code.
- `POST /api/v1/shipping/rates` and the checkout both price the cart on the server, sum `weight_grams`, and ask JNE for rates from the origin chosen in Pengaturan (default `BDO10000`, Bandung). Buyers see three service families: OKE, REG and YES. City-courier codes (`CTC`, `CTCOKE`, `CTCYES`) fold into them, and the cheapest row per family wins. Trucking (`JTR*`) and special services are not offered.
- The checkout asks JNE again and charges the option whose `service` matches. If it is gone, the order is refused with 409, so a buyer never pays a fee the server did not confirm.
- The promo is `shippingDiscount(subtotal, fee, rules)`: zero below `freeShippingMinimum` (0 turns the promo off), otherwise the fee capped at `freeShippingMaximum` (0 means the whole fee). The order keeps the courier fee in `shipping_cost` and the promo in `discount`; `total = subtotal + shipping_cost - discount` is already a database check. Midtrans receives the net shipping line.
- `JNE_API_URL`, `JNE_USERNAME` and `JNE_API_KEY` are optional. Without all three the store's flat rate is the only option (`flat`), so checkout keeps working before JNE credentials exist.
- New routes live under `/api/v1`, as agreed for new endpoints.

## Consequences

- Shipping prices are only as current as JNE's API and lists. A village missing from `list_dest` cannot be chosen; the buyer is told to try the district name or postal code.
- Each summary view costs one JNE call. JNE downtime blocks checkout with a clear message instead of charging a guessed fee.
- The repository carries about 650 KB of JNE data.
- Creating JNE pickups and air waybills (the `pickupcashless` API) is out of scope; admins still enter the tracking number by hand.
