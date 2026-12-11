import Image from 'next/image'
import Link from 'next/link'
import { CoverPlaceholder } from '@/components/site/article-card'
import { SocialLinks } from '@/components/site/social-links'
import { formatRupiah } from '@/lib/format'
import { mediaUrl } from '@/lib/media-url'

const BOX = 'rounded-2xl bg-white p-5 ring-1 ring-black/5'

type PostLink = { slug: string; title: string; coverKey: string | null }
type ProductPick = { slug: string; name: string; imageKey: string | null; minPrice: number }

function ThumbLink({
  href,
  imageKey,
  children,
}: {
  href: string
  imageKey: string | null
  children: React.ReactNode
}) {
  return (
    <li>
      <Link href={href} className="group flex items-center gap-3">
        <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-brand/5">
          {imageKey ? (
            <Image
              src={mediaUrl(imageKey)}
              alt=""
              fill
              sizes="56px"
              className="object-cover transition duration-300 motion-safe:group-hover:scale-105"
            />
          ) : (
            <CoverPlaceholder />
          )}
        </span>
        <span className="min-w-0 text-sm transition-colors group-hover:text-lime-700">
          {children}
        </span>
      </Link>
    </li>
  )
}

function LatestArticles({ posts }: { posts: PostLink[] }) {
  return (
    <section className={BOX}>
      <h2 className="font-semibold">Artikel terbaru</h2>
      <ul className="mt-3 space-y-3">
        {posts.map((post) => (
          <ThumbLink key={post.slug} href={`/blog/${post.slug}`} imageKey={post.coverKey}>
            <span className="line-clamp-3 font-medium">{post.title}</span>
          </ThumbLink>
        ))}
      </ul>
    </section>
  )
}

function ProductPicks({ products }: { products: ProductPick[] }) {
  return (
    <section className={BOX}>
      <h2 className="font-semibold">Produk terlaris</h2>
      <ul className="mt-3 space-y-3">
        {products.map((product) => (
          <ThumbLink
            key={product.slug}
            href={`/products/${product.slug}`}
            imageKey={product.imageKey}
          >
            <span className="line-clamp-2 font-medium">{product.name}</span>
            <span className="font-semibold text-brand">{formatRupiah(product.minPrice)}</span>
          </ThumbLink>
        ))}
      </ul>
      <Link
        href="/products"
        className="mt-4 block rounded-full bg-lime px-4 py-2 text-center text-sm font-semibold text-brand transition hover:bg-brand hover:text-lime"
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
        <SocialLinks className="-mx-2 mt-2 justify-between text-brand" />
      </section>
    </aside>
  )
}
