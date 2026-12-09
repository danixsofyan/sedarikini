import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PostForm } from '@/components/admin/post-form'
import { uuid } from '@/core/validators/common'
import { requireUser } from '@/server/auth/session'
import { listProductOptions } from '@/server/services/catalog.service'
import { getPostForEdit } from '@/server/services/post.service'
import { deletePostAction } from '../../../content-actions'

export default async function EditPostPage({ params }: PageProps<'/admin/posts/[id]'>) {
  await requireUser('posts:write')
  const t = await getTranslations('posts')
  const { id } = await params
  if (!uuid.safeParse(id).success) notFound()
  const [post, products] = await Promise.all([getPostForEdit(id), listProductOptions()])
  if (!post) notFound()
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <Link href="/admin/posts" className="text-sm text-primary underline">
          {t('back')}
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{post.title}</h1>
      </div>
      <PostForm post={post} products={products} />
      <form action={deletePostAction}>
        <input type="hidden" name="id" value={post.id} />
        <button type="submit" className="text-sm text-destructive underline">
          {t('deletePost')}
        </button>
      </form>
    </div>
  )
}
