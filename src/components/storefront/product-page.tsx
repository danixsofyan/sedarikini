'use client'

import { ArrowLeft, ShoppingCart } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState, type ReactNode } from 'react'
import { useCart } from '@/components/site/cart-store'
import { addToCart } from './add-to-cart'
import {
  compareLabel,
  priceRangeLabel,
  totalStock,
  type ProductGroup,
  type StorefrontVariant,
} from './catalog'
import { CartSheet, VariantSheet } from './lazy-sheets'
import { PhotoCarousel } from './photo-carousel'
import { CTA } from './ui'

const ROUND_BUTTON =
  'absolute top-3 flex size-9 items-center justify-center rounded-full bg-black/40 text-white'

function buyLabel(product: ProductGroup, stock: number) {
  if (stock < 1) return 'Stok habis'
  return product.variants.length > 1 ? 'Beli · pilih varian' : 'Masukkan ke keranjang'
}

function TopButtons({ count, onOpenCart }: { count: number; onOpenCart: () => void }) {
  return (
    <>
      <Link
        href="/products"
        aria-label="Kembali ke semua produk"
        className={`${ROUND_BUTTON} left-3`}
      >
        <ArrowLeft className="size-5" aria-hidden />
      </Link>
      <button
        type="button"
        onClick={onOpenCart}
        aria-label={`Keranjang (${count})`}
        className={`${ROUND_BUTTON} left-14`}
      >
        <ShoppingCart className="size-4" aria-hidden />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 rounded-full bg-[var(--sf-light)] px-1.5 text-[10px] font-bold text-[var(--sf-primary)]">
            {count}
          </span>
        )}
      </button>
    </>
  )
}

function BuyBar({
  label,
  disabled,
  onBuy,
}: {
  label: string
  disabled: boolean
  onBuy: () => void
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-md gap-2 border-t border-neutral-200 bg-white p-3">
      <Link
        href="/products"
        className="flex h-12 items-center justify-center rounded-xl border border-neutral-300 px-4 text-sm font-medium"
      >
        Produk lain
      </Link>
      <button type="button" onClick={onBuy} disabled={disabled} className={`${CTA} flex-1`}>
        <ShoppingCart className="size-4" aria-hidden />
        {label}
      </button>
    </div>
  )
}

function ProductSummary({ product, stock }: { product: ProductGroup; stock: number }) {
  const compare = compareLabel(product)
  return (
    <>
      {compare && <p className="text-xs text-neutral-500 line-through">{compare}</p>}
      <p className="text-xl font-extrabold text-[var(--sf-primary)]">{priceRangeLabel(product)}</p>
      <h1 className="text-base font-semibold text-neutral-900">{product.productName}</h1>
      <p className="text-xs text-neutral-500">
        {stock > 0 ? `Stok: ${stock}` : 'Stok habis'}
        {product.variants.length > 1 ? ` · ${product.variants.length} varian` : ''}
      </p>
    </>
  )
}

export function ProductPageView({
  product,
  rows,
  children,
}: {
  product: ProductGroup
  rows: StorefrontVariant[]
  children: ReactNode
}) {
  const lines = useCart()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const byVariant = useMemo(
    () => new Map([...rows, ...product.variants].map((row) => [row.variantId, row])),
    [rows, product]
  )
  const count = lines.reduce((sum, line) => sum + line.qty, 0)
  const stock = totalStock(product)

  function buy() {
    const single = product.variants.length === 1 ? product.variants[0]! : null
    if (!single) return setSheetOpen(true)
    addToCart(single, 1)
    setCartOpen(true)
  }

  return (
    <article className="relative pb-24">
      <PhotoCarousel product={product} />
      <TopButtons count={count} onOpenCart={() => setCartOpen(true)} />
      <div className="space-y-3 p-4">
        <ProductSummary product={product} stock={stock} />
        {children}
      </div>
      <BuyBar label={buyLabel(product, stock)} disabled={stock < 1} onBuy={buy} />
      {sheetOpen && (
        <VariantSheet product={product} lines={lines} onClose={() => setSheetOpen(false)} />
      )}
      {cartOpen && (
        <CartSheet lines={lines} byVariant={byVariant} onClose={() => setCartOpen(false)} />
      )}
    </article>
  )
}
