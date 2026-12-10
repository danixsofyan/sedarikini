# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [SemVer](https://semver.org/).

## [Unreleased]

### Added

- Lottie animations on the homepage: a growing seedling in the hero, a piggy bank in "Hitung hematnya" and a leaf loop in the footer call to action, loaded when visible and still for reduced motion (ADR 0012).
- Homepage "Video singkat" row with eight YouTube Shorts; the player loads only after a click (youtube-nocookie).
- The WhatsApp button shows a dismissible "Butuh bantuan?" tip after three seconds, once per session.
- CI rejects commit messages that break the commit rules (Conventional Commits, subject of at most 72 characters, no AI attribution); `scripts/check-commit-msg.mjs` also works as a local commit-msg hook.
- Homepage article slider with nine latest articles, a "Lihat semua artikel" button, and "Selengkapnya" on every article card.
- WhatsApp is now the single contact button, bottom-right; the "Tanya kami" chat widget is removed from the storefront.
- Pebisnice-style, mobile-first storefront on `/products`: tabs, sorting, quick add, variant sheet, product view, cart sheet, and a sticky checkout bar (ADR 0010).
- Step-by-step checkout (Alamat, Ringkasan, Bayar) and the order status page in the storefront layout.
- Featured images for articles, with a related product photo as the fallback.
- `scripts/import-shopee-stock.mjs` copies Shopee stock from Pebisnice through inventory movements.

### Changed

- Article cards change colour on hover instead of underlining; the article sidebar shows thumbnails for latest articles and lists best sellers.
- The homepage shows "Produk terlaris": products with stock ordered by units sold on every channel (Shopee included), with the sold count on each card.
- Article text sits on a white card with more space between sections.
- The navbar's primary button is "Belanja sekarang"; the cart is an icon with an item count.
- Storefront URLs and internal values are in English: `?product=<slug>`, `?cart=1`, and `#savings`; the labels people see stay Indonesian.
- Homepage follows a CRO pass: concrete savings in the hero, Shopee rating as proof, a "Hitung hematnya" section, and an FAQ with FAQPage data.
- Copy and all eight articles edited to standard Indonesian (EYD V, KBBI): Indonesian terms where they exist, foreign terms italicised, sentence fixes.
- Copy no longer says the products are hand-sewn or handmade in Bandung Barat; the hero shows the product count instead. "Dari blog" is now "Artikel terbaru".
- Articles live in content/posts; the "Content sync" workflow imports them and patches store settings (WhatsApp number, tagline).
- Article pages: "Semua artikel" back links, og:url and modified time, cover alt text, and long titles without the site suffix.
- Branded share image (Open Graph) for pages without their own photo; floating WhatsApp button when a number is set; chat widget gets a close button and tells the visitor who will answer when the assistant does not.
- Articles page: three cards per row with a sidebar (latest articles, featured products, socials); "Blog" is now "Artikel" in the menus.
- Fuller site footer: call to action, shop, article and contact columns. /products links back to the homepage.
- The product page (/products/<slug>) now uses the storefront shell, photos and buy flow; its JSON-LD, description and FAQ stay server-rendered.
- `/cart` redirects to the cart sheet on `/products`.
- The homepage lists only products with stock; sold-out products come last on the catalog.
- Smaller navbar logo, a Beranda menu item, and no llms.txt link in the footer.
- Storefront components split to the standard size limits; the variant sheet, cart sheet, and product view load on demand, which keeps total blocking time on /products within budget.

### Fixed

- Storefront dialogs close on Escape (topmost first), return focus to the button that opened them, and hide the backdrop from screen readers.
- Leaving checkout with a filled address form asks for confirmation first.
- The homepage hero image sits beside the copy on large screens.

## [0.1.1] - 2026-12-09

### Fixed

- The release workflow builds the Docker image against a migrated Postgres, so prerendering no longer fails and the image is published to GHCR.

## [0.1.0] - 2026-12-09

### Added

- Next.js 16 app with the engineering standard v1.2.
- Postgres schemas `core`, `blog`, and `store` with the initial migration, `updated_at` triggers, and append-only audit and inventory tables.
- `GET /api/health` reporting the running commit.
- Database integrity tests.
- Security headers (HSTS, nosniff, frame denial, referrer and permissions policies).
- CI applies migrations to a Postgres service, runs the integration tests, and builds the app.
- Storefront: home, product list and detail, local cart, checkout with Midtrans Snap, and an order status page. Stock is reserved at checkout and released when payment fails or expires.
- GEO: JSON-LD (Organization, Product, BlogPosting, FAQPage, BreadcrumbList), `llms.txt`, `llms-full.txt`, Markdown copies of articles at `/blog/{slug}.md`, sitemap, and robots rules that block indexing outside production.
- Product chatbot on Claude grounded in catalog tools, with handoff to the admin inbox (ADR 0006).
- Admin panel with the Pebisnice layout (collapsible sidebar, header, mobile bottom navigation, light and dark themes): overview, chat inbox, orders, products with variants, images and stock history, articles, Shopee channel, settings, users, and password change.
- First-party session auth with roles and permissions (ADR 0004).
- Shopee integration: connect, SKU listing import, stock push, order push and daily reconciliation (ADR 0005).
- Meta Pixel and TikTok Pixel in the browser, plus server-side Purchase events through Meta Conversions API and TikTok Events API, deduplicated by order code.
- Vercel Web Analytics and Speed Insights.
- Images stored in S3-compatible object storage and served from `/media/{key}`; homepage hero and partner logos come from the `home` setting (ADR 0009).
- `scripts/bootstrap.mjs` creates the first owner.
- Content-Security-Policy (ADR 0007).
- Lighthouse budget (performance ≥ 90, accessibility, best practices and SEO = 100, LCP < 2.5 s, CLS < 0.1) for mobile and desktop, enforced in CI and audited daily against production.
- Foreign keys named `fk_{table}_{column}`.
- Admin panel in Indonesian and English with an ID/EN switch, like Pebisnice.
- `store.order_fees`, `order_items.unit_cost`, `product_variants.unit_cost`, and `orders.marketplace_payload`; new order items copy the variant's cost.
- `scripts/import-pebisnice-orders.mjs` imports Shopee orders from Pebisnice every two hours (ADR 0008), and `scripts/import-pebisnice-catalog.mjs` imports the catalog with cleaned, unique SKUs (`scripts/data/pebisnice-sku-map.csv`).
- Homepage section with brands that placed custom orders.
- Docker image published to GHCR on `v*` tags, and `SECURITY.md`.
- Unit tests for encryption, masking, Markdown sanitizing, Midtrans signatures, Shopee signing, and validators.

[Unreleased]: https://github.com/danixsofyan/sedarikini/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/danixsofyan/sedarikini/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/danixsofyan/sedarikini/releases/tag/v0.1.0
