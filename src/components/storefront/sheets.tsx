'use client'

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState, type ReactNode } from 'react'
import { cart, cartTotal, type CartLine } from '@/components/site/cart-store'
import { formatRupiah } from '@/lib/format'
import {
  compareLabel,
  mediaUrl,
  priceRangeLabel,
  totalStock,
  type ProductGroup,
  type StorefrontVariant,
} from './catalog'
import { addToCart } from './add-to-cart'

export const CTA =
  'flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--sf-primary)] px-5 text-sm font-semibold text-[var(--sf-fg)] shadow-sm transition active:scale-[0.98] disabled:opacity-40'

/** Product photo, or a tile with the initial when the product has none. */
export function ProductThumb({
  src,
  name,
  className,
  sizes,
  priority = false,
}: {
  src: string | null
  name: string
  className: string
  sizes: string
  priority?: boolean
}) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-[var(--sf-light)] font-bold text-[var(--sf-primary)] ${className}`}
      >
        {name.charAt(0).toUpperCase()}
      </div>
    )
  }
  return (
    <div className={`relative overflow-hidden bg-neutral-100 ${className}`}>
      <Image src={src} alt={name} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  )
}

/** Dimmed backdrop with a bottom sheet capped to the storefront width. */
function Sheet({
  label,
  onClose,
  children,
  z = 'z-40',
}: {
  label: string
  onClose: () => void
  children: ReactNode
  z?: string
}) {
  return (
    <div className={`fixed inset-0 ${z} flex flex-col justify-end bg-black/50`} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="mx-auto flex max-h-[85vh] w-full max-w-md flex-col rounded-t-2xl bg-white"
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}

function Stepper({
  value,
  max,
  onChange,
  label,
  min = 1,
}: {
  value: number
  max: number
  onChange: (value: number) => void
  label: string
  min?: number
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Kurangi ${label}`}
        className="flex size-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 disabled:opacity-30"
      >
        <Minus className="size-3.5" aria-hidden />
      </button>
      <span className="w-6 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Tambah ${label}`}
        className="flex size-8 items-center justify-center rounded-full bg-[var(--sf-primary)] text-[var(--sf-fg)] shadow-sm disabled:opacity-30"
      >
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  )
}

export function VariantSheet({
  product,
  lines,
  onClose,
}: {
  product: ProductGroup
  lines: CartLine[]
  onClose: () => void
}) {
  const only = product.variants.length === 1 ? product.variants[0]! : null
  const [variantId, setVariantId] = useState(only?.variantId ?? null)
  const [qty, setQty] = useState(1)
  const selected = product.variants.find((variant) => variant.variantId === variantId) ?? null
  const inCart = selected ? (lines.find((l) => l.variantId === selected.variantId)?.qty ?? 0) : 0
  const room = selected ? Math.max(0, selected.stockQty - inCart) : 0
  const compare = compareLabel(product)

  return (
    <Sheet label={`Pilih varian ${product.productName}`} onClose={onClose} z="z-50">
      <div className="flex items-start gap-3 border-b border-neutral-100 p-4">
        <ProductThumb
          src={mediaUrl(product.imageKeys[0])}
          name={product.productName}
          sizes="80px"
          className="size-20 shrink-0 rounded-xl border border-neutral-200 text-2xl"
        />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-medium text-neutral-800">{product.productName}</p>
          {compare && <p className="text-xs text-neutral-500 line-through">{compare}</p>}
          <p className="text-xl font-extrabold text-[var(--sf-primary)]">
            {selected ? formatRupiah(selected.price) : priceRangeLabel(product)}
          </p>
          <p className="text-xs text-neutral-500">
            Stok: {selected ? selected.stockQty : totalStock(product)}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Tutup">
          <X className="size-5 text-neutral-500" aria-hidden />
        </button>
      </div>
      <div className="space-y-3 overflow-y-auto bg-neutral-50/60 p-3">
        {!only && (
          <fieldset>
            <legend className="text-sm font-semibold text-neutral-700">Variasi</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {product.variants.map((variant) => {
                const active = variant.variantId === variantId
                return (
                  <button
                    key={variant.variantId}
                    type="button"
                    disabled={variant.stockQty <= 0}
                    aria-pressed={active}
                    onClick={() => {
                      setVariantId(variant.variantId)
                      setQty(1)
                    }}
                    className={`rounded-xl border bg-white p-2 text-left transition disabled:opacity-40 ${active ? 'border-[var(--sf-primary)] ring-1 ring-[var(--sf-primary)]' : 'border-neutral-200'}`}
                  >
                    <span className="line-clamp-2 min-h-[2rem] text-xs font-medium text-neutral-800">
                      {variant.variantName}
                    </span>
                    <span className="mt-0.5 block text-[13px] font-bold text-[var(--sf-primary)]">
                      {formatRupiah(variant.price)}
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}
        {selected && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-neutral-800">
              Jumlah <span className="text-xs font-normal text-neutral-500">· stok {room}</span>
            </span>
            <Stepper
              value={qty}
              max={room}
              label={selected.variantName}
              onChange={(value) => setQty(Math.max(1, Math.min(room, value)))}
            />
          </div>
        )}
        <button
          type="button"
          disabled={!selected || room < 1}
          onClick={() => {
            if (!selected) return
            addToCart(selected, Math.min(qty, room))
            onClose()
          }}
          className={`${CTA} w-full`}
        >
          <ShoppingCart className="size-4" aria-hidden />
          {selected
            ? `Masukkan ke keranjang · ${formatRupiah(selected.price * qty)}`
            : 'Pilih varian dulu'}
        </button>
      </div>
    </Sheet>
  )
}

export function CartSheet({
  lines,
  byVariant,
  onClose,
}: {
  lines: CartLine[]
  byVariant: Map<string, StorefrontVariant>
  onClose: () => void
}) {
  const count = lines.reduce((sum, line) => sum + line.qty, 0)
  return (
    <Sheet label="Keranjang" onClose={onClose}>
      <div className="flex items-center justify-between border-b border-neutral-100 p-4">
        <h2 className="text-base font-bold">Keranjang ({count})</h2>
        <button type="button" onClick={onClose} aria-label="Tutup">
          <X className="size-5 text-neutral-500" aria-hidden />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {lines.length === 0 ? (
          <p className="py-10 text-center text-sm text-neutral-500">
            <ShoppingCart className="mx-auto mb-2 size-8 opacity-40" aria-hidden />
            Keranjang masih kosong.
          </p>
        ) : (
          <ul className="space-y-4">
            {lines.map((line) => {
              const variant = byVariant.get(line.variantId)
              const max = variant?.stockQty ?? line.qty
              return (
                <li key={line.variantId} className="flex gap-3">
                  <ProductThumb
                    src={mediaUrl(variant?.imageKeys[0])}
                    name={line.productName}
                    sizes="64px"
                    className="size-16 shrink-0 rounded-lg text-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium text-neutral-800">
                      {line.productName}
                    </p>
                    <p className="text-xs text-neutral-500">{line.variantName}</p>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-sm font-bold text-[var(--sf-primary)]">
                        {formatRupiah(line.price * line.qty)}
                      </span>
                      <div className="flex items-center gap-2.5">
                        <Stepper
                          value={line.qty}
                          max={max}
                          min={0}
                          label={line.productName}
                          onChange={(value) => cart.setQty(line.variantId, Math.min(max, value))}
                        />
                        <button
                          type="button"
                          onClick={() => cart.setQty(line.variantId, 0)}
                          aria-label={`Hapus ${line.productName}`}
                          className="text-neutral-400 transition hover:text-red-700"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <div className="border-t border-neutral-100 p-4">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-neutral-600">Subtotal</span>
          <span className="text-base font-bold text-[var(--sf-primary)]">
            {formatRupiah(cartTotal(lines))}
          </span>
        </div>
        {lines.length > 0 ? (
          <Link href="/checkout" className={`${CTA} w-full`}>
            Lanjut bayar
          </Link>
        ) : (
          <button type="button" disabled className={`${CTA} w-full`}>
            Lanjut bayar
          </button>
        )}
      </div>
    </Sheet>
  )
}

/** Sticky bar: cart button, subtotal, and Checkout, like the Pebisnice storefront. */
export function BottomBar({ lines, onOpenCart }: { lines: CartLine[]; onOpenCart: () => void }) {
  const count = lines.reduce((sum, line) => sum + line.qty, 0)
  return (
    <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-neutral-200 bg-white/95 p-3 backdrop-blur">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenCart}
          aria-label="Lihat keranjang"
          className="relative flex size-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-700"
        >
          <ShoppingCart className="size-5" aria-hidden />
          {count > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--sf-primary)] px-1 text-[11px] font-bold text-[var(--sf-fg)]">
              {count}
            </span>
          )}
        </button>
        <button type="button" onClick={onOpenCart} className="min-w-0 flex-1 text-left">
          <span className="block text-[11px] text-neutral-600">Subtotal</span>
          <span className="block text-base font-bold text-[var(--sf-primary)] tabular-nums">
            {formatRupiah(cartTotal(lines))}
          </span>
        </button>
        {count > 0 ? (
          <Link href="/checkout" className={CTA}>
            Lanjut bayar · {count}
          </Link>
        ) : (
          <button type="button" disabled className={CTA}>
            Lanjut bayar · 0
          </button>
        )}
      </div>
    </div>
  )
}

export function PhotoCarousel({ product }: { product: ProductGroup }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [index, setIndex] = useState(0)
  const keys = product.imageKeys
  if (keys.length === 0) {
    return (
      <ProductThumb
        src={null}
        name={product.productName}
        sizes="448px"
        className="aspect-square w-full text-5xl"
      />
    )
  }
  const go = (next: number) =>
    ref.current?.scrollTo({ left: next * ref.current.clientWidth, behavior: 'smooth' })
  return (
    <div className="relative">
      <div
        ref={ref}
        className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden"
        onScroll={(event) => {
          const el = event.currentTarget
          if (el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth))
        }}
      >
        {keys.map((key, i) => (
          <div key={key} className="relative aspect-square w-full shrink-0 snap-center">
            <Image
              src={`/media/${key}`}
              alt={`${product.productName} ${i + 1}`}
              fill
              sizes="(min-width: 448px) 448px, 100vw"
              priority={i === 0}
              className="object-cover"
            />
          </div>
        ))}
      </div>
      {keys.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Foto sebelumnya"
            onClick={() => go(Math.max(0, index - 1))}
            disabled={index <= 0}
            className="absolute top-1/2 left-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white disabled:opacity-30"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Foto berikutnya"
            onClick={() => go(Math.min(keys.length - 1, index + 1))}
            disabled={index >= keys.length - 1}
            className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white disabled:opacity-30"
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <span className="absolute top-3 right-3 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white">
            {index + 1}/{keys.length}
          </span>
        </>
      )}
    </div>
  )
}

/** Full-screen product view opened from a card: photos, price, summary, and a sticky Beli bar. */
export function ProductDetailView({
  product,
  onClose,
  onBuy,
}: {
  product: ProductGroup
  onClose: () => void
  onBuy: () => void
}) {
  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-black/50">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.productName}
        className="relative flex h-full w-full max-w-md flex-col bg-white"
      >
        <div className="flex-1 overflow-y-auto pb-24">
          <PhotoCarousel product={product} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Kembali"
            className="absolute top-3 left-3 flex size-9 items-center justify-center rounded-full bg-black/40 text-white"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </button>
          <div className="space-y-3 p-4">
            <p className="text-xl font-extrabold text-[var(--sf-primary)]">
              {priceRangeLabel(product)}
            </p>
            <h2 className="text-base font-semibold text-neutral-900">{product.productName}</h2>
            <p className="text-xs text-neutral-500">
              Stok: {totalStock(product)}
              {product.variants.length > 1 ? ` · ${product.variants.length} varian` : ''}
            </p>
            {product.summary && (
              <div className="border-t border-neutral-100 pt-3">
                <h3 className="mb-1 text-sm font-semibold text-neutral-700">Deskripsi</h3>
                <p className="text-sm leading-relaxed whitespace-pre-line text-neutral-600">
                  {product.summary}
                </p>
              </div>
            )}
            <Link
              href={`/products/${product.slug}`}
              className="inline-block text-sm font-semibold text-[var(--sf-primary)] underline"
            >
              Lihat detail lengkap
            </Link>
          </div>
        </div>
        <div className="sticky bottom-0 flex gap-2 border-t border-neutral-200 bg-white p-3">
          <button
            type="button"
            onClick={onClose}
            className="flex h-12 items-center justify-center rounded-xl border border-neutral-300 px-4 text-sm font-medium"
          >
            Kembali
          </button>
          <button type="button" onClick={onBuy} className={`${CTA} flex-1`}>
            <ShoppingCart className="size-4" aria-hidden />
            {product.variants.length > 1 ? 'Beli · pilih varian' : 'Masukkan ke keranjang'}
          </button>
        </div>
      </div>
    </div>
  )
}
