import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { JsonLd } from '@/components/json-ld'
import type { ProductGroup } from '@/components/storefront/catalog'
import { ProductDetails } from '@/components/storefront/product-details'
import { ProductPageView } from '@/components/storefront/product-page'
import { env } from '@/lib/env'
import { breadcrumbs, optionalFaqPage } from '@/lib/json-ld'
import { mediaUrl } from '@/lib/media-url'
import { getPublicProduct, listStorefront } from '@/server/services/catalog.service'

const PLACEHOLDER = '__empty'

// Product pages render on first request and stay cached by `getPublicProduct`. Prerendering
// every product at build time made a cached lookup exceed the prerender time limit on Vercel.
export function generateStaticParams() {
  return [{ slug: PLACEHOLDER }]
}

export async function generateMetadata({
  params,
}: PageProps<'/products/[slug]'>): Promise<Metadata> {
  const { slug } = await params
  const product = slug === PLACEHOLDER ? null : await getPublicProduct(slug)
  if (!product) return {}
  const image = product.images[0]
  return {
    title: product.metaTitle ?? product.name,
    description: product.metaDescription ?? product.summary ?? undefined,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: { images: image ? [mediaUrl(image.storageKey)] : undefined },
  }
}

type Product = NonNullable<Awaited<ReturnType<typeof getPublicProduct>>>

function toProductGroup(product: Product): ProductGroup {
  const imageKeys = product.images.map((image) => image.storageKey)
  const shared = {
    productId: product.id,
    slug: product.slug,
    productName: product.name,
    summary: product.summary,
    category: product.category,
    imageKeys,
    createdAt: '',
    soldCount: 0,
  }
  return {
    ...shared,
    variants: product.variants.map((variant) => ({
      ...shared,
      variantId: variant.id,
      variantName: variant.name,
      sku: variant.sku,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      stockQty: variant.stockQty,
    })),
  }
}

function productJsonLd(product: Product) {
  const url = `${env.APP_URL}/products/${product.slug}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.name,
        description: product.summary ?? product.metaDescription ?? product.name,
        url,
        image: product.images.map((image) => `${env.APP_URL}${mediaUrl(image.storageKey)}`),
        brand: { '@type': 'Brand', name: 'Sedarikini' },
        sku: product.variants[0]?.sku,
        offers: product.variants.map((variant) => ({
          '@type': 'Offer',
          name: variant.name,
          sku: variant.sku,
          price: variant.price,
          priceCurrency: 'IDR',
          availability:
            variant.stockQty > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          url,
        })),
      },
      breadcrumbs([
        { name: 'Produk', url: `${env.APP_URL}/products` },
        { name: product.name, url },
      ]),
      ...optionalFaqPage(product.faq),
    ],
  }
}

async function ProductPageContent({ params }: { params: PageProps<'/products/[slug]'>['params'] }) {
  const { slug } = await params
  const product = slug === PLACEHOLDER ? null : await getPublicProduct(slug)
  if (!product) notFound()
  const rows = await listStorefront()

  return (
    <>
      <JsonLd data={productJsonLd(product)} />
      <ProductPageView
        product={toProductGroup(product)}
        rows={rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))}
      >
        <ProductDetails
          specs={Object.entries(product.specs)}
          descriptionHtml={product.descriptionHtml}
          summary={product.summary}
          faq={product.faq}
        />
      </ProductPageView>
    </>
  )
}

export default function ProductPage({ params }: PageProps<'/products/[slug]'>) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-neutral-500">Memuat…</div>}>
      <ProductPageContent params={params} />
    </Suspense>
  )
}
