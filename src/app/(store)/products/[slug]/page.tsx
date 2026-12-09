import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { JsonLd } from '@/components/json-ld'
import type { ProductGroup } from '@/components/storefront/catalog'
import { ProductPageView } from '@/components/storefront/product-page'
import { env } from '@/lib/env'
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
    openGraph: { images: image ? [`/media/${image.storageKey}`] : undefined },
  }
}

async function ProductPageContent({ params }: { params: PageProps<'/products/[slug]'>['params'] }) {
  const { slug } = await params
  const product = slug === PLACEHOLDER ? null : await getPublicProduct(slug)
  if (!product) notFound()

  const url = `${env.APP_URL}/products/${product.slug}`
  const specs = Object.entries(product.specs)
  const rows = await listStorefront()
  const imageKeys = product.images.map((image) => image.storageKey)
  const group: ProductGroup = {
    productId: product.id,
    slug: product.slug,
    productName: product.name,
    summary: product.summary,
    category: product.category,
    imageKeys,
    createdAt: '',
    soldCount: 0,
    variants: product.variants.map((variant) => ({
      variantId: variant.id,
      productId: product.id,
      slug: product.slug,
      productName: product.name,
      variantName: variant.name,
      sku: variant.sku,
      summary: product.summary,
      category: product.category,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      stockQty: variant.stockQty,
      createdAt: '',
      imageKeys,
      soldCount: 0,
    })),
  }

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Product',
              name: product.name,
              description: product.summary ?? product.metaDescription ?? product.name,
              url,
              image: product.images.map((image) => `${env.APP_URL}/media/${image.storageKey}`),
              brand: { '@type': 'Brand', name: 'Sedarikini' },
              sku: product.variants[0]?.sku,
              offers: product.variants.map((variant) => ({
                '@type': 'Offer',
                name: variant.name,
                sku: variant.sku,
                price: variant.price,
                priceCurrency: 'IDR',
                availability:
                  variant.stockQty > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
                url,
              })),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'Produk',
                  item: `${env.APP_URL}/products`,
                },
                { '@type': 'ListItem', position: 2, name: product.name, item: url },
              ],
            },
            ...(product.faq.length > 0
              ? [
                  {
                    '@type': 'FAQPage',
                    mainEntity: product.faq.map((item) => ({
                      '@type': 'Question',
                      name: item.question,
                      acceptedAnswer: { '@type': 'Answer', text: item.answer },
                    })),
                  },
                ]
              : []),
          ],
        }}
      />
      <ProductPageView
        product={group}
        rows={rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))}
      >
        {specs.length > 0 && (
          <section className="border-t border-neutral-100 pt-3">
            <h2 className="mb-2 text-sm font-semibold text-neutral-700">Spesifikasi</h2>
            <dl className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white text-sm">
              {specs.map(([key, value]) => (
                <div key={key} className="grid grid-cols-3 gap-2 px-3 py-2">
                  <dt className="font-medium text-neutral-700">{key}</dt>
                  <dd className="col-span-2 text-neutral-600">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {(product.descriptionHtml || product.summary) && (
          <section className="border-t border-neutral-100 pt-3">
            <h2 className="mb-1 text-sm font-semibold text-neutral-700">Deskripsi</h2>
            {product.descriptionHtml ? (
              <div
                className="prose-content text-sm text-neutral-600"
                dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
              />
            ) : (
              <p className="text-sm leading-relaxed whitespace-pre-line text-neutral-600">
                {product.summary}
              </p>
            )}
          </section>
        )}
        {product.faq.length > 0 && (
          <section className="border-t border-neutral-100 pt-3">
            <h2 className="mb-2 text-sm font-semibold text-neutral-700">
              Pertanyaan yang sering diajukan
            </h2>
            <div className="space-y-2">
              {product.faq.map((item) => (
                <details
                  key={item.question}
                  className="rounded-xl border border-neutral-200 bg-white p-3 text-sm"
                >
                  <summary className="cursor-pointer font-medium text-neutral-800">
                    {item.question}
                  </summary>
                  <p className="mt-2 text-neutral-600">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}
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
