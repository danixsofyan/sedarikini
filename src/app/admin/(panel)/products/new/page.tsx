import { getTranslations } from 'next-intl/server'
import { ProductForm } from '@/components/admin/product-form'
import { requireUser } from '@/server/auth/session'

export default async function NewProductPage() {
  await requireUser('products:write')
  const t = await getTranslations('products')
  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold tracking-tight">{t('new')}</h1>
      <div className="mt-6">
        <ProductForm />
      </div>
    </div>
  )
}
