'use client'

import { ShoppingCart } from 'lucide-react'
import { cartCount, cartTotal, type CartLine } from '@/components/site/cart-store'
import { formatRupiah } from '@/lib/format'
import { BOTTOM_BAR, CheckoutLink } from './ui'

export function BottomBar({ lines, onOpenCart }: { lines: CartLine[]; onOpenCart: () => void }) {
  const count = cartCount(lines)
  return (
    <div className={`${BOTTOM_BAR} bottom-16`}>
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
        <CheckoutLink count={count}>Lanjut bayar · {count}</CheckoutLink>
      </div>
    </div>
  )
}
