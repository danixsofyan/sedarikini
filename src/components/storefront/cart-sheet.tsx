'use client'

import { ShoppingCart, Trash2, X } from 'lucide-react'
import Link from 'next/link'
import { cart, cartTotal, type CartLine } from '@/components/site/cart-store'
import { formatRupiah } from '@/lib/format'
import { mediaUrl, type StorefrontVariant } from './catalog'
import { CTA, ProductThumb, Sheet, Stepper } from './ui'

function CartLineItem({
  line,
  variant,
}: {
  line: CartLine
  variant: StorefrontVariant | undefined
}) {
  const max = variant?.stockQty ?? line.qty
  return (
    <li className="flex gap-3">
      <ProductThumb
        src={mediaUrl(variant?.imageKeys[0])}
        name={line.productName}
        sizes="64px"
        className="size-16 shrink-0 rounded-lg text-lg"
      />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-medium text-neutral-800">{line.productName}</p>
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
}

function CartFooter({ lines }: { lines: CartLine[] }) {
  return (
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
            {lines.map((line) => (
              <CartLineItem
                key={line.variantId}
                line={line}
                variant={byVariant.get(line.variantId)}
              />
            ))}
          </ul>
        )}
      </div>
      <CartFooter lines={lines} />
    </Sheet>
  )
}
