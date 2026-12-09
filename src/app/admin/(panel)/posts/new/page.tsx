import { getTranslations } from 'next-intl/server'
import { PostForm } from '@/components/admin/post-form'
import { requireUser } from '@/server/auth/session'
import { listProductOptions } from '@/server/services/catalog.service'

export default async function NewPostPage() {
  await requireUser('posts:write')
  const t = await getTranslations('posts')
  const products = await listProductOptions()
  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold tracking-tight">{t('new')}</h1>
      <div className="mt-6">
        <PostForm products={products} />
      </div>
    </div>
  )
}
