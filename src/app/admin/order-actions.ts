'use server'

import { revalidatePath } from 'next/cache'
import { getTranslations } from 'next-intl/server'
import { uuid } from '@/core/validators/common'
import { orderStatusUpdateSchema } from '@/core/validators/checkout'
import { requireUser } from '@/server/auth/session'
import { updateOrderStatus } from '@/server/services/order.service'
import { text, toActionState, type ActionState } from './action-state'

export async function updateOrderStatusAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser('orders:write')
  try {
    const id = uuid.parse(text(formData, 'id'))
    const input = orderStatusUpdateSchema.parse({
      status: text(formData, 'status'),
      trackingNumber: text(formData, 'trackingNumber'),
      shippingCourier: text(formData, 'shippingCourier'),
    })
    await updateOrderStatus(user.id, id, input)
    revalidatePath(`/admin/orders/${id}`)
    return { message: (await getTranslations('orders'))('statusUpdated') }
  } catch (error) {
    return toActionState(error)
  }
}
