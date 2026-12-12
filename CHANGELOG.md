# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [SemVer](https://semver.org/).

## [Unreleased]

## [0.23.0] - 2026-12-12

### Changed

- Product, article, and home images load much faster: `/media/<key>?w=<width>` returns the stored image resized to WebP at the width the page renders, and the CDN caches each width. A 1 MB product photo becomes about 40 KB. The stored originals are unchanged, and Vercel's paid image optimisation is no longer needed.

## [0.22.3] - 2026-12-12

### Fixed

- Pages no longer hang while loading data: postgres.js sends one query per pooled connection at a time, because Supabase's transaction pooler stalls when several queries are pipelined on one connection. This was the cause of the slow admin dashboard and of the article and home pages that timed out.

## [0.22.2] - 2026-12-12

### Fixed

- The admin dashboard no longer keeps loading after a hard reload: the revenue cards render without a nested async component, whose streamed HTML sometimes never finished.

## [0.22.1] - 2026-12-12

### Fixed

- Functions run in Seoul (icn1) again, next to the Supabase pooler in ap-northeast-2. The move to Singapore in 0.21.1 caused database connection timeouts and slow admin pages.
- Images, including the collapsed-sidebar avatar, show again: the Vercel image optimisation quota is used up, so stored files are served as they are.

## [0.22.0] - 2026-12-12

### Added

- Admin colours are stored in the settings (Settings, Appearance tab) and applied to the whole admin panel; dark mode surfaces are tinted with the brand colour.
- A chat notification link in the admin header.

### Changed

- The admin sidebar follows the Pebisnice dashboard: an overview link, collapsible Sales and Catalog sections that stay as the user left them, and a Settings section.
- The collapsed sidebar, the mobile header and the account menu show the Sedarikini avatar.
- The admin settings page is split into tabs (store, shipping, ads, images, appearance), each saving only its own fields.

## [0.21.1] - 2026-12-11

### Fixed

- Admin pages no longer keep loading until the 300-second function timeout: idle database connections close before the function is suspended, so no query waits on a dropped connection.

### Changed

- Functions run in Singapore (sin1), next to the database, instead of Seoul.

## [0.21.0] - 2026-12-11

### Changed

- The "Pesanan saya" page opens with the green brand header and shows orders, the sign-in prompt, the empty state and order tracking as cards with icons and coloured status badges.
- The checkout sign-in screen and the orders page share one brand header component.

## [0.20.0] - 2026-12-11

### Added

- A shadcn alert dialog asks before leaving checkout with a filled-in address, replacing the browser's own confirm box.

### Changed

- The article pager shows the first, last and neighbouring pages with gaps and previous/next buttons, and "Halaman x dari y" on small screens, instead of every page number.

### Removed

- The unused confirm option of the admin action form.

## [0.19.0] - 2026-12-11

### Added

- Articles without a cover photo show the Sedarikini mark on the brand green instead of an empty box.

### Fixed

- The blog index, sitemap and llms.txt list every published article; they stopped at the latest 50.
- Choosing a destination area at checkout fills in the village, district, city, province and zip code even when the browser had cached an older search result.

## [0.18.0] - 2026-12-11

### Added

- App-style bottom navigation (Beranda, Produk, Artikel, Akun) on the product list, the orders page, the empty cart and the sign-in screen.
- A redesigned sign-in screen with a brand hero, what signing in gives, and a card for tracking an order by code.

### Fixed

- The checkout email is now the signed-in Google account's email: the field is shown disabled, is no longer marked optional, and the server ignores any other value.
- The "Masuk dengan Google" button uses the four-colour Google logo, on checkout and on the orders page.

## [0.17.0] - 2026-12-11

### Added

- Cover photos for 212 more blog articles, each checked by eye first.

### Removed

- The planned covers of 19 articles, because the photos showed faces, other brands' labels, shop signs, shipping labels or a number plate.

## [0.16.1] - 2026-12-11

### Fixed

- Two articles that quote the 6- and 12-piece cloth tissue prices now link the matching product instead of the single-variant listing.
- The motif wet bag article for school children now quotes the large size at Rp49.500, the current price.
- Nine articles no longer use cover photos that show identifiable people or other brands' labels.

## [0.16.0] - 2026-12-11

### Added

- The last 25 blog articles of the 500-article plan (numbers 476–500, 508 in total): cloth pads (what "menspad" means, the first day of a period, a washing kit), cotton pads (are they eco-friendly, Sedarikini's cotton pads, microfiber vs. terry, essence), clodi covers vs. pocket clodi, low-waste baby food, cleaning stainless straws, carpets and mattresses, family laundry schedules, laundromat vs. washing at home, sachet waste, sorting waste at the office, kitchen waste audits, dry leaves, eco-enzyme dish washing, zero-waste kits, gardening (polybags, lawn care), drying fruit, camping in the yard, gifts for teachers, and getting through the end of the month. Covers follow once the photos are uploaded.

## [0.15.0] - 2026-12-11

### Added

- 50 blog articles from the 500-article plan (numbers 426–475, 483 in total): cloth pads (public toilets, feeling warm, when to replace, payback month, cold or hot water, donating), cotton pads (ideal size, yellowing, loose stitches, the pouch, 7-skin method, eyeliner, one set for the whole family), clodi (too tight, second-hand, daycare, rainy season), bamboo toothbrushes and straws, tumblers, cutlery pouches and handkerchiefs for snacks, bulk cooking oil with your own container, minimalism and decluttering, repairing and reselling used goods, eco-friendly detergent, washing sportswear and cleaning toys, bathroom waste and why not to burn rubbish, environmental communities in Bandung, low-waste picnics, office and housewarming gifts, gardening (harvesting, free-range chickens, bamboo fences, rainy season, working outdoors), food storage (mango, tofu, frozen meat, homemade mango ice cream), cooking while working from home, drying racks for small homes, and rising living costs on a fixed income. Covers follow once the photos are uploaded.

## [0.14.0] - 2026-12-11

### Added

- 50 blog articles from the 500-article plan (numbers 376–425, 433 in total): cloth pads (postpartum, umrah, herbal vs. cloth, making your own, period kits and savings), cotton pads (washing schedule, washing with clothes, for men and teenagers, bathroom storage), adult cloth diapers and elder care, wet bags with patterns, cleaning (homemade floor cleaner, grout mould, cleaning schedules, blood stains on sheets, dye bleed, care-label symbols, refill soap, clodi detergent), reuse (bringing containers for snacks and fried food, cutlery-free delivery, produce and mesh bags, used skincare jars, buying quality second-hand goods, used cooking oil, expired medicine, producer responsibility for packaging), ducks and chickens (ducklings, choosing, coop cleaning and smells, manure compost), homemade yoghurt and sambal, gifts for a best friend, and household money (cost per use, transport, gold savings, teaching children to save, soap and cleaner budgets). Covers follow once the photos are uploaded.

## [0.13.0] - 2026-12-11

### Added

- `POST /api/v1/posts/import` imports the articles in `content/posts` into the database from inside the deployment, guarded by `CRON_SECRET`, and refreshes the blog cache. Articles can go live without GitHub Actions; `?dry_run=1` checks and rolls back. The cron and cache routes share one bearer check.
- 50 blog articles from the 500-article plan (numbers 326–375, 383 in total): cloth pads (stiff pads, loose snaps, storing, patterned or plain, cotton vs. bamboo, vs. tampons, exercise during periods), cotton pads for babies and what to do with old ones, cloth toilet tissue, face towels and handkerchiefs, wet bags (school, leaks, smells, vs. zip bags), washing sheets, mukena and hijabs, kitchen pests and burnt pans, eggs (storing, lime water, kampung vs. negeri), keeping ducks and flock size, waste (kitchen plastic, organic bins, TPS/TPST/TPA, mall drop boxes, cotton pad waste), low-waste events and souvenirs, umrah gifts, baby costs and second-hand baby goods, minimalist skincare, and household money (monthly shopping, young couples, side income, selling online, drinking water). Covers follow once the photos are uploaded.

## [0.12.0] - 2026-12-11

### Added

- 50 blog articles from the 500-article plan (numbers 276–325, 333 in total): switching to and machine-washing cloth pads, washing them in a boarding house and choosing a soap, disposable pad waste, cotton pads (round or square, white or coloured, reject grade, starter packs, buying online, lifespan, vs. konjac sponges and makeup remover cloths), wet bags for the gym, swimwear and travel, baby laundry and cloth wipes, natural cleaning (tap scale, greasy stoves, fridges, blocked sinks, air fresheners), composting (maggots, EM4, liquid fertiliser, biopori, Takakura vs. biopori), keeping chickens (husk bedding, chicks, nests, when hens start and stop laying), upcycling and mending clothes, and household money (cooking vs. buying, unit prices, online shopping, subscriptions, children's pocket money). Covers follow once the photos are uploaded.

## [0.11.0] - 2026-12-11

### Added

- 50 blog articles from the 500-article plan (numbers 226–275, 283 in total): cloth pads (how often to change, layers, hygiene, history, tracking your cycle), cotton pads for sensitive and acne-prone skin, sunscreen and nail polish, breast pads, laundry nets (socks, canvas shoes, net vs. bag), natural cleaning with vinegar and baking soda, composting (Takakura, apartments, bad smells), sorting waste in a boarding house and setting up a neighbourhood waste bank, food waste and leftover rice, keeping laying hens (coop, feed, costs), home gardening and watering, gift wrapping without paper and hamper card messages, and household savings (shopping lists, monthly staples, reusable payback, ironing). Covers follow once the photos are uploaded.

## [0.10.0] - 2026-12-11

### Added

- 50 blog articles from the 500-article plan (numbers 176–225, 233 in total): cloth pads at the office, at night and on long trips, cotton pads (stiff, slow to dry, storing, soaking, sterilising, washing with bar soap), lerak (saponin, storing, mould), clodi wash schedules, training pants and potty training, first periods and talking about menstruation with children, zero-waste lunches and school meals, totebags, glass and stainless containers, milk cartons, styrofoam and disposable nappy waste, gardening (kenikir, cauliflower, sweet potato, seedling racks, pests) and household money (small spends, no-buy challenge, lifestyle inflation, frugal living, Lebaran). Covers follow once the photos are uploaded.

## [0.9.0] - 2026-12-11

### Added

- 50 blog articles from the 500-article plan (numbers 126–175, 183 in total): cloth pads, panty liners and inserts (heavy flow, school use, drying), clodi (storage, cleaning, newborns, line drying), cotton pads (price, how many you need, monthly use, odour, pilling, foundation stains), cleaning with lerak (hair, jewellery, vs. detergent, softener), kitchen and food storage (meal prep, freezing, glass vs. plastic, strawberries, chilli), gardening (cucumber, chayote, seedlings, mulch, azolla), waste (batteries, residual waste, TPS emergencies, ecobricks, plastic bag bans) and family finance (50/30/20, sinking fund, emergency fund, school savings, household budget template). Covers follow once the photos are uploaded.

## [0.8.1] - 2026-12-11

### Fixed

- Refreshing the caches after Content sync no longer stalls the site. The tags are now marked stale (`revalidateTag(tag, 'max')`) instead of expired, so visitors get the previous page once while it rebuilds; before, every page waited for its rebuild and some hit the 50-second limit, which also slowed admin sign-in.

## [0.8.0] - 2026-12-11

### Added

- 50 blog articles from the 500-article plan (numbers 76–125, 133 in total): cloth pads (soaking, folding, leaks, odour, shifting, drying time), clodi (leaks, ammonia smell, night use, travel), cotton pads and skincare (micellar water, cleansing oil, matte lipstick, exfoliating and toner pads, two-sided pads, lotion masks), cleaning and laundry (kitchen rag colours and odours, turmeric, oil and blood stains, batik with lerak, coir brushes), eco enzyme (for plants, leftover pulp, molasses, vs. liquid fertiliser), gardening (spring onion, water spinach, turmeric, cassava, lemongrass), waste (plastic codes, paper and cardboard, e-waste), saving (electricity, water, LPG, Ramadan budget, daily spending log) and gifts (new mothers, wedding souvenirs). Covers follow once the photos are uploaded.

## [0.7.0] - 2026-12-11

### Added

- Logs for Google sign-in (`auth.google.callback`: `user_id` and `duration_ms` on success, a warning with the reason and Google's `error` parameter when a sign-in is rejected) and for new web orders (`order.create` with `order_code`, `user_id`, `duration_ms`).

### Security

- The logger also redacts `email`, `secret`, `clientSecret`, `idToken` and `apiKey` fields.

### Removed

- The legacy plain-text `orders.customer_email` column (migration 0013) and the daily cron step that encrypted it; there were no orders left to move. Run the migration after this version is deployed.

## [0.6.1] - 2026-12-10

### Fixed

- The checkout sign-in screen sits in the middle of the page instead of at the top.

## [0.6.0] - 2026-12-10

### Added

- 25 blog articles from the 500-article plan (numbers 51–75): kitchen and garden (lettuce, bok choy and chili in pots, beeswax wrap, fridge storage), cloth pads and clodi (inserts, how to wear and fit them, family pad costs), cotton pads and skincare (terry cloth, toner, double cleansing, waterproof mascara), cleaning (eco enzyme harvest and mopping, microfiber cloths, musty laundry), waste and shopping (sorting bins, rinsing plastic, produce bags, market vs supermarket, food budget) and Ramadan hampers. They are published today like the earlier batches; covers follow once the photos are uploaded.

## [0.5.0] - 2026-12-10

### Added

- "Pesanan saya" at `/orders`: a signed-in buyer sees their orders, matched by `orders.customer_id` (migration 0012) or by the blind index of their verified Google email for earlier guest orders. Everyone can open an order's status page by typing its code. See ADR 0017.
- Admin settings can upload the homepage hero photo and a separate link-preview (OG) image; without a link-preview image the hero photo is used. The share image must be JPG or PNG.
- Uploaded images now store their width and height, read from the file header.

### Changed

- Checkout requires a Google sign-in. The order API answers 401 without a buyer session and links the order to the buyer. ADR 0017 supersedes the optional sign-in in ADR 0015.
- Checkout moved to `POST /api/v1/orders` and the Midtrans notification to `POST /api/v1/webhooks/midtrans`. The old paths keep working until 10 June 2027 and answer with `Deprecation`, `Sunset` and `Link` headers. See ADR 0016.
- `scripts/upload-site-assets.mjs` merges into the homepage settings instead of replacing them, so it keeps the link-preview image.

## [0.4.0] - 2026-12-10

### Added

- Buyers can sign in with Google at checkout (`/api/v1/auth/google/start` and `/callback`, PKCE, 30-day `sdk_customer` session, `POST /api/v1/auth/logout`, `GET /api/v1/me`). Their name and email fill the empty fields; checkout still works without signing in. New tables `store.customers` and `store.customer_sessions` (migration 0010). See ADR 0015.

### Changed

- Checkout asks for the destination area first. After a pick, the village, district, city, province and postal code show read-only, followed by the street address, name, WhatsApp number and email. `GET /api/v1/shipping/areas` returns those parts.
- The area field is called "Daerah tujuan".
- The WhatsApp field shows a fixed `+62`; buyers type the number without the leading 0, and every accepted form (`0812…`, `62812…`, `+62 812-…`) is stored as `62812…`.

### Security

- Order emails are now encrypted (`customer_email_enc`) and order emails and phone numbers get keyed hashes (`customer_email_hash`, `customer_phone_hash`) for lookups (migration 0011). The daily cron encrypts and hashes older orders in batches of 200; `customer_email` stays only until that backfill finishes.

## [0.3.12] - 2026-12-10

### Changed

- The share image (Open Graph) uses the new hero copy, the store tagline from the admin settings and the home hero product photo, so it follows those settings.
- The hero stats count up when they come into view (the final value is rendered first, and reduced motion keeps it still). "Merek pesan custom" is replaced by "Kapas terjual 10.000+".

## [0.3.11] - 2026-12-10

### Fixed

- Three more article covers (bank sampah, eco enzym and natural cleaners) showed sideways; they are uploaded again upright.

## [0.3.10] - 2026-12-10

### Fixed

- Ten article covers taken on a phone showed sideways; they are uploaded again upright.
- `scripts/upload-covers.mjs` converts photos with sharp and applies their EXIF orientation, so new covers stay upright. HEIC files still pass through `sips` first, because sharp cannot read them.

## [0.3.9] - 2026-12-10

### Added

- The article list shows 12 articles per page with numbered page buttons and says how many articles there are in total. The page stays static; the buttons switch pages in the browser.

## [0.3.8] - 2026-12-10

### Changed

- Tailwind CSS and its Turbopack plugin are updated from 4.3.3 to 4.3.5.
- CI skips the commit-message check on Dependabot pull requests, whose generated subjects are longer than 72 characters; their updates reach `main` as hand-written commits.

## [0.3.7] - 2026-12-10

### Changed

- CI no longer groups or cancels runs. A run cancelled by a newer push left a failed mark on commits that later reached `main`.

## [0.3.6] - 2026-12-10

### Added

- Articles show the free-shipping promo above the breadcrumb and under the linked products.

### Changed

- The hero copy names what Sedarikini sells (cloth face pads, cloth pads, wet bags and other reusable goods) and keeps the Rp35.000 versus Rp180.000 comparison; the main button reads "Lihat produk".

### Fixed

- Hero slides open the product page instead of a `?product=` link the store ignored; the cover photo opens the cloth pad product, which is no longer repeated as its own slide.

## [0.3.5] - 2026-12-10

### Changed

- The store tagline and footer describe Sedarikini as reusable goods for self-care, babies and the home, not only household goods.
- The footer contact links show the number and handle beside their icons, without the repeated WhatsApp and Instagram words.
- The eco leaf animation in the footer has a dark outline instead of white.
- The hero and savings sections use different background ornaments (a reuse loop, a dotted ring and a coin stack) instead of the same arrows three times.

### Fixed

- The reuse-loop arrows end in open chevrons drawn with the arcs, so the heads no longer overlap the lines.
- The social icons in the article sidebar spread evenly across the card, so YouTube no longer sits past the right padding.

## [0.3.4] - 2026-12-10

### Changed

- All 58 written articles publish today instead of one to three a day until 10 January; their order is kept.

## [0.3.3] - 2026-12-10

### Added

- `POST /api/v1/cache/revalidate` (guarded by `CRON_SECRET`) expires the cached articles, products and settings. Content sync calls it after a real run, so imported articles and changed settings show at once; the step warns and skips while the `CRON_SECRET` repository secret is missing.

## [0.3.2] - 2026-12-10

### Added

- The Content sync workflow can set the free-shipping promo (minimum order and maximum discount) and the JNE origin code, validated like the admin form.

## [0.3.1] - 2026-12-10

### Changed

- CI runs Lighthouse in its own parallel jobs (mobile and desktop) with three runs per page instead of five, and a newer push to a `ci/**` branch cancels the older run. The budgets are unchanged.

## [0.3.0] - 2026-12-10

### Added

- JNE shipping rates (ADR 0014): buyers type their village or district and pick it from JNE's list, then choose JNE OKE, REG or YES at the price JNE quotes for the cart's weight. `GET /api/v1/shipping/areas` and `POST /api/v1/shipping/rates` back the checkout; the "Import JNE areas" workflow loads JNE's origin and destination lists, and the origin is set in Pengaturan.
- Free-shipping promo with a cap: from the minimum order in Pengaturan the store pays up to the set amount of the JNE fee (for example Rp15.000 from Rp50.000), shown as "Promo gratis ongkir" in checkout and on the order page, and as a lime strip on the homepage and the product page while the promo is on.
- Articles 26–50 (budget, zero waste, pads, diapers, garden, gifts), 16 of them with uploaded covers.
- Kebijakan Privasi (`/privacy`) and Syarat dan Ketentuan (`/terms`) pages, linked in the footer and the sitemap; the text lives in `content/legal/`.
- Article covers from the photo archive: `scripts/upload-covers.mjs` converts each post's `cover_source` photo to WebP, uploads it to storage, and records the key in the frontmatter; the article import uses it before falling back to a product photo.
- Forgot and reset password pages for admins: single-use reset links that expire after 30 minutes, sent by email through optional SMTP (nodemailer); without SMTP the page points to the owner on WhatsApp (ADR 0013).
- Change email on /admin/account, confirmed with the current password.
- A manual "Migrate production" workflow applies pending migrations when the migration journal exists.
- The hero photo rotates every few seconds through the main photo and the best sellers' photos, with dots to pick one; it pauses on hover and stays still for reduced motion.

### Changed

- Checkout asks for the village from a search list instead of typing the city and postal code; the flat shipping rate now applies only while JNE is not configured.
- The homepage FAQ sits below the latest articles.
- Mobile layout: hero buttons sit side by side, product names wrap to three lines, sliders keep their side padding, and article tables scroll sideways instead of widening the page.
- The footer "Belanja" column shows three categories and "Semua produk", matching the article column.
- The homepage video section matches the latest articles: previous and next arrows, and a "Lihat semua video" button below.
- The dot in the WhatsApp help tip is WhatsApp green without an outline.
- The admin login page follows the Pebisnice login layout with the Sedarikini brand colours, a show-password toggle, and a "Lupa kata sandi?" link.
- Products whose name starts with "[REJECT]" (Shopee-only QC seconds) are no longer listed, linked, or sold on the website.

### Security

- Resetting or changing a password ends all sessions and clears pending reset tokens; reset requests answer with the same message for every address and are rate limited per IP and per email.

## [0.2.0] - 2026-12-10

### Added

- CI checks every article: one H1 (the title), no skipped heading levels, title, meta and excerpt lengths, a direct-answer opening paragraph, at least 600 words and three FAQ entries, and no duplicate titles or meta descriptions. The import script runs the same rules.
- The Produk and Kategori tabs and the chosen category have their own shareable URLs and work with the arrow keys.
- YouTube in the social links and the Organization `sameAs`.
- Footer contacts have icons, the address links to Google Maps, and the Belanja column lists the largest shop categories and a custom-order link.
- `Idempotency-Key` header on `POST /api/checkout`, and `X-RateLimit-*` headers on 429 responses.
- The request id is logged with route errors.
- `docs/openapi.yaml` describes the route handlers.
- Last-modified dates on the sitemap's static URLs.
- A jscpd duplication gate in CI (3%).
- Unit tests for checkout pricing, order codes, Midtrans status handling, passwords, session tokens, rate limiting, magic-byte uploads, JSON-LD escaping, the cart and `formatRupiah`.
- Lottie animations on the homepage: a growing seedling in the hero, a piggy bank in "Hitung hematnya" and a leaf loop in the footer call to action, loaded when visible and still for reduced motion (ADR 0012).
- Homepage "Video singkat" row with eight YouTube Shorts; the player loads only after a click (youtube-nocookie).
- The WhatsApp button shows a dismissible "Butuh bantuan?" tip after three seconds, once per session.
- CI rejects commit messages that break the commit rules (Conventional Commits, subject of at most 72 characters, no AI attribution); `scripts/check-commit-msg.mjs` also works as a local commit-msg hook.
- Homepage article slider with nine latest articles, a "Lihat semua artikel" button, and "Selengkapnya" on every article card.
- WhatsApp is now the single contact button, bottom-right.
- Pebisnice-style, mobile-first storefront on `/products`: tabs, sorting, quick add, variant sheet, product view, cart sheet, and a sticky checkout bar (ADR 0010).
- Step-by-step checkout (Alamat, Ringkasan, Bayar) and the order status page in the storefront layout.
- Featured images for articles, with a related product photo as the fallback.
- `scripts/import-shopee-stock.mjs` copies Shopee stock from Pebisnice through inventory movements.

### Changed

- Populer sorts by units sold, then newest; the duplicate Terlaris sort was removed.
- The order status page shows the store name from settings and the shared Indonesian status labels ("Menunggu pembayaran", "Dibatalkan").
- One shared source each for the sanitize options, paid statuses, order status labels, FAQ Markdown and the scripts' database helper.
- Admin labels read "Kotak masuk obrolan", "Obrolan belum dibaca" and "Surel"; the Markdown FAQ heading is Indonesian.
- The Midtrans shipping item id is `SHIPPING`; `NODE_ENV` and the `APP_URL` default are read only in `env.ts`; `.env.example` documents `VERCEL_ENV`, `BUILD_STANDALONE` and `TEST_DATABASE_URL`.
- ADR 0007 lists the shipped CSP, ADR 0011 notes the Satori `<img>` exception, and `docs/quality.md` is re-measured.
- ESLint fails on functions over 50 lines, complexity over 15 and files over 800 lines; admin pages and forms were split to fit.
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
- Branded share image (Open Graph) for pages without their own photo; floating WhatsApp button when a number is set.
- Articles page: three cards per row with a sidebar (latest articles, featured products, socials); "Blog" is now "Artikel" in the menus.
- Fuller site footer: call to action, shop, article and contact columns. /products links back to the homepage.
- The product page (/products/<slug>) now uses the storefront shell, photos and buy flow; its JSON-LD, description and FAQ stay server-rendered.
- `/cart` redirects to the cart sheet on `/products`.
- The homepage lists only products with stock; sold-out products come last on the catalog.
- Smaller navbar logo, a Beranda menu item, and no llms.txt link in the footer.
- Storefront components split to the standard size limits; the variant sheet, cart sheet, and product view load on demand, which keeps total blocking time on /products within budget.

### Fixed

- Store sheets and the product view keep keyboard focus inside the dialog, and the page behind is inert while one is open.
- Scrolling and hover animations respect the reduced-motion setting.
- Closing a product opened from the storefront goes back in history, so Back no longer reopens it.
- Escape closes the WhatsApp help tip.
- Invalid JSON on checkout and the Midtrans webhook returns 400 instead of 500.
- The order status error shows labels instead of codes.
- `check-commit-msg --range` keeps `#` lines in commit bodies.
- Storefront dialogs close on Escape (topmost first), return focus to the button that opened them, and hide the backdrop from screen readers.
- Leaving checkout with a filled address form asks for confirmation first.
- The homepage hero image sits beside the copy on large screens.

### Removed

- The "Tanya kami" chat widget, `POST`/`GET /api/chat`, the Claude chatbot, its settings, `ANTHROPIC_API_KEY`, `CHATBOT_MODEL` and the `@anthropic-ai/sdk` dependency (ADR 0006 superseded). The admin inbox keeps stored conversations.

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

[Unreleased]: https://github.com/danixsofyan/sedarikini/compare/v0.16.0...HEAD
[0.16.0]: https://github.com/danixsofyan/sedarikini/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/danixsofyan/sedarikini/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/danixsofyan/sedarikini/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/danixsofyan/sedarikini/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/danixsofyan/sedarikini/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/danixsofyan/sedarikini/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/danixsofyan/sedarikini/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/danixsofyan/sedarikini/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/danixsofyan/sedarikini/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/danixsofyan/sedarikini/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/danixsofyan/sedarikini/compare/v0.6.1...v0.7.0
[0.6.1]: https://github.com/danixsofyan/sedarikini/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/danixsofyan/sedarikini/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/danixsofyan/sedarikini/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/danixsofyan/sedarikini/compare/v0.3.12...v0.4.0
[0.3.12]: https://github.com/danixsofyan/sedarikini/compare/v0.3.11...v0.3.12
[0.3.11]: https://github.com/danixsofyan/sedarikini/compare/v0.3.10...v0.3.11
[0.3.10]: https://github.com/danixsofyan/sedarikini/compare/v0.3.9...v0.3.10
[0.3.9]: https://github.com/danixsofyan/sedarikini/compare/v0.3.8...v0.3.9
[0.3.8]: https://github.com/danixsofyan/sedarikini/compare/v0.3.7...v0.3.8
[0.3.7]: https://github.com/danixsofyan/sedarikini/compare/v0.3.6...v0.3.7
[0.3.6]: https://github.com/danixsofyan/sedarikini/compare/v0.3.5...v0.3.6
[0.3.5]: https://github.com/danixsofyan/sedarikini/compare/v0.3.4...v0.3.5
[0.3.4]: https://github.com/danixsofyan/sedarikini/compare/v0.3.3...v0.3.4
[0.3.3]: https://github.com/danixsofyan/sedarikini/compare/v0.3.2...v0.3.3
[0.3.2]: https://github.com/danixsofyan/sedarikini/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/danixsofyan/sedarikini/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/danixsofyan/sedarikini/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/danixsofyan/sedarikini/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/danixsofyan/sedarikini/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/danixsofyan/sedarikini/releases/tag/v0.1.0
