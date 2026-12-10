'use client'

import Link from 'next/link'
import { useCart } from './cart-store'

export function CartCount() {
  const lines = useCart()
  const count = lines.reduce((sum, line) => sum + line.qty, 0)
  return (
    <Link
      href="/products?keranjang=1"
      className="rounded-full bg-lime px-4 py-2 text-sm font-semibold text-brand"
    >
      Keranjang{count > 0 ? ` (${count})` : ''}
    </Link>
  )
}
