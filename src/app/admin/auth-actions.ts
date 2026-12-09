'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { loginSchema, passwordChangeSchema } from '@/core/validators/user'
import { LIMITS, enforce } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'
import { endSession, requireUser, startSession } from '@/server/auth/session'
import { authenticate, changePassword } from '@/server/services/user.service'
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
