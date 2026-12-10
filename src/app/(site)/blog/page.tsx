import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { formatDate } from '@/lib/format'
import { listPublicPosts } from '@/server/services/post.service'

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Panduan memakai, merawat, dan menghitung hemat produk reusable dari Sedarikini.',
  alternates: { canonical: '/blog' },
}

export default async function BlogPage() {
  const posts = await listPublicPosts()
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Blog dan panduan</h1>
      {posts.length === 0 ? (
        <p className="mt-4 text-ink/70">Artikel pertama sedang ditulis.</p>
      ) : (
        <ul className="mt-8 space-y-6">
          {posts.map((post) => (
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
                      sizes="(min-width: 768px) 720px, 100vw"
                      className="object-cover"
                    />
                  </div>
                </Link>
              )}
              <div className="p-6">
                <Link href={`/blog/${post.slug}`} className="text-xl font-semibold hover:underline">
                  {post.title}
                </Link>
                {post.publishedAt && (
                  <p className="mt-1 text-sm text-ink/70">{formatDate(post.publishedAt)}</p>
                )}
                {post.excerpt && <p className="mt-3 text-ink/80">{post.excerpt}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
