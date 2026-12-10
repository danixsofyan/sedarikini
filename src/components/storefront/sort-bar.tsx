'use client'

import { ArrowDown, ArrowDownUp, ArrowUp, ChevronRight } from 'lucide-react'
import { mediaUrl } from '@/lib/media-url'
import type { ProductGroup, SortBy } from './catalog'
import { ProductThumb } from './ui'

const PILL = 'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition'
const PILL_ACTIVE = 'bg-[var(--sf-primary)] text-[var(--sf-fg)] shadow-sm'
const PILL_IDLE = 'bg-neutral-100 text-neutral-600'
const SORTS: [SortBy, string][] = [
  ['popular', 'Populer'],
  ['newest', 'Terbaru'],
  ['bestselling', 'Terlaris'],
]

export function SortBar({
  sortBy,
  priceAsc,
  onSort,
}: {
  sortBy: SortBy
  priceAsc: boolean
  onSort: (sortBy: SortBy) => void
}) {
  const priceActive = sortBy === 'price'
  let priceIcon = <ArrowDownUp className="size-3.5 opacity-70" aria-hidden />
  if (priceActive)
    priceIcon = priceAsc ? (
      <ArrowUp className="size-3.5" aria-hidden />
    ) : (
      <ArrowDown className="size-3.5" aria-hidden />
    )
  return (
    <div className="-mx-4 flex [scrollbar-width:none] items-center gap-1.5 overflow-x-auto border-b border-neutral-100 bg-white px-4 py-2.5 [&::-webkit-scrollbar]:hidden">
      {SORTS.map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => onSort(key)}
          aria-pressed={sortBy === key}
          className={`${PILL} ${sortBy === key ? PILL_ACTIVE : PILL_IDLE}`}
        >
          {label}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onSort('price')}
        aria-pressed={priceActive}
        aria-label={
          priceActive ? `Urutkan harga ${priceAsc ? 'termurah' : 'termahal'} dulu` : 'Urutkan harga'
        }
        className={`${PILL} ml-auto flex items-center gap-1 ${priceActive ? PILL_ACTIVE : PILL_IDLE}`}
      >
        Harga {priceIcon}
      </button>
    </div>
  )
}

export function CategoryList({
  categories,
  onPick,
}: {
  categories: [string, ProductGroup[]][]
  onPick: (category: string) => void
}) {
  return (
    <ul className="divide-y divide-neutral-100 overflow-hidden rounded-xl border border-neutral-100 bg-white">
      {categories.map(([category, products]) => (
        <li key={category}>
          <button
            type="button"
            onClick={() => onPick(category)}
            className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-neutral-50"
          >
            <ProductThumb
              src={mediaUrl(products[0]?.imageKeys[0])}
              name={category}
              sizes="48px"
              className="size-12 shrink-0 rounded-lg text-xl"
            />
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-neutral-800">
              {category}
            </span>
            <span className="text-xs text-neutral-500">({products.length})</span>
            <ChevronRight className="size-4 shrink-0 text-neutral-400" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  )
}
