import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm } from '@/components/admin/action-form'
import { ImageUploadForm } from '@/components/admin/panel/image-upload-form'
import { ProductForm } from '@/components/admin/product-form'
import { uuid } from '@/core/validators/common'
import { formatDateTime } from '@/lib/format'
import { can } from '@/server/auth/permissions'
import { requireUser } from '@/server/auth/session'
import { getProductForEdit, stockHistory } from '@/server/services/catalog.service'
import {
  adjustStockAction,
  deleteProductAction,
  removeProductImageAction,
  uploadProductImageAction,
} from '../../../content-actions'

type Product = NonNullable<Awaited<ReturnType<typeof getProductForEdit>>>
type Variant = Product['variants'][number]
type Movement = Awaited<ReturnType<typeof stockHistory>>[number]

async function ProductHeader({ product }: { product: Product }) {
  const t = await getTranslations('products')
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <Link href="/admin/products" className="text-sm text-primary underline">
          {t('back')}
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{product.name}</h1>
      </div>
      {product.status === 'active' && (
        <Link
          href={`/products/${product.slug}`}
          className="text-sm text-primary underline"
          target="_blank"
        >
          {t('viewInStore')}
        </Link>
      )}
    </div>
  )
}

async function ImagesSection({ product }: { product: Product }) {
  const t = await getTranslations('products')
  const tc = await getTranslations('common')
  return (
    <section>
      <h2 className="text-lg font-semibold">{t('images')}</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {product.images.map((image) => (
          <div key={image.id} className="rounded-xl border border-border bg-card p-2 shadow-sm">
            <div className="relative aspect-square overflow-hidden rounded-lg">
              <Image
                src={`/media/${image.storageKey}`}
                alt={image.alt ?? ''}
                fill
                sizes="200px"
                className="object-cover"
              />
            </div>
            <form action={removeProductImageAction} className="mt-2">
              <input type="hidden" name="productId" value={product.id} />
              <input type="hidden" name="imageId" value={image.id} />
              <button type="submit" className="text-xs text-destructive underline">
                {tc('delete')}
              </button>
            </form>
          </div>
        ))}
      </div>
      <ImageUploadForm action={uploadProductImageAction} idName="productId" idValue={product.id} />
    </section>
  )
}

async function StockForm({ productId, variantId }: { productId: string; variantId: string }) {
  const t = await getTranslations('products')
  return (
    <ActionForm
      action={adjustStockAction}
      submitLabel={t('saveStock')}
      className="mt-3 grid gap-2 sm:grid-cols-4"
    >
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="variantId" value={variantId} />
      <select name="mode" className="input" aria-label={t('stockMode')}>
        <option value="add">{t('modeAdd')}</option>
        <option value="set">{t('modeSet')}</option>
      </select>
      <input
        name="quantity"
        type="number"
        required
        className="input"
        aria-label={t('quantity')}
        placeholder={t('quantity')}
      />
      <input
        name="note"
        maxLength={200}
        className="input"
        aria-label={t('note')}
        placeholder={t('note')}
      />
    </ActionForm>
  )
}

async function StockHistory({ movements }: { movements: Movement[] }) {
  const t = await getTranslations('products')
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-primary">{t('history')}</summary>
      <table className="mt-2 w-full text-xs">
        <tbody className="divide-y divide-border">
          {movements.map((movement) => (
            <tr key={movement.id}>
              <td className="py-1">{formatDateTime(movement.createdAt)}</td>
              <td>
                {t.has(`reason.${movement.reason}`)
                  ? t(`reason.${movement.reason}`)
                  : movement.reason}
              </td>
              <td className={movement.qtyChange < 0 ? 'text-destructive' : 'text-primary'}>
                {movement.qtyChange > 0 ? '+' : ''}
                {movement.qtyChange}
              </td>
              <td>= {movement.qtyAfter}</td>
              <td className="text-muted-foreground">
                {movement.channel} {movement.reference} {movement.note} {movement.actorName}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

function VariantStock({
  productId,
  variant,
  movements,
  canStock,
}: {
  productId: string
  variant: Variant
  movements: Movement[]
  canStock: boolean
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <p className="font-semibold">
        {variant.name}{' '}
        <span className="text-sm font-normal text-muted-foreground">({variant.sku})</span>
      </p>
      <p className="text-2xl font-bold tracking-tight">{variant.stockQty}</p>
      {canStock && <StockForm productId={productId} variantId={variant.id} />}
      {movements.length > 0 && <StockHistory movements={movements} />}
    </div>
  )
}

function toFormProduct(product: Product) {
  return {
    ...product,
    variants: product.variants.map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      name: variant.name,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      unitCost: variant.unitCost,
      weightGrams: variant.weightGrams,
      isActive: variant.isActive,
    })),
  }
}

export default async function EditProductPage({ params }: PageProps<'/admin/products/[id]'>) {
  const user = await requireUser('products:write')
  const t = await getTranslations('products')
  const { id } = await params
  if (!uuid.safeParse(id).success) notFound()
  const product = await getProductForEdit(id)
  if (!product) notFound()
  const canStock = can(user.role, 'inventory:write')
  const histories = await Promise.all(product.variants.map((variant) => stockHistory(variant.id)))

  return (
    <div className="max-w-4xl space-y-10">
      <ProductHeader product={product} />
      <ProductForm product={toFormProduct(product)} />
      <ImagesSection product={product} />
      <section>
        <h2 className="text-lg font-semibold">{t('stock')}</h2>
        <p className="text-sm text-muted-foreground">{t('stockHint')}</p>
        <div className="mt-4 space-y-6">
          {product.variants.map((variant, index) => (
            <VariantStock
              key={variant.id}
              productId={product.id}
              variant={variant}
              movements={histories[index]!}
              canStock={canStock}
            />
          ))}
        </div>
      </section>
      <form action={deleteProductAction}>
        <input type="hidden" name="id" value={product.id} />
        <button type="submit" className="text-sm text-destructive underline">
          {t('deleteProduct')}
        </button>
      </form>
    </div>
  )
}
