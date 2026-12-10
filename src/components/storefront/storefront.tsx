'use client'

import { PackageOpen } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { BottomBar } from './bottom-bar'
import type { StorefrontVariant } from './catalog'
import { CartSheet, ProductDetailView, VariantSheet } from './lazy-sheets'
import { StoreProductCard } from './product-card'
import { CategoryList, SortBar } from './sort-bar'
import { useStorefront, type Tab } from './use-storefront'

type StorefrontState = ReturnType<typeof useStorefront>

const TABS: [Tab, string][] = [
  ['products', 'Produk'],
  ['categories', 'Kategori'],
]

function TabBar({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const index = TABS.findIndex(([key]) => key === tab)
    const [next] = TABS[(index + step + TABS.length) % TABS.length]!
    onChange(next)
    document.getElementById(`tab-${next}`)?.focus()
  }
  return (
    <div
      role="tablist"
      aria-label="Tampilan toko"
      onKeyDown={onKeyDown}
      className="sticky top-0 z-10 -mx-4 flex border-b border-neutral-100 bg-neutral-50/95 px-4 backdrop-blur"
    >
      {TABS.map(([key, label]) => (
        <button
          key={key}
          id={`tab-${key}`}
          type="button"
          role="tab"
          aria-selected={tab === key}
          aria-controls={`panel-${key}`}
          tabIndex={tab === key ? 0 : -1}
          onClick={() => onChange(key)}
          className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${tab === key ? 'border-[var(--sf-primary)] text-[var(--sf-primary)]' : 'border-transparent text-neutral-500'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function ActiveCategory({ name, onClear }: { name: string; onClear: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="rounded-full bg-[var(--sf-primary)] px-3 py-1 text-xs font-medium text-[var(--sf-fg)]">
        {name}
      </span>
      <button type="button" onClick={onClear} className="text-xs text-neutral-600 underline">
        Lihat semua
      </button>
    </div>
  )
}

function ProductGrid({ state }: { state: StorefrontState }) {
  if (state.visible.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center">
        <PackageOpen className="mx-auto size-8 text-neutral-400" aria-hidden />
        <p className="mt-2 text-sm text-neutral-600">Produk sedang disiapkan.</p>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-2 gap-2">
      {state.visible.map((product, index) => (
        <StoreProductCard
          key={product.productId}
          product={product}
          index={index}
          inCart={state.qtyByProduct.get(product.productId) ?? 0}
          onOpen={() => state.detail.open(product.slug)}
          onPick={() => state.setSheet(product)}
        />
      ))}
    </div>
  )
}

function ProductsPanel({ state }: { state: StorefrontState }) {
  return (
    <>
      <SortBar sortBy={state.sortBy} priceAsc={state.priceAsc} onSort={state.sort} />
      {state.activeCategory && (
        <ActiveCategory name={state.activeCategory} onClear={() => state.setActiveCategory(null)} />
      )}
      <ProductGrid state={state} />
    </>
  )
}

function Overlays({ state }: { state: StorefrontState }) {
  const product = state.detail.detail
  return (
    <>
      {product && (
        <ProductDetailView
          product={product}
          onClose={state.detail.close}
          onBuy={() => state.buy(product)}
        />
      )}
      {state.sheet && (
        <VariantSheet
          product={state.sheet}
          lines={state.lines}
          onClose={() => state.setSheet(null)}
        />
      )}
      {state.cartOpen && (
        <CartSheet
          lines={state.lines}
          byVariant={state.byVariant}
          onClose={() => state.setCartOpen(false)}
        />
      )}
    </>
  )
}

export function Storefront({ rows }: { rows: StorefrontVariant[] }) {
  const state = useStorefront(rows)
  return (
    <div className="space-y-4 px-4 pt-0 pb-4">
      <TabBar tab={state.tab} onChange={state.setTab} />
      <div
        role="tabpanel"
        id={`panel-${state.tab}`}
        aria-labelledby={`tab-${state.tab}`}
        className="space-y-4"
      >
        {state.tab === 'categories' ? (
          <CategoryList categories={state.categories} onPick={state.setActiveCategory} />
        ) : (
          <ProductsPanel state={state} />
        )}
      </div>
      <BottomBar lines={state.lines} onOpenCart={() => state.setCartOpen(true)} />
      <Overlays state={state} />
    </div>
  )
}
