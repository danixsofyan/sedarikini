'use client'

import { ArrowDown, ArrowDownUp, ArrowUp, ChevronRight, PackageOpen, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useCart } from '@/components/site/cart-store'
import { addToCart } from './add-to-cart'
import {
  compareLabel,
  groupByCategory,
  groupProducts,
  mediaUrl,
  priceLabel,
  sortProducts,
  type ProductGroup,
  type SortBy,
  type StorefrontVariant,
} from './catalog'
import { BottomBar, CartSheet, ProductDetailView, ProductThumb, VariantSheet } from './sheets'

type Tab = 'produk' | 'kategori'

const PILL = 'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition'
const PILL_ACTIVE = 'bg-[var(--sf-primary)] text-[var(--sf-fg)] shadow-sm'
const PILL_IDLE = 'bg-neutral-100 text-neutral-600'
const SORTS: [SortBy, string][] = [
  ['populer', 'Populer'],
  ['terbaru', 'Terbaru'],
  ['terlaris', 'Terlaris'],
]

/** Keeps `?produk=<slug>` in step with the open detail view, so it can be shared and Back closes it. */
function useDetailParam(bySlug: Map<string, ProductGroup>) {
  const [detailSlug, setDetailSlug] = useState<string | null>(null)
  useEffect(() => {
    const read = () => {
      const slug = new URLSearchParams(window.location.search).get('produk')
      setDetailSlug(slug && bySlug.has(slug) ? slug : null)
    }
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [bySlug])

  function open(slug: string) {
    window.history.pushState(null, '', `${window.location.pathname}?produk=${slug}`)
    setDetailSlug(slug)
  }
  function close() {
    window.history.replaceState(null, '', window.location.pathname)
    setDetailSlug(null)
  }
  return { detail: detailSlug ? (bySlug.get(detailSlug) ?? null) : null, open, close }
}

function ProductCard({
  product,
  index,
  inCart,
  onOpen,
  onPick,
}: {
  product: ProductGroup
  index: number
  inCart: number
  onOpen: () => void
  onPick: () => void
}) {
  const single = product.variants.length === 1 ? product.variants[0]! : null
  const compare = compareLabel(product)
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-white shadow-sm ${inCart > 0 ? 'ring-2 ring-[var(--sf-light)]' : 'ring-1 ring-neutral-100'}`}
    >
      <button type="button" onClick={onOpen} className="block w-full text-left">
        <div className="relative">
          <ProductThumb
            src={mediaUrl(product.imageKeys[0])}
            name={product.productName}
            priority={index < 4}
            sizes="(min-width: 448px) 224px, 50vw"
            className="aspect-square w-full text-4xl"
          />
          {inCart > 0 && (
            <span className="absolute top-2 right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--sf-primary)] px-2 text-xs font-bold text-[var(--sf-fg)] shadow">
              {inCart}
            </span>
          )}
        </div>
        <div className="space-y-1 p-2">
          <h2 className="line-clamp-2 min-h-[2.25rem] text-xs leading-snug text-neutral-800">
            {product.productName}
          </h2>
          {compare && <p className="pr-9 text-[11px] text-neutral-500 line-through">{compare}</p>}
          <p className="pr-9 text-[15px] leading-tight font-bold text-[var(--sf-primary)]">
            {priceLabel(product)}
          </p>
          <p className="pr-9 text-[11px] text-neutral-500">
            {single ? `Stok ${single.stockQty}` : `${product.variants.length} varian`}
          </p>
        </div>
      </button>
      <button
        type="button"
        onClick={() => (single ? addToCart(single, 1) : onPick())}
        disabled={single !== null && inCart >= single.stockQty}
        className="absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-full bg-[var(--sf-primary)] text-[var(--sf-fg)] shadow-md transition active:scale-90 disabled:opacity-40"
        aria-label={
          single ? `Tambah ${product.productName}` : `Pilih varian ${product.productName}`
        }
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  )
}

function SortBar({
  sortBy,
  priceAsc,
  onSort,
}: {
  sortBy: SortBy
  priceAsc: boolean
  onSort: (sortBy: SortBy) => void
}) {
  const priceActive = sortBy === 'harga'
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
        onClick={() => onSort('harga')}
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

function CategoryList({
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

export function Storefront({ rows }: { rows: StorefrontVariant[] }) {
  const products = useMemo(() => groupProducts(rows), [rows])
  const bySlug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products])
  const byVariant = useMemo(() => new Map(rows.map((row) => [row.variantId, row])), [rows])
  const categories = useMemo(() => groupByCategory(products), [products])

  const [tab, setTab] = useState<Tab>('produk')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState<SortBy>('populer')
  const [priceAsc, setPriceAsc] = useState(true)
  const [sheet, setSheet] = useState<ProductGroup | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const detail = useDetailParam(bySlug)
  const lines = useCart()

  // `?keranjang=1` (the header's cart link and the old /cart URL) opens the cart sheet.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('keranjang') !== '1') return
    queueMicrotask(() => setCartOpen(true))
    params.delete('keranjang')
    const query = params.toString()
    window.history.replaceState(null, '', window.location.pathname + (query ? `?${query}` : ''))
  }, [])

  const qtyByProduct = useMemo(() => {
    const totals = new Map<string, number>()
    for (const line of lines) {
      const productId = byVariant.get(line.variantId)?.productId
      if (productId) totals.set(productId, (totals.get(productId) ?? 0) + line.qty)
    }
    return totals
  }, [lines, byVariant])

  const visible = useMemo(() => {
    const list = activeCategory
      ? (categories.find(([category]) => category === activeCategory)?.[1] ?? [])
      : products
    return sortProducts(list, sortBy, priceAsc)
  }, [products, categories, activeCategory, sortBy, priceAsc])

  function sort(next: SortBy) {
    if (next === 'harga' && sortBy === 'harga') setPriceAsc((asc) => !asc)
    setSortBy(next)
  }

  function buy(product: ProductGroup) {
    const single = product.variants.length === 1 ? product.variants[0]! : null
    if (single) {
      addToCart(single, 1)
      detail.close()
    } else setSheet(product)
  }

  return (
    <div className="space-y-4 px-4 pt-0 pb-28">
      <div
        role="tablist"
        className="sticky top-0 z-10 -mx-4 flex border-b border-neutral-100 bg-neutral-50/95 px-4 backdrop-blur"
      >
        {(['produk', 'kategori'] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${tab === key ? 'border-[var(--sf-primary)] text-[var(--sf-primary)]' : 'border-transparent text-neutral-500'}`}
          >
            {key === 'produk' ? 'Produk' : 'Kategori'}
          </button>
        ))}
      </div>

      {tab === 'kategori' ? (
        <CategoryList
          categories={categories}
          onPick={(category) => {
            setActiveCategory(category)
            setTab('produk')
          }}
        />
      ) : (
        <>
          <SortBar sortBy={sortBy} priceAsc={priceAsc} onSort={sort} />
          {activeCategory && (
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[var(--sf-primary)] px-3 py-1 text-xs font-medium text-[var(--sf-fg)]">
                {activeCategory}
              </span>
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                className="text-xs text-neutral-600 underline"
              >
                Lihat semua
              </button>
            </div>
          )}
          {visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center">
              <PackageOpen className="mx-auto size-8 text-neutral-400" aria-hidden />
              <p className="mt-2 text-sm text-neutral-600">Produk sedang disiapkan.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {visible.map((product, index) => (
                <ProductCard
                  key={product.productId}
                  product={product}
                  index={index}
                  inCart={qtyByProduct.get(product.productId) ?? 0}
                  onOpen={() => detail.open(product.slug)}
                  onPick={() => setSheet(product)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <BottomBar lines={lines} onOpenCart={() => setCartOpen(true)} />

      {detail.detail && (
        <ProductDetailView
          product={detail.detail}
          onClose={detail.close}
          onBuy={() => buy(detail.detail!)}
        />
      )}
      {sheet && <VariantSheet product={sheet} lines={lines} onClose={() => setSheet(null)} />}
      {cartOpen && (
        <CartSheet lines={lines} byVariant={byVariant} onClose={() => setCartOpen(false)} />
      )}
    </div>
  )
}
