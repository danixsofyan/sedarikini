import 'server-only'
import { z } from 'zod'
import type { Conversation } from '@/core/schema'
import { AppError } from '@/lib/errors'
import { auditRepository } from '../repositories/audit.repository'
import { conversationRepository } from '../repositories/conversation.repository'

export const chatMessageSchema = z.object({ body: z.string().trim().min(1).max(1000) })

async function requireConversation(id: string): Promise<Conversation> {
  const conversation = await conversationRepository.findById(id)
  if (!conversation) throw new AppError('notFound', 'Percakapan tidak ditemukan.')
  return conversation
}

export const listInbox = (status: Conversation['status'] | 'all') =>
  conversationRepository.inbox(status)
export const unreadTotal = () => conversationRepository.unreadTotal()

export async function openConversation(id: string) {
  const conversation = await requireConversation(id)
  if (conversation.unreadCount > 0) await conversationRepository.update(id, { unreadCount: 0 })
  return { conversation, messages: await conversationRepository.messages(id, 500) }
}

export async function replyAsAgent(actorId: string, id: string, body: string) {
  const conversation = await requireConversation(id)
  if (conversation.channel !== 'web') {
    throw new AppError(
      'notConfigured',
      'Balasan untuk kanal ini belum tersedia. Balas langsung dari aplikasi marketplace.'
    )
  }
  await conversationRepository.addMessage({
    conversationId: id,
    sender: 'agent',
    body,
    authorId: actorId,
  })
  await conversationRepository.update(id, {
    assignedTo: actorId,
    status: 'open',
    unreadCount: 0,
  })
}

export async function updateConversation(
  actorId: string,
  id: string,
  values: { status: Conversation['status'] }
) {
  await requireConversation(id)
  await conversationRepository.update(id, values)
  await auditRepository.record({
    actorId,
    action: 'conversation.update',
    entityType: 'conversation',
    entityId: id,
    changes: values,
  })
}
