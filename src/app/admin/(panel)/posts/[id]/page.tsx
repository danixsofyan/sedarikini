import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm } from '@/components/admin/action-form'
import { PostForm } from '@/components/admin/post-form'
import { uuid } from '@/core/validators/common'
import { requireUser } from '@/server/auth/session'
import { listProductOptions } from '@/server/services/catalog.service'
import { getPostForEdit } from '@/server/services/post.service'
import {
  deletePostAction,
  removePostCoverAction,
  uploadPostCoverAction,
} from '../../../content-actions'

export default async function EditPostPage({ params }: PageProps<'/admin/posts/[id]'>) {
  await requireUser('posts:write')
  const t = await getTranslations('posts')
  const tp = await getTranslations('products')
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
      <section>
        <h2 className="text-lg font-semibold">{t('cover')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('coverHint')}</p>
        {post.uploadedCoverKey && (
          <div className="mt-3 max-w-sm rounded-xl border border-border bg-card p-2 shadow-sm">
            <div className="relative aspect-[1.91/1] overflow-hidden rounded-lg">
              <Image
                src={`/media/${post.uploadedCoverKey}`}
                alt=""
                fill
                sizes="384px"
                className="object-cover"
              />
            </div>
            <form action={removePostCoverAction} className="mt-2">
              <input type="hidden" name="id" value={post.id} />
              <button type="submit" className="text-xs text-destructive underline">
                {t('removeCover')}
              </button>
            </form>
          </div>
        )}
        <ActionForm
          action={uploadPostCoverAction}
          submitLabel={tp('uploadImage')}
          className="mt-4 space-y-3"
        >
          <input type="hidden" name="id" value={post.id} />
          <label className="label">
            {tp('file')}
            <input
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              className="input"
            />
          </label>
          <label className="label">
            {tp('alt')}
            <input name="alt" maxLength={200} className="input" />
          </label>
        </ActionForm>
      </section>
      <form action={deletePostAction}>
        <input type="hidden" name="id" value={post.id} />
        <button type="submit" className="text-sm text-destructive underline">
          {t('deletePost')}
        </button>
      </form>
    </div>
  )
}
