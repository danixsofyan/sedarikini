'use client'

import { ShoppingCart, X } from 'lucide-react'
import { useState } from 'react'
import type { CartLine } from '@/components/site/cart-store'
import { formatRupiah } from '@/lib/format'
import { mediaUrl } from '@/lib/media-url'
import { addToCart } from './add-to-cart'
import {
  compareLabel,
  priceRangeLabel,
  singleVariant,
  totalStock,
  type ProductGroup,
  type StorefrontVariant,
} from './catalog'
import { CTA, ProductThumb, Sheet, Stepper } from './ui'

function VariantHeader({
  product,
  selected,
  onClose,
}: {
  product: ProductGroup
  selected: StorefrontVariant | null
  onClose: () => void
}) {
  const compare = compareLabel(product)
  return (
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
  )
}

function VariantPicker({
  variants,
  variantId,
  onPick,
}: {
  variants: StorefrontVariant[]
  variantId: string | null
  onPick: (variantId: string) => void
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-neutral-700">Variasi</legend>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {variants.map((variant) => {
          const active = variant.variantId === variantId
          return (
            <button
              key={variant.variantId}
              type="button"
              disabled={variant.stockQty <= 0}
              aria-pressed={active}
              onClick={() => onPick(variant.variantId)}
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
  )
}

function QtyRow({
  qty,
  room,
  label,
  onChange,
}: {
  qty: number
  room: number
  label: string
  onChange: (value: number) => void
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium text-neutral-800">
        Jumlah <span className="text-xs font-normal text-neutral-500">· stok {room}</span>
      </span>
      <Stepper value={qty} max={room} label={label} onChange={onChange} />
    </div>
  )
}

function AddButton({
  selected,
  qty,
  disabled,
  onAdd,
}: {
  selected: StorefrontVariant | null
  qty: number
  disabled: boolean
  onAdd: () => void
}) {
  return (
    <button type="button" disabled={disabled} onClick={onAdd} className={`${CTA} w-full`}>
      <ShoppingCart className="size-4" aria-hidden />
      {selected
        ? `Masukkan ke keranjang · ${formatRupiah(selected.price * qty)}`
        : 'Pilih varian dulu'}
    </button>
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
  const only = singleVariant(product)
  const [variantId, setVariantId] = useState(only?.variantId ?? null)
  const [qty, setQty] = useState(1)
  const selected = product.variants.find((variant) => variant.variantId === variantId) ?? null
  const inCart = lines.find((line) => line.variantId === selected?.variantId)?.qty ?? 0
  const room = selected ? Math.max(0, selected.stockQty - inCart) : 0

  function confirm() {
    if (!selected) return
    addToCart(selected, Math.min(qty, room))
    onClose()
  }

  return (
    <Sheet label={`Pilih varian ${product.productName}`} onClose={onClose} z="z-50">
      <VariantHeader product={product} selected={selected} onClose={onClose} />
      <div className="space-y-3 overflow-y-auto bg-neutral-50/60 p-3">
        {!only && (
          <VariantPicker
            variants={product.variants}
            variantId={variantId}
            onPick={(id) => {
              setVariantId(id)
              setQty(1)
            }}
          />
        )}
        {selected && (
          <QtyRow
            qty={qty}
            room={room}
            label={selected.variantName}
            onChange={(value) => setQty(Math.max(1, Math.min(room, value)))}
          />
        )}
        <AddButton selected={selected} qty={qty} disabled={!selected || room < 1} onAdd={confirm} />
      </div>
    </Sheet>
  )
}
