import { getTranslations } from 'next-intl/server'

export async function ConversationName({
  conversation,
}: {
  conversation: { customerName: string | null; visitorId: string | null }
}) {
  const t = await getTranslations('inbox')
  return (
    conversation.customerName ?? t('visitor', { id: conversation.visitorId?.slice(0, 6) ?? '' })
  )
}
