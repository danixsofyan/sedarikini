'use client'

import { ShoppingCart } from 'lucide-react'
import Link from 'next/link'
import { cartTotal, type CartLine } from '@/components/site/cart-store'
import { formatRupiah } from '@/lib/format'
import { CTA } from './ui'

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
