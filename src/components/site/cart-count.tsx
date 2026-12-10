'use client'

import { ShoppingBag } from 'lucide-react'
import Link from 'next/link'
import { cartCount, useCart } from './cart-store'

export function CartCount() {
  const lines = useCart()
  const count = cartCount(lines)
  return (
    <Link
      href="/products?cart=1"
      aria-label={count > 0 ? `Keranjang, ${count} barang` : 'Keranjang'}
      className="relative flex size-9 items-center justify-center rounded-full hover:bg-white/10"
    >
      <ShoppingBag className="size-5" aria-hidden />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-lime px-1 text-[10px] font-bold text-brand">
          {count}
        </span>
      )}
    </Link>
  )
}
