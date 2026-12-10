import Image from 'next/image'
import Link from 'next/link'
import { SocialLinks } from '@/components/site/social-links'
import { formatRupiah } from '@/lib/format'

const BOX = 'rounded-2xl bg-white p-5 ring-1 ring-black/5'

type PostLink = { slug: string; title: string }
type ProductPick = { slug: string; name: string; imageKey: string | null; minPrice: number }

function LatestArticles({ posts }: { posts: PostLink[] }) {
  return (
    <section className={BOX}>
      <h2 className="font-semibold">Artikel terbaru</h2>
      <ul className="mt-3 space-y-3 text-sm">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link href={`/blog/${post.slug}`} className="line-clamp-2 hover:underline">
              {post.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ProductPickItem({ product }: { product: ProductPick }) {
  return (
    <li>
      <Link href={`/products/${product.slug}`} className="flex items-center gap-3 hover:underline">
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
          <span className="font-semibold text-brand">{formatRupiah(product.minPrice)}</span>
        </span>
      </Link>
    </li>
  )
}

function ProductPicks({ products }: { products: ProductPick[] }) {
  return (
    <section className={BOX}>
      <h2 className="font-semibold">Produk pilihan</h2>
      <ul className="mt-3 space-y-3">
        {products.map((product) => (
          <ProductPickItem key={product.slug} product={product} />
        ))}
      </ul>
      <Link
        href="/products"
        className="mt-4 block rounded-full bg-lime px-4 py-2 text-center text-sm font-semibold text-brand"
      >
        Lihat semua produk
      </Link>
    </section>
  )
}

export function ArticlesSidebar({
  posts,
  products,
}: {
  posts: PostLink[]
  products: ProductPick[]
}) {
  return (
    <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
      {posts.length > 0 && <LatestArticles posts={posts} />}
      {products.length > 0 && <ProductPicks products={products} />}
      <section className={BOX}>
        <h2 className="font-semibold">Ikuti Sedarikini</h2>
        <SocialLinks className="mt-2 -ml-2 text-brand" />
      </section>
    </aside>
  )
}
