import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { JsonLd } from '@/components/json-ld'
import { env } from '@/lib/env'
import { formatDate } from '@/lib/format'
import { getPublicPost } from '@/server/services/post.service'

const PLACEHOLDER = '__empty'

// Posts render on first request and stay cached by `getPublicPost`. Prerendering them at build
// time made a cached lookup exceed the prerender time limit on Vercel.
export function generateStaticParams() {
  return [{ slug: PLACEHOLDER }]
}

export async function generateMetadata({ params }: PageProps<'/blog/[slug]'>): Promise<Metadata> {
  const { slug } = await params
  const post = slug === PLACEHOLDER ? null : await getPublicPost(slug)
  if (!post) return {}
  const title = post.metaTitle ?? post.title
  return {
    // Search results cut titles near 60 characters, so long ones drop the " · Sedarikini" suffix.
    title: title.length > 47 ? { absolute: title } : title,
    description: post.metaDescription ?? post.excerpt ?? undefined,
    alternates: {
      canonical: `/blog/${post.slug}`,
      types: { 'text/markdown': `/blog/${post.slug}.md` },
    },
    openGraph: {
      type: 'article',
      url: `/blog/${post.slug}`,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      images: post.coverKey ? [`/media/${post.coverKey}`] : undefined,
    },
  }
}

async function PostPageContent({ params }: { params: PageProps<'/blog/[slug]'>['params'] }) {
  const { slug } = await params
  const post = slug === PLACEHOLDER ? null : await getPublicPost(slug)
  if (!post) notFound()

  const url = `${env.APP_URL}/blog/${post.slug}`
  const category = post.terms.find((term) => term.type === 'category')
  const tags = post.terms.filter((term) => term.type === 'tag')

  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'BlogPosting',
              headline: post.title,
              description: post.metaDescription ?? post.excerpt ?? undefined,
              url,
              mainEntityOfPage: url,
              datePublished: post.publishedAt?.toISOString(),
              dateModified: post.updatedAt.toISOString(),
              inLanguage: 'id-ID',
              author: { '@type': 'Organization', name: 'Sedarikini', url: env.APP_URL },
              publisher: { '@id': `${env.APP_URL}/#organization` },
              keywords: tags.map((tag) => tag.name).join(', ') || undefined,
              image: post.coverKey ? `${env.APP_URL}/media/${post.coverKey}` : undefined,
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Artikel', item: `${env.APP_URL}/blog` },
                { '@type': 'ListItem', position: 2, name: post.title, item: url },
              ],
            },
            ...(post.faq.length > 0
              ? [
                  {
                    '@type': 'FAQPage',
                    mainEntity: post.faq.map((item) => ({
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
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-ink/70">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 font-medium text-brand ring-1 ring-black/10 hover:bg-brand/5"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Semua artikel
        </Link>
        {category && <span>/ {category.name}</span>}
      </nav>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{post.title}</h1>
      <p className="mt-2 text-sm text-ink/70">
        {post.publishedAt && <>Terbit {formatDate(post.publishedAt)} · </>}
        Diperbarui {formatDate(post.updatedAt)} ·{' '}
        <a href={`/blog/${post.slug}.md`} className="underline">
          Versi Markdown
        </a>
      </p>
      {post.coverKey && (
        <div className="relative mt-6 aspect-[1.91/1] overflow-hidden rounded-2xl bg-cream">
          <Image
            src={`/media/${post.coverKey}`}
            alt={post.title}
            fill
            priority
            sizes="(min-width: 768px) 720px, 100vw"
            className="object-cover"
          />
        </div>
      )}
      {post.excerpt && <p className="mt-6 text-lg text-ink/80">{post.excerpt}</p>}
      <div className="prose-content mt-6" dangerouslySetInnerHTML={{ __html: post.contentHtml }} />

      {post.faq.length > 0 && (
        <section className="mt-12">
          <h2 className="text-2xl font-bold">Pertanyaan yang sering diajukan</h2>
          <div className="mt-4 space-y-3">
            {post.faq.map((item) => (
              <details key={item.question} className="rounded-xl bg-white p-4 ring-1 ring-black/5">
                <summary className="cursor-pointer font-semibold">{item.question}</summary>
                <p className="mt-2 text-ink/80">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {post.linkedProducts.length > 0 && (
        <section className="mt-12 rounded-2xl bg-brand p-6 text-white">
          <h2 className="text-xl font-bold">Produk di artikel ini</h2>
          <ul className="mt-3 space-y-2">
            {post.linkedProducts.map((product) => (
              <li key={product.id}>
                <Link href={`/products/${product.slug}`} className="text-lime underline">
                  {product.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tags.length > 0 && (
        <p className="mt-8 flex flex-wrap gap-2 text-sm">
          {tags.map((tag) => (
            <span key={tag.slug} className="rounded-full bg-white px-3 py-1 ring-1 ring-black/10">
              #{tag.name}
            </span>
          ))}
        </p>
      )}

      <Link
        href="/blog"
        className="mt-10 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Kembali ke semua artikel
      </Link>
    </article>
  )
}

export default function PostPage({ params }: PageProps<'/blog/[slug]'>) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12 text-ink/70">Memuat…</div>}>
      <PostPageContent params={params} />
    </Suspense>
  )
}
