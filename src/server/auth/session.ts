import 'server-only'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { sha256Hex, randomToken } from '@/lib/crypto'
import { env } from '@/lib/env'
import { clientIp } from '@/lib/request'
import { userRepository, type SessionUser } from '../repositories/user.repository'
import { can, type Permission } from './permissions'

const SESSION_COOKIE = 'sdk_session'
const SESSION_DAYS = 7

export async function startSession(userId: string) {
  const token = randomToken()
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000)
  const requestHeaders = await headers()
  await userRepository.createSession({
    userId,
    tokenHash: sha256Hex(token),
    expiresAt,
    ipAddress: clientIp(requestHeaders),
    userAgent: requestHeaders.get('user-agent'),
  })
  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
}

export async function endSession() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (token) await userRepository.deleteSession(sha256Hex(token))
  store.delete(SESSION_COOKIE)
}

export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  return (await userRepository.findSessionUser(sha256Hex(token))) ?? null
})

export async function requireUser(permission?: Permission): Promise<SessionUser> {
  const user = await currentUser()
  if (!user) redirect('/admin/login')
  if (permission && !can(user.role, permission)) redirect('/admin?access=denied')
  return user
}
