import Image from 'next/image'
import Link from 'next/link'
import { PartnerLogos } from '@/components/site/partner-logos'
import { ProductCard } from '@/components/site/product-card'
import { SOCIALS } from '@/components/site/social-links'
import { JsonLd } from '@/components/json-ld'
import { env } from '@/lib/env'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { listPublicProducts } from '@/server/services/catalog.service'
import { listPublicPosts } from '@/server/services/post.service'
import { getPublicHome, getPublicSettings } from '@/server/services/settings.service'

// Numbers match the savings articles (content/posts/hitungan-hemat-… and panduan-pembalut-kain-…).
const SAVINGS = [
  {
    title: 'Kapas wajah kain',
    rows: [
      ['Kapas sekali pakai', 'Sekitar Rp180.000 per tahun'],
      ['Paket kapas kain 6 pcs + pouch', 'Rp35.000, sekali beli'],
      ['Umur pakai', 'Sekitar dua tahun'],
    ],
    result: 'Balik modal sekitar bulan ketiga.',
    href: '/blog/hitungan-hemat-kapas-wajah-kain-reusable',
    link: 'Lihat hitungan lengkapnya',
  },
  {
    title: 'Pembalut kain',
    rows: [
      ['Ukuran', 'Pantyliner, day use, night use'],
      ['Paket Trial 3 pcs + wet bag', 'Rp95.000'],
      ['Ganti', 'Setiap 4–6 jam'],
    ],
    result: 'Hemat sekitar Rp380.000 dalam dua tahun.',
    href: '/blog/panduan-pembalut-kain-menspad-untuk-pemula',
    link: 'Baca panduan pembalut kain',
  },
] as const

const HOME_FAQ = [
  {
    question: 'Berapa lama kapas wajah kain bisa dipakai?',
    answer: 'Dengan perawatan yang baik, kapas wajah kain umumnya bisa dipakai sekitar dua tahun.',
  },
  {
    question: 'Bagaimana cara mencuci kapas wajah kain?',
    answer:
      'Bilas kapas setelah dipakai, lalu rendam 20–30 menit dalam air dingin dengan sedikit deterjen atau sabun. Kapas boleh dicuci dengan mesin asalkan dimasukkan ke kantong cuci. Jemur di tempat teduh sampai benar-benar kering.',
  },
  {
    question: 'Berapa pembalut kain yang dibutuhkan untuk satu siklus haid?',
    answer:
      'Lima sampai tujuh pembalut bila dicuci setiap hari. Untuk mencoba, mulai dari Paket Trial 3 pcs + wet bag.',
  },
  {
    question: 'Pembayarannya lewat apa?',
    answer:
      'Pembayaran diproses oleh Midtrans melalui QRIS, transfer bank (virtual account), dompet digital, atau kartu.',
  },
]

export default async function HomePage() {
  const [products, posts, settings, home] = await Promise.all([
    listPublicProducts(),
    listPublicPosts(),
    getPublicSettings(),
    getPublicHome(),
  ])
  const inStock = products.filter((product) => product.totalStock > 0)
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Organization',
              '@id': `${env.APP_URL}/#organization`,
              name: settings.storeName,
              url: env.APP_URL,
              logo: `${env.APP_URL}/icon.png`,
              description: settings.tagline,
              sameAs: SOCIALS.map((social) => social.url),
            },
            { '@type': 'WebSite', name: settings.storeName, url: env.APP_URL, inLanguage: 'id-ID' },
            {
              '@type': 'FAQPage',
              mainEntity: HOME_FAQ.map((item) => ({
                '@type': 'Question',
                name: item.question,
                acceptedAnswer: { '@type': 'Answer', text: item.answer },
              })),
            },
          ],
        }}
      />
      <section className="relative overflow-hidden bg-brand text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_30%,rgba(189,229,19,0.22),transparent_45%),radial-gradient(circle_at_10%_90%,rgba(189,229,19,0.12),transparent_40%)]"
        />
        <div
          className={cn(
            'relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:py-20',
            home.hero && 'lg:grid-cols-[1.1fr_0.9fr]'
          )}
        >
          <div>
            <p className="inline-flex rounded-full bg-lime/15 px-3 py-1 text-xs font-semibold tracking-wide text-lime uppercase ring-1 ring-lime/30">
              Pakai ulang · Bisa dicuci
            </p>
            <h1 className="mt-5 max-w-2xl text-4xl leading-tight font-bold sm:text-5xl">
              Sekali beli, dipakai bertahun-tahun.{' '}
              <span className="text-lime">Hemat untuk dompet, ringan untuk bumi.</span>
            </h1>
            <p className="mt-4 max-w-xl text-white/80">
              Paket kapas wajah kain Rp35.000 bisa dipakai sekitar dua tahun. Kapas sekali pakai
              menghabiskan sekitar Rp180.000 setiap tahun.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="rounded-full bg-lime px-6 py-3 font-semibold text-brand"
              >
                Belanja sekarang
              </Link>
              <a
                href="#hemat"
                className="rounded-full px-6 py-3 font-semibold ring-1 ring-white/40"
              >
                Hitung hematnya
              </a>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/15 pt-6">
              <div>
                <dt className="text-xs whitespace-nowrap text-white/80">Pesanan selesai</dt>
                <dd className="mt-1 text-2xl font-bold text-lime">1.500+</dd>
              </div>
              <div>
                <dt className="text-xs whitespace-nowrap text-white/80">Rating Shopee</dt>
                <dd className="mt-1 text-2xl font-bold text-lime">4,9</dd>
              </div>
              <div>
                <dt className="text-xs whitespace-nowrap text-white/80">Merek pemesan</dt>
                <dd className="mt-1 text-2xl font-bold text-lime">10</dd>
              </div>
            </dl>
          </div>
          {home.hero && (
            <div className="relative mx-auto w-full max-w-md">
              <div aria-hidden className="absolute -inset-3 rotate-3 rounded-[2.5rem] bg-lime/90" />
              <div className="relative rounded-[2.5rem] bg-cream p-6 shadow-2xl">
                <Image
                  src={`/media/${home.hero.key}`}
                  alt="Pembalut kain reusable Sedarikini dalam enam warna"
                  width={home.hero.width}
                  height={home.hero.height}
                  priority
                  sizes="(min-width: 1024px) 400px, 80vw"
                  className="h-auto w-full"
                />
                <p className="absolute right-6 bottom-6 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white shadow-lg">
                  Bisa dicuci dan dipakai ulang
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-bold">Produk pilihan</h2>
        {inStock.length === 0 ? (
          <p className="mt-4 text-ink/70">Katalog sedang disiapkan.</p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {inStock.slice(0, 8).map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        )}
      </section>

      <section id="hemat" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-2xl font-bold">Hitung hematnya</h2>
          <p className="mt-2 max-w-2xl text-ink/70">
            Harga awalnya memang lebih tinggi, tetapi produk ini dibeli sekali dan dipakai
            bertahun-tahun.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {SAVINGS.map((item) => (
              <article key={item.title} className="rounded-2xl bg-cream p-6 ring-1 ring-black/5">
                <h3 className="text-lg font-semibold">{item.title}</h3>
                <dl className="mt-4 space-y-2 text-sm">
                  {item.rows.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4">
                      <dt className="text-ink/70">{label}</dt>
                      <dd className="text-right font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-lime">
                  {item.result}
                </p>
                <Link href={item.href} className="mt-3 inline-block text-sm text-brand underline">
                  {item.link}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <PartnerLogos partners={home.partners} />

      <section className="mx-auto max-w-3xl px-4 py-14">
        <h2 className="text-2xl font-bold">Pertanyaan yang sering diajukan</h2>
        <div className="mt-6 space-y-3">
          {HOME_FAQ.map((item) => (
            <details key={item.question} className="rounded-xl bg-white p-4 ring-1 ring-black/5">
              <summary className="cursor-pointer font-semibold">{item.question}</summary>
              <p className="mt-2 text-ink/80">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {posts.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold">Artikel terbaru</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {posts.slice(0, 3).map((post) => (
              <li
                key={post.slug}
                className="overflow-hidden rounded-2xl bg-white ring-1 ring-black/5"
              >
                {post.coverKey && (
                  <Link href={`/blog/${post.slug}`} tabIndex={-1} aria-hidden>
                    <div className="relative aspect-[1.91/1] bg-cream">
                      <Image
                        src={`/media/${post.coverKey}`}
                        alt=""
                        fill
                        sizes="(min-width: 640px) 33vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                  </Link>
                )}
                <div className="p-5">
                  <Link href={`/blog/${post.slug}`} className="font-semibold hover:underline">
                    {post.title}
                  </Link>
                  {post.publishedAt && (
                    <p className="mt-1 text-xs text-ink/70">{formatDate(post.publishedAt)}</p>
                  )}
                  {post.excerpt && (
                    <p className="mt-2 line-clamp-3 text-sm text-ink/70">{post.excerpt}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
