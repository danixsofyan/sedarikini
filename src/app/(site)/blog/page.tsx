import type { Metadata } from 'next'
import { ArticlesSidebar } from '@/components/blog/articles-sidebar'
import { PaginatedList } from '@/components/blog/paginated-list'
import { ArticleCard, toArticleSummary } from '@/components/site/article-card'
import { listPublicProducts } from '@/server/services/catalog.service'
import { listPublicPosts } from '@/server/services/post.service'

export const metadata: Metadata = {
  title: 'Artikel',
  description:
    'Panduan memakai, merawat, dan menghitung penghematan produk reusable dari Sedarikini.',
  alternates: { canonical: '/blog' },
}

export default async function ArticlesPage() {
  const [posts, products] = await Promise.all([listPublicPosts(), listPublicProducts()])
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-3xl font-bold">Artikel dan panduan</h1>
      <p className="mt-2 text-ink/70">
        Cara memakai, merawat, dan menghitung penghematan produk pakai ulang.{' '}
        <span className="font-semibold text-ink">{posts.length} artikel</span>.
      </p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_280px]">
        {posts.length === 0 ? (
          <p className="text-ink/70">Artikel pertama sedang ditulis.</p>
        ) : (
          <PaginatedList
            pageSize={12}
            className="grid content-start gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {posts.map((post) => (
              <ArticleCard
                key={post.slug}
                post={toArticleSummary(post)}
                sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
              />
            ))}
          </PaginatedList>
        )}
        <ArticlesSidebar
          posts={posts.slice(0, 5)}
          products={products.filter((product) => product.totalStock > 0).slice(0, 4)}
        />
      </div>
    </div>
  )
}
