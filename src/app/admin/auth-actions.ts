'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { after } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import {
  emailChangeSchema,
  forgotPasswordSchema,
  loginSchema,
  passwordChangeSchema,
  passwordResetSchema,
} from '@/core/validators/user'
import { LIMITS, enforce } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'
import { endSession, requireUser, startSession } from '@/server/auth/session'
import { requestPasswordReset, resetPassword } from '@/server/services/password-reset.service'
import { authenticate, changeEmail, changePassword } from '@/server/services/user.service'
import { text, toActionState, type ActionState } from './action-state'

export async function loginAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await enforce(`login:${clientIp(await headers())}`, LIMITS.login)
    const input = loginSchema.parse({
      email: text(formData, 'email'),
      password: text(formData, 'password'),
    })
    await enforce(`login-account:${input.email.toLowerCase()}`, LIMITS.login)
    const user = await authenticate(input.email, input.password)
    await startSession(user.id)
  } catch (error) {
    return toActionState(error)
  }
  redirect('/admin')
}

export async function logoutAction() {
  await endSession()
  redirect('/admin/login')
}

export async function changePasswordAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  try {
    const input = passwordChangeSchema.parse({
      current: text(formData, 'current'),
      next: text(formData, 'next'),
      confirm: text(formData, 'confirm'),
    })
    await changePassword(user.id, input.current, input.next)
  } catch (error) {
    return toActionState(error)
  }
  redirect('/admin/login')
}

export async function requestPasswordResetAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    await enforce(`password-reset:${clientIp(await headers())}`, LIMITS.auth)
    const { email } = forgotPasswordSchema.parse({ email: text(formData, 'email') })
    await enforce(`password-reset-account:${email}`, LIMITS.login)
    after(() => requestPasswordReset(email))
    return { message: (await getTranslations('forgotPassword'))('sent') }
  } catch (error) {
    return toActionState(error)
  }
}

export async function resetPasswordAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    await enforce(`password-reset:${clientIp(await headers())}`, LIMITS.auth)
    const input = passwordResetSchema.parse({
      token: text(formData, 'token'),
      next: text(formData, 'next'),
      confirm: text(formData, 'confirm'),
    })
    await resetPassword(input.token, input.next)
  } catch (error) {
    return toActionState(error)
  }
  redirect('/admin/login?reset=done')
}

export async function changeEmailAction(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  try {
    await enforce(`email-change:${user.id}`, LIMITS.login)
    const input = emailChangeSchema.parse({
      email: text(formData, 'email'),
      current: text(formData, 'current'),
    })
    await changeEmail(user.id, input.current, input.email)
  } catch (error) {
    return toActionState(error)
  }
  revalidatePath('/admin', 'layout')
  return { message: (await getTranslations('account'))('emailChanged') }
}
