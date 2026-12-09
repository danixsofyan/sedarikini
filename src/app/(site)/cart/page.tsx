import type { Metadata } from 'next'
import { CartView } from '@/components/site/cart-view'

export const metadata: Metadata = { title: 'Keranjang', robots: { index: false } }

export default function CartPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Keranjang</h1>
      <CartView />
    </div>
  )
}
