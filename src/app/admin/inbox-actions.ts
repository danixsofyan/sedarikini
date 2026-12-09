'use server'

import { revalidatePath } from 'next/cache'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { uuid } from '@/core/validators/common'
import { requireUser } from '@/server/auth/session'
import { chatMessageSchema, replyAsAgent, updateConversation } from '@/server/services/chat.service'
import { text, toActionState, type ActionState } from './action-state'

export async function replyAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser('chat:reply')
  try {
    const id = uuid.parse(text(formData, 'conversationId'))
    const { body } = chatMessageSchema.parse({ body: text(formData, 'body') })
    await replyAsAgent(user.id, id, body)
    revalidatePath(`/admin/inbox/${id}`)
    return { message: (await getTranslations('inbox'))('replySent') }
  } catch (error) {
    return toActionState(error)
  }
}

const conversationUpdateSchema = z.object({
  id: uuid,
  status: z.enum(['open', 'pending', 'closed']).optional(),
  isBotActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
})

export async function updateConversationAction(formData: FormData) {
  const user = await requireUser('chat:reply')
  const input = conversationUpdateSchema.parse({
    id: text(formData, 'id'),
    status: formData.get('status') ?? undefined,
    isBotActive: formData.get('isBotActive') ?? undefined,
  })
  const { id, ...values } = input
  await updateConversation(user.id, id, values)
  revalidatePath(`/admin/inbox/${id}`)
}
