'use client'

import { ArrowLeft, ShoppingCart } from 'lucide-react'
import Link from 'next/link'
import { priceRangeLabel, totalStock, type ProductGroup } from './catalog'
import { PhotoCarousel } from './photo-carousel'
import { CTA } from './ui'
import { useDialog } from './use-dialog'

function DetailInfo({ product }: { product: ProductGroup }) {
  return (
    <div className="space-y-3 p-4">
      <p className="text-xl font-extrabold text-[var(--sf-primary)]">{priceRangeLabel(product)}</p>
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
  )
}

export function ProductDetailView({
  product,
  onClose,
  onBuy,
}: {
  product: ProductGroup
  onClose: () => void
  onBuy: () => void
}) {
  const ref = useDialog<HTMLDivElement>(onClose)
  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-black/50">
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={product.productName}
        className="relative flex h-full w-full max-w-md flex-col bg-white outline-none"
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
          <DetailInfo product={product} />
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
