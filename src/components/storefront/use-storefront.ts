'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CartLine } from '@/components/site/cart-store'
import { useCart } from '@/components/site/cart-store'
import { addToCart } from './add-to-cart'
import {
  groupByCategory,
  groupProducts,
  sortProducts,
  type ProductGroup,
  type SortBy,
  type StorefrontVariant,
} from './catalog'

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

function useCartParam(open: () => void) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('keranjang') !== '1') return
    queueMicrotask(open)
    params.delete('keranjang')
    const query = params.toString()
    window.history.replaceState(null, '', window.location.pathname + (query ? `?${query}` : ''))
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
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState<SortBy>('populer')
  const [priceAsc, setPriceAsc] = useState(true)
  const [sheet, setSheet] = useState<ProductGroup | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const detail = useDetailParam(bySlug)
  const lines = useCart()
  useCartParam(useCallback(() => setCartOpen(true), []))
  const qtyByProduct = useQtyByProduct(lines, byVariant)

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
    activeCategory,
    setActiveCategory,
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
