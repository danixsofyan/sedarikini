'use client'

import Link from 'next/link'
import { formatRupiah } from '@/lib/format'
import { cart, cartTotal, useCart } from './cart-store'

export function CartView() {
  const lines = useCart()
  if (lines.length === 0) {
    return (
      <p className="mt-6 text-ink/70">
        Keranjang masih kosong.{' '}
        <Link href="/products" className="font-semibold text-brand underline">
          Lihat produk
        </Link>
      </p>
    )
  }
  return (
    <div className="mt-6 space-y-4">
      <ul className="divide-y divide-black/10 rounded-2xl bg-white ring-1 ring-black/5">
        {lines.map((line) => (
          <li key={line.variantId} className="flex flex-wrap items-center gap-4 p-4">
            <div className="flex-1">
              <Link
                href={`/products/${line.productSlug}`}
                className="font-semibold hover:underline"
              >
                {line.productName}
              </Link>
              <p className="text-sm text-ink/70">
                {line.variantName} · {formatRupiah(line.price)}
              </p>
            </div>
            <label className="sr-only" htmlFor={`qty-${line.variantId}`}>
              Jumlah {line.productName}
            </label>
            <input
              id={`qty-${line.variantId}`}
              type="number"
              min={0}
              max={99}
              value={line.qty}
              onChange={(event) => cart.setQty(line.variantId, Number(event.target.value) || 0)}
              className="w-20 rounded-lg border border-black/15 px-3 py-2"
            />
            <button
              type="button"
              onClick={() => cart.setQty(line.variantId, 0)}
              className="text-sm text-red-700 underline"
            >
              Hapus
            </button>
          </li>
        ))}
      </ul>
      <p className="text-right text-lg">
        Subtotal <span className="font-bold">{formatRupiah(cartTotal(lines))}</span>
      </p>
      <p className="text-right text-sm text-ink/70">Ongkos kirim dihitung di halaman berikutnya.</p>
      <div className="text-right">
        <Link
          href="/checkout"
          className="inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white"
        >
          Lanjut ke pembayaran
        </Link>
      </div>
    </div>
  )
}
