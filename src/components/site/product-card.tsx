import Image from 'next/image'
import Link from 'next/link'
import { formatRupiah } from '@/lib/format'
import { mediaUrl } from '@/lib/media-url'

export type ProductSummary = {
  slug: string
  name: string
  summary: string | null
  minPrice: number
  maxCompareAtPrice: number | null
  totalStock: number
  imageKey: string | null
  soldCount: number
}

export function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/5 transition hover:shadow-lg"
    >
      <div className="relative aspect-square bg-brand/5">
        {product.imageKey ? (
          <Image
            src={mediaUrl(product.imageKey)}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition motion-safe:group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink/70">
            Foto menyusul
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="line-clamp-3 text-sm font-semibold sm:text-base">{product.name}</h3>
        {product.summary && <p className="line-clamp-2 text-sm text-ink/70">{product.summary}</p>}
        <p className="mt-auto pt-2 font-semibold text-brand">
          {product.minPrice > 0 ? `Mulai ${formatRupiah(product.minPrice)}` : 'Lihat detail'}
          {product.maxCompareAtPrice ? (
            <span className="ml-2 text-sm font-normal text-ink/70 line-through">
              {formatRupiah(product.maxCompareAtPrice)}
            </span>
          ) : null}
        </p>
        {product.soldCount > 0 && (
          <p className="text-xs text-ink/70">{product.soldCount.toLocaleString('id-ID')} terjual</p>
        )}
        {product.totalStock === 0 && <p className="text-xs text-red-700">Stok habis</p>}
      </div>
    </Link>
  )
}
