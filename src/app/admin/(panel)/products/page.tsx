import { getTranslations } from 'next-intl/server'
import { buttonVariants } from '@/components/ui/button'
import Link from 'next/link'
import { formatRupiah } from '@/lib/format'
import { requireUser } from '@/server/auth/session'
import { listProductsForAdmin } from '@/server/services/catalog.service'

export default async function AdminProductsPage() {
  await requireUser('products:write')
  const t = await getTranslations('products')
  const products = await listProductsForAdmin()
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
        <Link href="/admin/products/new" className={buttonVariants()}>
          {t('new')}
        </Link>
      </div>
      <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">{t('columns.product')}</th>
              <th className="px-4 py-3 font-medium">{t('columns.status')}</th>
              <th className="px-4 py-3 font-medium">{t('columns.fromPrice')}</th>
              <th className="px-4 py-3 font-medium">{t('columns.totalStock')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="font-semibold text-primary underline"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">/products/{product.slug}</p>
                </td>
                <td className="px-4 py-3">{t(`status.${product.status}`)}</td>
                <td className="px-4 py-3">{formatRupiah(product.minPrice || 0)}</td>
                <td
                  className={`px-4 py-3 ${product.totalStock === 0 ? 'font-semibold text-destructive' : ''}`}
                >
                  {product.totalStock}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && <p className="p-4 text-muted-foreground">{t('empty')}</p>}
      </div>
    </div>
  )
}
