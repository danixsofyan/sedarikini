'use client'

import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRef } from 'react'

export type ArticleSlide = {
  slug: string
  title: string
  excerpt: string | null
  coverKey: string | null
  date: string | null
}

const ARROW =
  'flex size-10 items-center justify-center rounded-full bg-white text-brand shadow ring-1 ring-black/10 hover:bg-brand hover:text-white'

/** Horizontally scrolling article cards with snap points; the arrows scroll one card at a time. */
export function ArticleSlider({ posts }: { posts: ArticleSlide[] }) {
  const track = useRef<HTMLUListElement>(null)
  const scroll = (direction: 1 | -1) => {
    const el = track.current
    const card = el?.querySelector('li')
    if (el && card) el.scrollBy({ left: direction * (card.offsetWidth + 16), behavior: 'smooth' })
  }

  return (
    <div className="relative">
      <div className="absolute -top-14 right-0 hidden gap-2 sm:flex">
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="Artikel sebelumnya"
          className={ARROW}
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label="Artikel berikutnya"
          className={ARROW}
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
      <ul
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto scroll-smooth px-4 pb-2 [&::-webkit-scrollbar]:hidden"
      >
        {posts.map((post) => (
          <li
            key={post.slug}
            className="group relative flex w-[80%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/5 sm:w-[calc((100%-2rem)/3)]"
          >
            <div className="relative aspect-[1.91/1] bg-cream">
              {post.coverKey && (
                <Image
                  src={`/media/${post.coverKey}`}
                  alt=""
                  fill
                  sizes="(min-width: 640px) 33vw, 80vw"
                  className="object-cover"
                />
              )}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h3 className="line-clamp-2 font-semibold">
                <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
                  {post.title}
                </Link>
              </h3>
              {post.date && <p className="mt-1 text-xs text-ink/70">{post.date}</p>}
              {post.excerpt && (
                <p className="mt-2 line-clamp-3 text-sm text-ink/70">{post.excerpt}</p>
              )}
              <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-brand group-hover:underline">
                Selengkapnya
                <ArrowRight className="size-4" aria-hidden />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
