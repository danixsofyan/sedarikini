import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { AutoRefresh } from '@/components/admin/auto-refresh'
import { formatDateTime } from '@/lib/format'
import { requireUser } from '@/server/auth/session'
import { listInbox } from '@/server/services/chat.service'

const FILTERS = ['open', 'pending', 'closed', 'all'] as const

export default async function InboxPage({ searchParams }: PageProps<'/admin/inbox'>) {
  await requireUser('chat:reply')
  const t = await getTranslations('inbox')
  const { status: raw } = await searchParams
  const status = FILTERS.find((filter) => filter === raw) ?? 'all'
  const conversations = await listInbox(status)
  return (
    <div>
      <AutoRefresh />
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
      <nav className="mt-4 flex flex-wrap gap-2 text-sm">
        {FILTERS.map((filter) => (
          <Link
            key={filter}
            href={`/admin/inbox?status=${filter}`}
            className={`rounded-full border px-3 py-1 ${filter === status ? 'bg-primary text-primary-foreground' : 'bg-background'}`}
          >
            {t(`filters.${filter}`)}
          </Link>
        ))}
      </nav>
      {conversations.length === 0 ? (
        <p className="mt-6 text-muted-foreground">{t('empty')}</p>
      ) : (
        <ul className="mt-6 divide-y divide-border rounded-xl border border-border bg-card shadow-sm">
          {conversations.map((conversation) => (
            <li key={conversation.id}>
              <Link
                href={`/admin/inbox/${conversation.id}`}
                className="flex gap-4 p-4 hover:bg-muted/40"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {conversation.customerName ??
                      t('visitor', { id: conversation.visitorId?.slice(0, 6) ?? '' })}
                    <span className="ml-2 rounded bg-muted/50 px-2 py-0.5 text-xs font-normal uppercase">
                      {conversation.channel}
                    </span>
                    {!conversation.isBotActive && (
                      <span className="ml-2 rounded bg-primary/10 px-2 py-0.5 text-xs font-normal">
                        {t('adminBadge')}
                      </span>
                    )}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{conversation.preview}</p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>{formatDateTime(conversation.lastMessageAt)}</p>
                  {conversation.unreadCount > 0 && (
                    <p className="mt-1 inline-block rounded-full bg-primary px-2 py-0.5 text-primary-foreground">
                      {conversation.unreadCount}
                    </p>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
