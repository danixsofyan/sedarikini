import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { formatDate } from '@/lib/format'
import { mediaUrl } from '@/lib/media-url'
import { cn } from '@/lib/utils'

export type ArticleSummary = {
  slug: string
  title: string
  excerpt: string | null
  coverKey: string | null
  date: string | null
}

export function toArticleSummary(
  post: Omit<ArticleSummary, 'date'> & { publishedAt: Date | null }
): ArticleSummary {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    coverKey: post.coverKey,
    date: post.publishedAt ? formatDate(post.publishedAt) : null,
  }
}

/** Shown where an article has no cover photo: the brand mark on the brand green. */
export function CoverPlaceholder() {
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-brand">
      <span className="absolute -top-6 -left-6 size-20 rounded-full bg-lime/15" aria-hidden />
      <span
        className="absolute -right-4 -bottom-4 size-14 rounded-full border-8 border-lime/20"
        aria-hidden
      />
      <Image
        src="/icon.png"
        alt=""
        width={48}
        height={48}
        className="relative w-1/4 max-w-12 min-w-6"
      />
    </span>
  )
}

export function ArticleCard({
  post,
  sizes,
  heading: Heading = 'h2',
  className,
}: {
  post: ArticleSummary
  sizes: string
  heading?: 'h2' | 'h3'
  className?: string
}) {
  return (
    <li
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/5 transition hover:shadow-lg',
        className
      )}
    >
      <div className="relative aspect-[1.91/1] overflow-hidden bg-brand/5">
        {post.coverKey ? (
          <Image
            src={mediaUrl(post.coverKey)}
            alt=""
            fill
            sizes={sizes}
            className="object-cover transition duration-300 motion-safe:group-hover:scale-105"
          />
        ) : (
          <CoverPlaceholder />
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <Heading className="line-clamp-3 font-semibold transition-colors group-hover:text-lime-700">
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </Heading>
        {post.date && <p className="mt-1 text-xs text-ink/70">{post.date}</p>}
        {post.excerpt && <p className="mt-2 line-clamp-3 text-sm text-ink/80">{post.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-brand transition-colors group-hover:text-lime-700">
          Selengkapnya
          <ArrowRight
            className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
            aria-hidden
          />
        </span>
      </div>
    </li>
  )
}
