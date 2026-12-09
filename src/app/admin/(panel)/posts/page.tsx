import { getTranslations } from 'next-intl/server'
import { buttonVariants } from '@/components/ui/button'
import Link from 'next/link'
import { formatDateTime } from '@/lib/format'
import { requireUser } from '@/server/auth/session'
import { listPostsForAdmin } from '@/server/services/post.service'

export default async function AdminPostsPage() {
  await requireUser('posts:write')
  const t = await getTranslations('posts')
  const posts = await listPostsForAdmin()
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
        <Link href="/admin/posts/new" className={buttonVariants()}>
          {t('new')}
        </Link>
      </div>
      <ul className="mt-6 divide-y divide-border rounded-xl border border-border bg-card shadow-sm">
        {posts.map((post) => (
          <li key={post.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
            <div>
              <Link
                href={`/admin/posts/${post.id}`}
                className="font-semibold text-primary underline"
              >
                {post.title}
              </Link>
              <p className="text-xs text-muted-foreground">/blog/{post.slug}</p>
            </div>
            <p className="text-sm text-muted-foreground">
              {t(`status.${post.status}`)} ·{' '}
              {t('updated', { date: formatDateTime(post.updatedAt) })}
            </p>
          </li>
        ))}
        {posts.length === 0 && <li className="p-4 text-muted-foreground">{t('empty')}</li>}
      </ul>
    </div>
  )
}
