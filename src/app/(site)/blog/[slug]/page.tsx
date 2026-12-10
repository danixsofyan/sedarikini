import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import {
  BackToArticles,
  PostBreadcrumb,
  PostCover,
  PostFaq,
  PostMeta,
  PostProducts,
  PostTags,
} from '@/components/blog/post-parts'
import { JsonLd } from '@/components/json-ld'
import { FreeShippingBanner } from '@/components/site/free-shipping-banner'
import { env } from '@/lib/env'
import { breadcrumbs, optionalFaqPage } from '@/lib/json-ld'
import { mediaUrl } from '@/lib/media-url'
import { getPublicPost } from '@/server/services/post.service'
import { getPublicSettings } from '@/server/services/settings.service'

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
      images: post.coverKey ? [mediaUrl(post.coverKey)] : undefined,
    },
  }
}

type Post = NonNullable<Awaited<ReturnType<typeof getPublicPost>>>

function postJsonLd(post: Post, tags: Post['terms']) {
  const url = `${env.APP_URL}/blog/${post.slug}`
  return {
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
        image: post.coverKey ? `${env.APP_URL}${mediaUrl(post.coverKey)}` : undefined,
      },
      breadcrumbs([
        { name: 'Artikel', url: `${env.APP_URL}/blog` },
        { name: post.title, url },
      ]),
      ...optionalFaqPage(post.faq),
    ],
  }
}

async function PostPageContent({ params }: { params: PageProps<'/blog/[slug]'>['params'] }) {
  const { slug } = await params
  const [post, settings] = await Promise.all([
    slug === PLACEHOLDER ? null : getPublicPost(slug),
    getPublicSettings(),
  ])
  if (!post) notFound()

  const category = post.terms.find((term) => term.type === 'category')
  const tags = post.terms.filter((term) => term.type === 'tag')

  return (
    <article className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <JsonLd data={postJsonLd(post, tags)} />
      <FreeShippingBanner rules={settings} className="mb-4 rounded-full" />
      <PostBreadcrumb category={category} />
      <div className="mt-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:p-10">
        <h1 className="text-3xl font-bold sm:text-4xl">{post.title}</h1>
        <PostMeta slug={post.slug} publishedAt={post.publishedAt} updatedAt={post.updatedAt} />
        {post.coverKey && <PostCover coverKey={post.coverKey} title={post.title} />}
        {post.excerpt && <p className="mt-6 text-lg text-ink/80">{post.excerpt}</p>}
        <div
          className="prose-content mt-6 text-[17px]"
          dangerouslySetInnerHTML={{ __html: post.contentHtml }}
        />
      </div>
      <PostFaq items={post.faq} />
      <PostProducts products={post.linkedProducts} />
      {post.linkedProducts.length > 0 && (
        <FreeShippingBanner rules={settings} className="mt-4 rounded-2xl" />
      )}
      <PostTags tags={tags} />
      <BackToArticles />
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
