'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Children, useRef, useState } from 'react'
import { pageItems } from '@/lib/pagination'
import { cn } from '@/lib/utils'

const LINK =
  'flex h-10 min-w-10 items-center justify-center gap-1 rounded-full px-3 text-sm font-semibold transition'
const IDLE =
  'bg-white ring-1 ring-black/10 hover:ring-brand/40 disabled:opacity-40 disabled:hover:ring-black/10'

function Pager({ page, pages, go }: { page: number; pages: number; go: (n: number) => void }) {
  return (
    <nav aria-label="Halaman artikel" className="mt-8 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => go(page - 1)}
        disabled={page === 1}
        className={cn(LINK, IDLE)}
      >
        <ChevronLeft className="size-4" aria-hidden />
        <span className="hidden sm:inline">Sebelumnya</span>
      </button>
      <span className="text-sm text-ink/70 sm:hidden">
        Halaman <strong className="text-ink">{page}</strong> dari {pages}
      </span>
      <ol className="hidden items-center gap-1.5 sm:flex">
        {pageItems(page, pages).map((item, i) =>
          item === 'gap' ? (
            <li key={`gap-${i}`} aria-hidden className="w-6 text-center text-ink/50">
              …
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                onClick={() => go(item)}
                aria-current={item === page ? 'page' : undefined}
                aria-label={`Halaman ${item}`}
                className={cn(LINK, item === page ? 'bg-brand text-white' : IDLE)}
              >
                {item}
              </button>
            </li>
          )
        )}
      </ol>
      <button
        type="button"
        onClick={() => go(page + 1)}
        disabled={page === pages}
        className={cn(LINK, IDLE)}
      >
        <span className="hidden sm:inline">Berikutnya</span>
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </nav>
  )
}

/** Shows server-rendered items a page at a time, so the list itself stays static. */
export function PaginatedList({
  children,
  pageSize,
  className,
}: {
  children: React.ReactNode
  pageSize: number
  className: string
}) {
  const items = Children.toArray(children)
  const pages = Math.max(1, Math.ceil(items.length / pageSize))
  const [page, setPage] = useState(1)
  const top = useRef<HTMLDivElement>(null)
  const go = (next: number) => {
    setPage(next)
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <div ref={top} className="scroll-mt-24">
      <ul className={className}>{items.slice((page - 1) * pageSize, page * pageSize)}</ul>
      {pages > 1 && <Pager page={page} pages={pages} go={go} />}
    </div>
  )
}
