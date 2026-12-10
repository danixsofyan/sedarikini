'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef } from 'react'
import { ArticleCard, type ArticleSummary } from './article-card'

const ARROW =
  'flex size-10 items-center justify-center rounded-full bg-white text-brand shadow ring-1 ring-black/10 hover:bg-brand hover:text-white'

export function ArticleSlider({ posts }: { posts: ArticleSummary[] }) {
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
          <ArticleCard
            key={post.slug}
            post={post}
            heading="h3"
            sizes="(min-width: 640px) 33vw, 80vw"
            className="w-[80%] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)]"
          />
        ))}
      </ul>
    </div>
  )
}
