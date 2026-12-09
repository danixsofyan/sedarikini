import 'server-only'
import { z } from 'zod'
import type { Conversation, Message } from '@/core/schema'
import { AppError } from '@/lib/errors'
import { auditRepository } from '../repositories/audit.repository'
import { conversationRepository } from '../repositories/conversation.repository'
import { generateReply, isChatbotConfigured } from './chatbot.service'
import { getPublicSettings } from './settings.service'

export const chatMessageSchema = z.object({ body: z.string().trim().min(1).max(1000) })

const publicMessage = (message: Message) => ({
  id: message.id,
  sender: message.sender,
  body: message.body,
  createdAt: message.createdAt.toISOString(),
})

export type PublicChatMessage = ReturnType<typeof publicMessage>

export async function visitorThread(visitorId: string, since?: Date) {
  const conversation = await conversationRepository.findWebByVisitor(visitorId)
  if (!conversation) return { messages: [] as PublicChatMessage[] }
  const rows = since
    ? await conversationRepository.messagesSince(conversation.id, since)
    : await conversationRepository.messages(conversation.id)
  return { messages: rows.map(publicMessage) }
}

export async function sendVisitorMessage(visitorId: string, body: string) {
  const settings = await getPublicSettings()
  const botAllowed = settings.isChatbotEnabled && isChatbotConfigured()
  const conversation =
    (await conversationRepository.findWebByVisitor(visitorId)) ??
    (await conversationRepository.createWeb(visitorId, botAllowed))

  const created = [
    await conversationRepository.addMessage({
      conversationId: conversation.id,
      sender: 'customer',
      body,
    }),
  ]

  if (botAllowed && conversation.isBotActive) {
    const history = await conversationRepository.messages(conversation.id)
    const reply = await generateReply(history)
    if (reply) {
      created.push(
        await conversationRepository.addMessage({
          conversationId: conversation.id,
          sender: 'bot',
          body: reply.text,
        })
      )
      if (reply.handoff) {
        await conversationRepository.update(conversation.id, {
          isBotActive: false,
          status: 'pending',
        })
      }
    }
  }
  return { messages: created.map(publicMessage) }
}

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
    isBotActive: false,
    assignedTo: actorId,
    status: 'open',
    unreadCount: 0,
  })
}

export async function updateConversation(
  actorId: string,
  id: string,
  values: { status?: Conversation['status'] | undefined; isBotActive?: boolean | undefined }
) {
  await requireConversation(id)
  await conversationRepository.update(id, {
    ...(values.status ? { status: values.status } : {}),
    ...(values.isBotActive !== undefined ? { isBotActive: values.isBotActive } : {}),
  })
  await auditRepository.record({
    actorId,
    action: 'conversation.update',
    entityType: 'conversation',
    entityId: id,
    changes: values,
  })
}
