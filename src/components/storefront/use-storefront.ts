'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CartLine } from '@/components/site/cart-store'
import { useCart } from '@/components/site/cart-store'
import { addToCart } from './add-to-cart'
import {
  groupByCategory,
  groupProducts,
  singleVariant,
  sortProducts,
  type ProductGroup,
  type SortBy,
  type StorefrontVariant,
} from './catalog'
import { setSearch, useSearch } from './search-params'

function useDetailParam(params: URLSearchParams, bySlug: Map<string, ProductGroup>) {
  const pushed = useRef(false)
  useEffect(() => {
    const reset = () => {
      pushed.current = false
    }
    window.addEventListener('popstate', reset)
    return () => window.removeEventListener('popstate', reset)
  }, [])
  const slug = params.get('product')

  function open(next: string) {
    setSearch({ product: next }, 'push')
    pushed.current = true
  }
  function close() {
    if (!pushed.current) return setSearch({ product: null }, 'replace')
    pushed.current = false
    window.history.back()
  }
  return { detail: slug ? (bySlug.get(slug) ?? null) : null, open, close }
}

export type Tab = 'products' | 'categories'

function useTabParams(params: URLSearchParams, categories: [string, ProductGroup[]][]) {
  const tab: Tab = params.get('tab') === 'categories' ? 'categories' : 'products'
  const requested = params.get('category')?.toLowerCase()
  const activeCategory = categories.find(([name]) => name.toLowerCase() === requested)?.[0] ?? null
  return {
    tab,
    setTab: (next: Tab) => setSearch({ tab: next === 'products' ? null : next }, 'replace'),
    activeCategory,
    setActiveCategory: (name: string | null) => setSearch({ category: name, tab: null }, 'replace'),
  }
}

function useCartParam(open: () => void) {
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('cart') !== '1') return
    queueMicrotask(open)
    setSearch({ cart: null }, 'replace')
  }, [open])
}

function useCatalog(rows: StorefrontVariant[]) {
  return useMemo(() => {
    const products = groupProducts(rows)
    return {
      products,
      bySlug: new Map(products.map((p) => [p.slug, p])),
      byVariant: new Map(rows.map((row) => [row.variantId, row])),
      categories: groupByCategory(products),
    }
  }, [rows])
}

function useQtyByProduct(lines: CartLine[], byVariant: Map<string, StorefrontVariant>) {
  return useMemo(() => {
    const totals = new Map<string, number>()
    for (const line of lines) {
      const productId = byVariant.get(line.variantId)?.productId
      if (productId) totals.set(productId, (totals.get(productId) ?? 0) + line.qty)
    }
    return totals
  }, [lines, byVariant])
}

export function useStorefront(rows: StorefrontVariant[]) {
  const { products, bySlug, byVariant, categories } = useCatalog(rows)
  const [sortBy, setSortBy] = useState<SortBy>('popular')
  const [priceAsc, setPriceAsc] = useState(true)
  const [sheet, setSheet] = useState<ProductGroup | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const params = useSearch()
  const tabs = useTabParams(params, categories)
  const detail = useDetailParam(params, bySlug)
  const lines = useCart()
  useCartParam(useCallback(() => setCartOpen(true), []))
  const qtyByProduct = useQtyByProduct(lines, byVariant)

  const { activeCategory } = tabs
  const visible = useMemo(() => {
    const list = activeCategory
      ? (categories.find(([category]) => category === activeCategory)?.[1] ?? [])
      : products
    return sortProducts(list, sortBy, priceAsc)
  }, [products, categories, activeCategory, sortBy, priceAsc])

  function sort(next: SortBy) {
    if (next === 'price' && sortBy === 'price') setPriceAsc((asc) => !asc)
    setSortBy(next)
  }

  function buy(product: ProductGroup) {
    const single = singleVariant(product)
    if (!single) return setSheet(product)
    addToCart(single, 1)
    detail.close()
  }

  return {
    byVariant,
    categories,
    lines,
    qtyByProduct,
    visible,
    detail,
    ...tabs,
    sortBy,
    priceAsc,
    sort,
    buy,
    sheet,
    setSheet,
    cartOpen,
    setCartOpen,
  }
}
