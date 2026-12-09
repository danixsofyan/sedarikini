# Rencana sedarikini.my.id

Dokumen ini menjelaskan arsitektur dan urutan pembangunan situs sedarikini.my.id. Aturan teknis yang mengikat ada di `AGENTS.md` dan `docs/engineering-standard.md`.

## Tujuan

1. **Blog untuk GEO** (_Generative Engine Optimization_): artikel yang mudah dikutip oleh ChatGPT, Gemini, Perplexity, dan Google AI Overview.
2. **Storefront**: katalog produk, keranjang, dan pembayaran lewat Midtrans.
3. **Chatbot produk**: menjawab pertanyaan pembeli dari data katalog yang sebenarnya, lalu menyerahkan percakapan ke admin bila perlu.
4. **Dasbor chat**: satu kotak masuk untuk chat situs, Shopee, dan TikTok Shop.
5. **Omnichannel**: stok tunggal yang didorong ke Shopee dan TikTok Shop (termasuk Tokopedia), serta pesanan marketplace yang mengurangi stok.
6. **Iklan**: Meta Pixel dan TikTok Pixel di peramban, ditambah Conversions API (Meta) dan Events API (TikTok) dari server.

## Asal kode

| Bagian                                                            | Diambil dari              | Catatan                                                      |
| ----------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------ |
| Blog, SEO, `llms.txt`, JSON-LD, editor, media privat              | NextPress                 | Disesuaikan ke Next.js 16 dan skema `blog`.                  |
| Katalog, stok, Midtrans, klien Shopee, enkripsi token, balasan AI | Pebisnice                 | Versi satu toko: tanpa `project_id`, tanpa RLS per _tenant_. |
| Aturan rekayasa, CI, ADR                                          | engineering-standard v1.2 | Sudah dipasang lewat `adopt.sh`.                             |

## Basis data

Satu Postgres di proyek Supabase baru, dengan tiga skema (ADR 0001):

- **`core`**: `users`, `sessions`, `accounts`, `verifications` (login admin), `settings` (termasuk ID pixel), `media`, `audit_logs`.
- **`blog`**: `posts` (Markdown sebagai sumber, HTML hasil render, FAQ untuk JSON-LD), `taxonomies`, `post_taxonomies`, `post_products` (artikel yang menautkan produk).
- **`store`**:
  - katalog: `products`, `product_variants` (harga, stok), `product_images`;
  - stok: `inventory_movements` (hanya tambah, tidak bisa diubah);
  - penjualan: `orders`, `order_items`, `payments`;
  - marketplace: `channel_accounts` (token terenkripsi), `channel_listings` (pemetaan varian ke item/model Shopee atau TikTok), `channel_events` (webhook yang idempoten);
  - chat: `conversations`, `messages`.

Uang disimpan sebagai rupiah bulat (`bigint`, ADR 0002). Nomor telepon dan alamat pembeli disimpan terenkripsi.

## Alur utama

### Stok

1. Semua perubahan stok (pesanan situs, pesanan marketplace, restok, opname) menulis `inventory_movements` dan memperbarui `product_variants.stock_qty` dalam satu transaksi.
2. Setelah itu, _job_ mendorong stok baru ke setiap `channel_listings` milik varian tersebut (Shopee `product/update_stock`; TikTok Shop _inventory update_).
3. Pesanan marketplace masuk lewat _webhook_ (dengan _polling_ cadangan), dicatat di `channel_events`, lalu mengurangi stok. Pembatalan mengembalikan stok.

### Checkout Midtrans

1. Server menghitung ulang harga dan stok, membuat `orders` berstatus `pending_payment`, lalu membuat transaksi Snap (mode _redirect_, seperti Pebisnice).
2. Notifikasi Midtrans diverifikasi dengan `signature_key` (SHA-512 dari `order_id + status_code + gross_amount + server key`), lalu status di-_query_ ulang ke Midtrans sebelum dipercaya.
3. Status `settlement`/`capture` menandai pesanan lunas, mengurangi stok, dan mengirim _event_ `Purchase` ke Meta CAPI dan TikTok Events API.

### Chatbot dan dasbor chat

- Widget chat di situs memakai Claude. Jawaban hanya bersumber dari katalog (harga, stok, spesifikasi, FAQ) yang diambil lewat _tool_, sehingga tidak mengarang harga.
- Bila pembeli meminta admin, atau bot tidak yakin, `is_bot_active` dimatikan dan percakapan muncul di dasbor sebagai `pending`.
- Dasbor admin menampilkan semua percakapan (situs, Shopee, TikTok) dalam satu kotak masuk; balasan admin dikirim ke kanal asalnya.

### Pixel iklan

- ID Meta Pixel dan TikTok Pixel disimpan di `core.settings`, sehingga bisa diganti tanpa _deploy_.
- Skrip pixel dimuat setelah halaman siap (tidak mengganggu skor Lighthouse).
- _Event_: `ViewContent`, `AddToCart`, `InitiateCheckout`, `Purchase`. `Purchase` dikirim dari peramban dan dari server dengan `event_id` yang sama (kode pesanan) agar tidak terhitung ganda.
- Token Conversions API dan Events API disimpan sebagai variabel lingkungan, bukan di basis data.

## Batasan dari pihak marketplace

- **Shopee**: Partner ID yang dipakai Pebisnice bisa dipakai untuk produk, stok, dan pesanan. **API chat Shopee (SellerChat) dibatasi** dan harus diajukan terpisah ke Shopee; sebelum disetujui, chat Shopee tetap dibalas di Seller Centre.
- **TikTok Shop dan Tokopedia**: Tokopedia sudah bergabung dengan TikTok Shop, sehingga integrasinya lewat TikTok Shop Partner Center. Dani perlu mendaftarkan aplikasi partner dan menunggu persetujuan. Sebelum itu, kodenya bisa disiapkan tetapi belum bisa diuji. Cakupan API untuk toko Tokopedia perlu dipastikan saat pendaftaran.

## Tahapan

| Tahap                      | Isi                                                                                                                                   | Status          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| 1. Fondasi                 | Repo, _engineering standard_, skema `core`/`blog`/`store`, migrasi, _health check_, uji integritas basis data                         | Selesai (lokal) |
| 2. Admin dan blog          | Login admin (Better Auth), editor artikel, halaman blog, JSON-LD (Article, FAQPage, Product), `llms.txt`, salinan Markdown, _sitemap_ | Berikutnya      |
| 3. Storefront              | Katalog, detail produk, keranjang, ongkir, checkout Midtrans, halaman status pesanan, Meta/TikTok Pixel + CAPI                        |                 |
| 4. Admin toko              | Produk, varian, foto, stok dan riwayatnya, pesanan, pengaturan pixel                                                                  |                 |
| 5. Chatbot dan dasbor chat | Widget chat, Claude dengan _tool_ katalog, kotak masuk admin, serah terima ke admin                                                   |                 |
| 6. Shopee                  | Hubungkan toko, pemetaan listing, dorong stok, tarik pesanan, chat (setelah disetujui)                                                |                 |
| 7. TikTok Shop/Tokopedia   | Sama dengan Shopee, setelah aplikasi partner disetujui                                                                                | Menunggu izin   |

## Yang perlu disiapkan Dani

1. Proyek Supabase baru (region Singapura) dan `DATABASE_URL`-nya.
2. Proyek Vercel (paket Hobby, khusus _development_) yang terhubung ke repo `sedarikini/webstore`. Produksi nanti dipindah ke Sumopod, jadi aplikasi harus tetap bisa berjalan di luar Vercel (`output: 'standalone'`/Docker, tanpa fitur khusus Vercel seperti Vercel Blob atau Vercel Cron).
3. Kunci Midtrans (_sandbox_ dulu, lalu produksi).
4. ID Meta Pixel + token Conversions API, ID TikTok Pixel + token Events API.
5. Pengajuan API chat Shopee dan pendaftaran aplikasi TikTok Shop Partner.
6. Kunci API Anthropic untuk chatbot.
