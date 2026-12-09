import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { JsonLd } from '@/components/json-ld'
import { AddToCart } from '@/components/site/add-to-cart'
import { env } from '@/lib/env'
import { getPublicProduct } from '@/server/services/catalog.service'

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
  const inStock = product.variants.some((variant) => variant.stockQty > 0)

  return (
    <article className="mx-auto max-w-6xl px-4 py-10">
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
      <nav className="text-sm text-ink/70">
        <Link href="/products" className="hover:underline">
          Produk
        </Link>{' '}
        / {product.name}
      </nav>
      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="grid gap-3">
          {product.images.length === 0 ? (
            <div className="flex aspect-square items-center justify-center rounded-2xl bg-brand/5 text-ink/70">
              Foto menyusul
            </div>
          ) : (
            product.images.map((image, index) => (
              <div
                key={image.id}
                className="relative aspect-square overflow-hidden rounded-2xl bg-white"
              >
                <Image
                  src={`/media/${image.storageKey}`}
                  alt={image.alt || product.name}
                  fill
                  priority={index === 0}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            ))
          )}
        </div>
        <div>
          {product.category && (
            <p className="text-sm font-semibold text-brand uppercase">{product.category}</p>
          )}
          <h1 className="mt-1 text-3xl font-bold">{product.name}</h1>
          {product.summary && <p className="mt-3 text-lg text-ink/80">{product.summary}</p>}
          <div className="mt-6">
            <AddToCart
              product={{ slug: product.slug, name: product.name }}
              variants={product.variants.map((variant) => ({
                id: variant.id,
                sku: variant.sku,
                name: variant.name,
                price: variant.price,
                compareAtPrice: variant.compareAtPrice,
                stockQty: variant.stockQty,
              }))}
            />
          </div>
          {!inStock && <p className="mt-2 text-sm text-red-700">Semua varian sedang habis.</p>}
          {specs.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold">Spesifikasi</h2>
              <dl className="mt-3 divide-y divide-black/10 rounded-xl bg-white ring-1 ring-black/5">
                {specs.map(([key, value]) => (
                  <div key={key} className="grid grid-cols-3 gap-2 px-4 py-2 text-sm">
                    <dt className="font-medium">{key}</dt>
                    <dd className="col-span-2 text-ink/80">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
      {product.descriptionHtml && (
        <section
          className="prose-content mt-12 max-w-3xl"
          dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
        />
      )}
      {product.faq.length > 0 && (
        <section className="mt-12 max-w-3xl">
          <h2 className="text-2xl font-bold">Pertanyaan yang sering diajukan</h2>
          <div className="mt-4 space-y-3">
            {product.faq.map((item) => (
              <details key={item.question} className="rounded-xl bg-white p-4 ring-1 ring-black/5">
                <summary className="cursor-pointer font-semibold">{item.question}</summary>
                <p className="mt-2 text-ink/80">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </article>
  )
}

export default function ProductPage({ params }: PageProps<'/products/[slug]'>) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12 text-ink/70">Memuat…</div>}>
      <ProductPageContent params={params} />
    </Suspense>
  )
}
