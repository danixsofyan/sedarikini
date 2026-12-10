import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { SocialLinks } from '@/components/site/social-links'
import { formatDate, formatRupiah } from '@/lib/format'
import { listPublicProducts } from '@/server/services/catalog.service'
import { listPublicPosts } from '@/server/services/post.service'

export const metadata: Metadata = {
  title: 'Artikel',
  description:
    'Panduan memakai, merawat, dan menghitung penghematan produk reusable dari Sedarikini.',
  alternates: { canonical: '/blog' },
}

const BOX = 'rounded-2xl bg-white p-5 ring-1 ring-black/5'

export default async function ArticlesPage() {
  const [posts, products] = await Promise.all([listPublicPosts(), listPublicProducts()])
  const picks = products.filter((product) => product.totalStock > 0).slice(0, 4)

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-3xl font-bold">Artikel dan panduan</h1>
      <p className="mt-2 text-ink/70">
        Cara memakai, merawat, dan menghitung penghematan produk pakai ulang.
      </p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_280px]">
        {posts.length === 0 ? (
          <p className="text-ink/70">Artikel pertama sedang ditulis.</p>
        ) : (
          <ul className="grid content-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <li
                key={post.slug}
                className="group relative flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/5 transition hover:shadow-lg"
              >
                <div className="relative aspect-[1.91/1] bg-brand/5">
                  {post.coverKey && (
                    <Image
                      src={`/media/${post.coverKey}`}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="line-clamp-3 font-semibold group-hover:underline">
                    <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
                      {post.title}
                    </Link>
                  </h2>
                  {post.publishedAt && (
                    <p className="mt-1 text-xs text-ink/70">{formatDate(post.publishedAt)}</p>
                  )}
                  {post.excerpt && (
                    <p className="mt-2 line-clamp-3 text-sm text-ink/80">{post.excerpt}</p>
                  )}
                  <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-brand group-hover:underline">
                    Selengkapnya
                    <ArrowRight className="size-4" aria-hidden />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {posts.length > 0 && (
            <section className={BOX}>
              <h2 className="font-semibold">Artikel terbaru</h2>
              <ul className="mt-3 space-y-3 text-sm">
                {posts.slice(0, 5).map((post) => (
                  <li key={post.slug}>
                    <Link href={`/blog/${post.slug}`} className="line-clamp-2 hover:underline">
                      {post.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {picks.length > 0 && (
            <section className={BOX}>
              <h2 className="font-semibold">Produk pilihan</h2>
              <ul className="mt-3 space-y-3">
                {picks.map((product) => (
                  <li key={product.slug}>
                    <Link
                      href={`/products/${product.slug}`}
                      className="flex items-center gap-3 hover:underline"
                    >
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-brand/5">
                        {product.imageKey && (
                          <Image
                            src={`/media/${product.imageKey}`}
                            alt=""
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        )}
                      </span>
                      <span className="min-w-0 text-sm">
                        <span className="line-clamp-2 font-medium">{product.name}</span>
                        <span className="font-semibold text-brand">
                          {formatRupiah(product.minPrice)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href="/products"
                className="mt-4 block rounded-full bg-lime px-4 py-2 text-center text-sm font-semibold text-brand"
              >
                Lihat semua produk
              </Link>
            </section>
          )}
          <section className={BOX}>
            <h2 className="font-semibold">Ikuti Sedarikini</h2>
            <SocialLinks className="mt-2 -ml-2 text-brand" />
          </section>
        </aside>
      </div>
    </div>
  )
}
