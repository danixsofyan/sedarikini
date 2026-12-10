'use client'

import { Plus } from 'lucide-react'
import { addToCart } from './add-to-cart'
import { compareLabel, mediaUrl, priceLabel, type ProductGroup } from './catalog'
import { ProductThumb } from './ui'

function CardBody({
  product,
  index,
  inCart,
}: {
  product: ProductGroup
  index: number
  inCart: number
}) {
  const single = product.variants.length === 1 ? product.variants[0]! : null
  const compare = compareLabel(product)
  return (
    <>
      <div className="relative">
        <ProductThumb
          src={mediaUrl(product.imageKeys[0])}
          name={product.productName}
          priority={index < 4}
          sizes="(min-width: 448px) 224px, 50vw"
          className="aspect-square w-full text-4xl"
        />
        {inCart > 0 && (
          <span className="absolute top-2 right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--sf-primary)] px-2 text-xs font-bold text-[var(--sf-fg)] shadow">
            {inCart}
          </span>
        )}
      </div>
      <div className="space-y-1 p-2">
        <h2 className="line-clamp-2 min-h-[2.25rem] text-xs leading-snug text-neutral-800">
          {product.productName}
        </h2>
        {compare && <p className="pr-9 text-[11px] text-neutral-500 line-through">{compare}</p>}
        <p className="pr-9 text-[15px] leading-tight font-bold text-[var(--sf-primary)]">
          {priceLabel(product)}
        </p>
        <p className="pr-9 text-[11px] text-neutral-500">
          {single ? `Stok ${single.stockQty}` : `${product.variants.length} varian`}
        </p>
      </div>
    </>
  )
}

export function ProductCard({
  product,
  index,
  inCart,
  onOpen,
  onPick,
}: {
  product: ProductGroup
  index: number
  inCart: number
  onOpen: () => void
  onPick: () => void
}) {
  const single = product.variants.length === 1 ? product.variants[0]! : null
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-white shadow-sm ${inCart > 0 ? 'ring-2 ring-[var(--sf-light)]' : 'ring-1 ring-neutral-100'}`}
    >
      <button type="button" onClick={onOpen} className="block w-full text-left">
        <CardBody product={product} index={index} inCart={inCart} />
      </button>
      <button
        type="button"
        onClick={() => (single ? addToCart(single, 1) : onPick())}
        disabled={single !== null && inCart >= single.stockQty}
        className="absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-full bg-[var(--sf-primary)] text-[var(--sf-fg)] shadow-md transition active:scale-90 disabled:opacity-40"
        aria-label={
          single ? `Tambah ${product.productName}` : `Pilih varian ${product.productName}`
        }
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  )
}
