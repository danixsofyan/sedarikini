'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { formatRupiah } from '@/lib/format'
import { cart } from './cart-store'
import { trackEvent } from './pixels'

type Variant = {
  id: string
  sku: string
  name: string
  price: number
  compareAtPrice: number | null
  stockQty: number
}

export function AddToCart({
  product,
  variants,
}: {
  product: { slug: string; name: string }
  variants: Variant[]
}) {
  const firstAvailable = variants.find((variant) => variant.stockQty > 0) ?? variants[0]
  const [variantId, setVariantId] = useState(firstAvailable?.id ?? '')
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const variant = variants.find((item) => item.id === variantId)

  useEffect(() => {
    if (!firstAvailable) return
    trackEvent('ViewContent', {
      content_ids: [firstAvailable.sku],
      content_name: product.name,
      content_type: 'product',
      value: firstAvailable.price,
      currency: 'IDR',
    })
  }, [firstAvailable, product.name])

  if (!variant) return <p className="text-ink/70">Produk belum bisa dipesan.</p>
  const soldOut = variant.stockQty <= 0

  function add() {
    if (!variant || soldOut) return
    const amount = Math.min(qty, variant.stockQty)
    cart.add({
      variantId: variant.id,
      sku: variant.sku,
      productSlug: product.slug,
      productName: product.name,
      variantName: variant.name,
      price: variant.price,
      qty: amount,
    })
    trackEvent('AddToCart', {
      content_ids: [variant.sku],
      content_name: product.name,
      content_type: 'product',
      value: variant.price * amount,
      currency: 'IDR',
    })
    setAdded(true)
  }

  return (
    <div className="space-y-4">
      <p className="text-2xl font-bold text-brand">
        {formatRupiah(variant.price)}
        {variant.compareAtPrice && (
          <span className="ml-3 text-base font-normal text-ink/70 line-through">
            {formatRupiah(variant.compareAtPrice)}
          </span>
        )}
      </p>
      {variants.length > 1 && (
        <fieldset>
          <legend className="text-sm font-medium">Pilih varian</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setVariantId(item.id)
                  setAdded(false)
                }}
                aria-pressed={item.id === variantId}
                className={`rounded-full px-4 py-2 text-sm ring-1 ${
                  item.id === variantId
                    ? 'bg-brand text-white ring-brand'
                    : 'bg-white ring-black/15'
                } ${item.stockQty <= 0 ? 'opacity-50' : ''}`}
              >
                {item.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <p className="text-sm text-ink/70">
        {soldOut ? 'Stok habis' : `Stok tersedia: ${variant.stockQty}`}
      </p>
      <div className="flex items-center gap-3">
        <label className="text-sm" htmlFor="qty">
          Jumlah
        </label>
        <input
          id="qty"
          type="number"
          min={1}
          max={Math.max(1, Math.min(99, variant.stockQty))}
          value={qty}
          onChange={(event) => setQty(Math.max(1, Number(event.target.value) || 1))}
          className="w-20 rounded-lg border border-black/15 px-3 py-2"
        />
        <button
          type="button"
          onClick={add}
          disabled={soldOut}
          className="rounded-full bg-brand px-6 py-3 font-semibold text-white disabled:opacity-50"
        >
          Tambah ke keranjang
        </button>
      </div>
      {added && (
        <p className="text-sm text-brand">
          Masuk keranjang.{' '}
          <Link href="/products?keranjang=1" className="font-semibold underline">
            Lihat keranjang
          </Link>
        </p>
      )}
    </div>
  )
}
