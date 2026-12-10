'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { scrollBehavior } from '@/lib/scroll-behavior'

const ARROW =
  'flex size-10 items-center justify-center rounded-full bg-white text-brand shadow ring-1 ring-black/10 hover:bg-brand hover:text-white'

/** Horizontal snap track with previous/next arrows above it on wider screens. */
export function Slider({ item, children }: { item: string; children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null)
  const scroll = (direction: 1 | -1) => {
    const el = track.current
    const card = el?.querySelector('li')
    if (el && card)
      el.scrollBy({ left: direction * (card.offsetWidth + 16), behavior: scrollBehavior() })
  }

  return (
    <div className="relative">
      <div className="absolute -top-14 right-0 hidden gap-2 sm:flex">
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label={`${item} sebelumnya`}
          className={ARROW}
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label={`${item} berikutnya`}
          className={ARROW}
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
      <ul
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-4 overflow-x-auto px-4 pb-2 motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
    </div>
  )
}
