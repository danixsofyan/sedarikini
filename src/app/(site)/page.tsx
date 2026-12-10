import Link from 'next/link'
import { FaqSection } from '@/components/home/faq-section'
import { Hero } from '@/components/home/hero'
import type { HeroSlide } from '@/components/home/hero-slides'
import { HOME_FAQ } from '@/components/home/home-content'
import { SavingsSection } from '@/components/home/savings-section'
import { ShortsSection } from '@/components/home/shorts-section'
import { toArticleSummary } from '@/components/site/article-card'
import { ArticleSlider } from '@/components/site/article-slider'
import { FreeShippingBanner } from '@/components/site/free-shipping-banner'
import { PartnerLogos } from '@/components/site/partner-logos'
import { ProductCard } from '@/components/site/product-card'
import { SOCIALS } from '@/components/site/social-links'
import { JsonLd } from '@/components/json-ld'
import { env } from '@/lib/env'
import { faqPage } from '@/lib/json-ld'
import { mediaUrl } from '@/lib/media-url'
import { listPublicProducts } from '@/server/services/catalog.service'
import { listPublicPosts } from '@/server/services/post.service'
import { getPublicHome, getPublicSettings } from '@/server/services/settings.service'

type Settings = Awaited<ReturnType<typeof getPublicSettings>>
type Product = Awaited<ReturnType<typeof listPublicProducts>>[number]
type Post = Awaited<ReturnType<typeof listPublicPosts>>[number]

function homeJsonLd(settings: Settings) {
  return {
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
      faqPage(HOME_FAQ),
    ],
  }
}

function FeaturedProducts({ products }: { products: Product[] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <h2 className="text-2xl font-bold">Produk terlaris</h2>
      {products.length === 0 ? (
        <p className="mt-4 text-ink/70">Katalog sedang disiapkan.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {products.slice(0, 8).map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      )}
    </section>
  )
}

function LatestArticles({ posts }: { posts: Post[] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-14 pb-4">
      <h2 className="text-2xl font-bold">Artikel terbaru</h2>
      <div className="mt-6">
        <ArticleSlider posts={posts.slice(0, 9).map(toArticleSummary)} />
      </div>
      <div className="mt-8 text-center">
        <Link
          href="/blog"
          className="inline-flex rounded-full bg-brand px-6 py-3 font-semibold text-white hover:opacity-90"
        >
          Lihat semua artikel
        </Link>
      </div>
    </section>
  )
}

const HERO_ALT = 'Pembalut kain reusable Sedarikini dalam enam warna'

function heroSlides(hero: { key: string } | null, products: Product[]): HeroSlide[] {
  const inStock = products.filter((product) => product.totalStock > 0 && product.imageKey)
  // The hero photo shows the cloth pads, so it links to that product and the
  // pads are not repeated among the product slides.
  const pads = hero ? inStock.find((product) => product.slug.includes('pembalut-kain')) : undefined
  const cover = hero
    ? [
        {
          src: mediaUrl(hero.key),
          alt: HERO_ALT,
          href: pads ? `/products/${pads.slug}` : '/products',
        },
      ]
    : []
  const productSlides = inStock
    .filter((product) => !(pads && product.slug.includes('pembalut-kain')))
    .slice(0, 5)
    .map((product) => ({
      src: mediaUrl(product.imageKey!),
      alt: product.name,
      href: `/products/${product.slug}`,
    }))
  return [...cover, ...productSlides]
}

export default async function HomePage() {
  const [products, posts, settings, home] = await Promise.all([
    listPublicProducts(),
    listPublicPosts(),
    getPublicSettings(),
    getPublicHome(),
  ])
  return (
    <>
      <JsonLd data={homeJsonLd(settings)} />
      <FreeShippingBanner rules={settings} />
      <Hero slides={heroSlides(home.hero, products)} />
      <FeaturedProducts products={products.filter((product) => product.totalStock > 0)} />
      <SavingsSection />
      <ShortsSection />
      <PartnerLogos partners={home.partners} />
      {posts.length > 0 && <LatestArticles posts={posts} />}
      <FaqSection />
    </>
  )
}
