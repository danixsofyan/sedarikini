# ADR-0010: Build the storefront on the Pebisnice storefront layout and flow

- **Status:** accepted
- **Date:** 2026-12-09

## Context

The owner wants the shop to look and work like the Pebisnice storefront (`app.pebisnice.my.id/@sedarikini`), which buyers already know, and to be mobile first. The rest of the site (home, blog, product pages) exists for search and AI answers (GEO) and must stay static and indexable. Buyers sign in with Google before checkout on Pebisnice, and shipping there is quoted per courier.

## Decision

- `/products`, `/checkout` and `/orders/[code]` live in a `(store)` route group with its own layout: a phone-width column centred on wide screens, coloured with the brand green and lime through `--sf-*` CSS variables.
- `/products` is one page like Pebisnice: banner header, Produk/Kategori tabs, Populer/Terbaru/Terlaris/Harga sorting, product cards with quick add, a variant sheet, a full-screen product view kept in `?produk=<slug>`, a cart sheet, and a sticky subtotal bar. Only products with stock are listed.
- The catalog comes from one cached query (`listStorefront`), so the page stays static and never reads cookies or the session.
- `/products/[slug]` stays as the indexable product page; the storefront links to it.
- The cart remains the existing localStorage cart. `/cart` redirects to `/products?keranjang=1`, which opens the cart sheet.
- Checkout is a step-by-step page (Alamat, Ringkasan, Bayar) and pays through Midtrans, as before.

Planned, waiting on credentials:

- **Google sign-in before checkout**, with a buyer session separate from the admin session of ADR 0004 and a "Pesanan Saya" page. Needs a Google OAuth client for `sedarikini.my.id`.
- **JNE shipping rates** through Biteship limited to JNE services, replacing the flat rate. Needs a Biteship API key.

## Consequences

- Buyers who know the Pebisnice storefront see the same shop; the layout works the same on a phone and a laptop.
- The site header and footer do not appear on store pages; the logo in the banner links back home.
- The chat widget is not shown on store pages, because it would cover the sticky cart bar.
- Until Google sign-in and JNE rates are added, checkout is guest checkout with the flat shipping rate from settings.
