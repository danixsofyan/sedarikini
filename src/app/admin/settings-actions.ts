'use server'

import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { uuid } from '@/core/validators/common'
import { HOME_IMAGE_SLOTS, settingsSchema } from '@/core/validators/settings'
import { userCreateSchema, userUpdateSchema } from '@/core/validators/user'
import { env } from '@/lib/env'
import { requireUser } from '@/server/auth/session'
import {
  disconnectChannel,
  importShopeeListings,
  SHOPEE_STATE_COOKIE,
  SHOPEE_STATE_COOKIE_PATH,
  shopeeConnectUrl,
} from '@/server/services/channel-sync.service'
import { saveHomeImage, saveSettings } from '@/server/services/settings.service'
import { createUser, updateUser } from '@/server/services/user.service'
import { checked, text, toActionState, type ActionState } from './action-state'

export async function saveSettingsAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser('settings:manage')
  try {
    const value = settingsSchema.parse({
      storeName: text(formData, 'storeName'),
      tagline: text(formData, 'tagline'),
      whatsappNumber: text(formData, 'whatsappNumber'),
      shippingFlatRate: text(formData, 'shippingFlatRate'),
      freeShippingMinimum: text(formData, 'freeShippingMinimum'),
      freeShippingMaximum: text(formData, 'freeShippingMaximum'),
      shippingOriginCode: text(formData, 'shippingOriginCode'),
      metaPixelId: text(formData, 'metaPixelId'),
      tiktokPixelId: text(formData, 'tiktokPixelId'),
    })
    await saveSettings(user.id, value)
    return { message: (await getTranslations('settings'))('saved') }
  } catch (error) {
    return toActionState(error)
  }
}

export async function uploadHomeImageAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser('settings:manage')
  try {
    const t = await getTranslations('settings')
    const slot = z.enum(HOME_IMAGE_SLOTS).parse(text(formData, 'slot'))
    const file = formData.get('file')
    if (!(file instanceof File)) return { error: t('imageRequired') }
    await saveHomeImage(user.id, slot, file, text(formData, 'alt').trim().slice(0, 200))
    revalidatePath('/admin/settings')
    return { message: t('imageSaved') }
  } catch (error) {
    return toActionState(error)
  }
}

export async function connectShopeeAction() {
  await requireUser('channels:manage')
  const state = randomBytes(32).toString('base64url')
  ;(await cookies()).set(SHOPEE_STATE_COOKIE, state, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: SHOPEE_STATE_COOKIE_PATH,
    maxAge: 600,
  })
  redirect(shopeeConnectUrl(state))
}

export async function importListingsAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireUser('channels:manage')
  try {
    const result = await importShopeeListings(uuid.parse(text(formData, 'accountId')))
    revalidatePath('/admin/channels')
    const t = await getTranslations('channels')
    const summary = t('importResult', { matched: result.matched, total: result.total })
    return {
      message:
        result.unmatched.length > 0
          ? `${summary} ${t('unmatched', { list: result.unmatched.slice(0, 10).join(', ') })}`
          : summary,
    }
  } catch (error) {
    return toActionState(error)
  }
}

export async function disconnectChannelAction(formData: FormData) {
  await requireUser('channels:manage')
  await disconnectChannel(uuid.parse(text(formData, 'accountId')))
  revalidatePath('/admin/channels')
}

export async function createUserAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requireUser('users:manage')
  try {
    const input = userCreateSchema.parse({
      name: text(formData, 'name'),
      email: text(formData, 'email'),
      role: text(formData, 'role'),
      password: text(formData, 'password'),
    })
    await createUser(actor.id, input)
    revalidatePath('/admin/users')
    return { message: (await getTranslations('users'))('created', { email: input.email }) }
  } catch (error) {
    return toActionState(error)
  }
}

export async function updateUserAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requireUser('users:manage')
  try {
    const input = userUpdateSchema.parse({
      role: text(formData, 'role'),
      isActive: checked(formData, 'isActive'),
    })
    await updateUser(actor.id, text(formData, 'id'), input)
    revalidatePath('/admin/users')
    return { message: (await getTranslations('users'))('updated') }
  } catch (error) {
    return toActionState(error)
  }
}
