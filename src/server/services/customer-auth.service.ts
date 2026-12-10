import 'server-only'
import { cookies } from 'next/headers'
import { randomToken, safeEqual, sha256Hex } from '@/lib/crypto'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'
import { exchangeCode, googleAuthUrl, isGoogleConfigured } from '../integrations/google'
import { customerRepository, type SessionCustomer } from '../repositories/customer.repository'

const SESSION_COOKIE = 'sdk_customer'
const OAUTH_COOKIE = 'sdk_oauth'
const SESSION_DAYS = 30
const OAUTH_MINUTES = 10

const cookieBase = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
}

/** Only same-site paths, so the sign-in cannot be used as an open redirect. */
export const safeNext = (next: string | null) =>
  next && /^\/(?![/\\])/.test(next) ? next : '/checkout'

export async function beginGoogleSignIn(next: string | null): Promise<string> {
  if (!isGoogleConfigured()) throw new AppError('notConfigured', 'Masuk dengan Google belum aktif.')
  const state = randomToken(16)
  const verifier = randomToken(32)
  const store = await cookies()
  store.set(OAUTH_COOKIE, JSON.stringify({ state, verifier, next: safeNext(next) }), {
    ...cookieBase,
    maxAge: OAUTH_MINUTES * 60,
  })
  return googleAuthUrl(state, verifier)
}

async function readOauthCookie() {
  const store = await cookies()
  const raw = store.get(OAUTH_COOKIE)?.value
  store.delete(OAUTH_COOKIE)
  try {
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : null
    const { state, verifier, next } = parsed ?? {}
    if (typeof state === 'string' && typeof verifier === 'string' && typeof next === 'string') {
      return { state, verifier, next }
    }
  } catch {
    // An unreadable cookie is treated like a missing one below.
  }
  throw new AppError('unauthorized', 'Sesi masuk sudah kedaluwarsa. Coba lagi.')
}

/** Finishes the OAuth round trip, signs the buyer in and returns where to send them. */
export async function completeGoogleSignIn(code: string | null, state: string | null) {
  const saved = await readOauthCookie()
  if (!code || !state || !safeEqual(state, saved.state)) {
    throw new AppError('unauthorized', 'Sesi masuk tidak cocok. Coba lagi.')
  }
  const profile = await exchangeCode(code, saved.verifier)
  const customer = await customerRepository.upsertFromGoogle(profile)
  const token = randomToken()
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000)
  await customerRepository.createSession({
    customerId: customer.id,
    tokenHash: sha256Hex(token),
    expiresAt,
  })
  ;(await cookies()).set(SESSION_COOKIE, token, { ...cookieBase, expires: expiresAt })
  return { next: saved.next, customerId: customer.id }
}

export async function currentCustomer(): Promise<SessionCustomer | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  return (await customerRepository.findSessionCustomer(sha256Hex(token))) ?? null
}

export async function signOutCustomer() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (token) await customerRepository.deleteSession(sha256Hex(token))
  store.delete(SESSION_COOKIE)
}
