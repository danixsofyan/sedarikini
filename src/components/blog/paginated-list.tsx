'use client'

import { Children, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

const LINK =
  'flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-semibold'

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
      {pages > 1 && (
        <nav aria-label="Halaman artikel" className="mt-8 flex flex-wrap items-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => go(n)}
              aria-current={n === page ? 'page' : undefined}
              aria-label={`Halaman ${n}`}
              className={cn(LINK, n === page ? 'bg-brand text-white' : 'ring-1 ring-black/10')}
            >
              {n}
            </button>
          ))}
          {page < pages && (
            <button
              type="button"
              onClick={() => go(page + 1)}
              className={cn(LINK, 'ring-1 ring-black/10')}
            >
              Berikutnya →
            </button>
          )}
        </nav>
      )}
    </div>
  )
}
