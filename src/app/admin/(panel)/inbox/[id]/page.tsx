import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm } from '@/components/admin/action-form'
import { AutoRefresh } from '@/components/admin/auto-refresh'
import { uuid } from '@/core/validators/common'
import { formatDateTime } from '@/lib/format'
import { requireUser } from '@/server/auth/session'
import { openConversation } from '@/server/services/chat.service'
import { replyAction, updateConversationAction } from '../../../inbox-actions'

export default async function ConversationPage({ params }: PageProps<'/admin/inbox/[id]'>) {
  await requireUser('chat:reply')
  const t = await getTranslations('inbox')
  const { id } = await params
  if (!uuid.safeParse(id).success) notFound()
  const result = await openConversation(id).catch(() => null)
  if (!result) notFound()
  const { conversation, messages } = result

  return (
    <div className="max-w-3xl">
      <AutoRefresh />
      <Link href="/admin/inbox" className="text-sm text-primary underline">
        {t('back')}
      </Link>
      <h1 className="mt-2 text-2xl font-bold tracking-tight">
        {conversation.customerName ??
          t('visitor', { id: conversation.visitorId?.slice(0, 6) ?? '' })}
      </h1>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <form action={updateConversationAction}>
          <input type="hidden" name="id" value={conversation.id} />
          <input type="hidden" name="isBotActive" value={String(!conversation.isBotActive)} />
          <button type="submit" className="rounded-full border bg-background px-3 py-1">
            {conversation.isBotActive ? t('botOff') : t('botOn')}
          </button>
        </form>
        {(['open', 'pending', 'closed'] as const)
          .filter((status) => status !== conversation.status)
          .map((status) => (
            <form key={status} action={updateConversationAction}>
              <input type="hidden" name="id" value={conversation.id} />
              <input type="hidden" name="status" value={status} />
              <button type="submit" className="rounded-full border bg-background px-3 py-1">
                {t(`markAs.${status}`)}
              </button>
            </form>
          ))}
      </div>
      <ol className="mt-6 space-y-3">
        {messages.map((message) => (
          <li
            key={message.id}
            className={`max-w-[85%] rounded-2xl p-3 text-sm ${
              message.sender === 'customer' ? 'border bg-card shadow-sm' : 'ml-auto bg-primary/10'
            }`}
          >
            <p className="text-xs text-muted-foreground">
              {t(`sender.${message.sender}`)} · {formatDateTime(message.createdAt)}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{message.body}</p>
            {message.deliveryError && (
              <p className="mt-1 text-xs text-destructive">{message.deliveryError}</p>
            )}
          </li>
        ))}
      </ol>
      {conversation.channel === 'web' ? (
        <ActionForm action={replyAction} submitLabel={t('sendReply')} className="mt-6 space-y-3">
          <input type="hidden" name="conversationId" value={conversation.id} />
          <label htmlFor="body" className="label">
            {t('reply')}
          </label>
          <textarea id="body" name="body" rows={3} maxLength={1000} required className="input" />
          <p className="text-xs text-muted-foreground">{t('replyHint')}</p>
        </ActionForm>
      ) : (
        <p className="mt-6 text-sm text-muted-foreground">
          {t('replyElsewhere', { channel: conversation.channel })}
        </p>
      )}
    </div>
  )
}
