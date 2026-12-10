import 'server-only'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com'])
export const GOOGLE_REDIRECT_PATH = '/api/v1/auth/google/callback'

export const isGoogleConfigured = () => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)

const redirectUri = () => `${env.APP_URL}${GOOGLE_REDIRECT_PATH}`

const challenge = (verifier: string) => createHash('sha256').update(verifier).digest('base64url')

export function googleAuthUrl(state: string, verifier: string) {
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID ?? '',
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: challenge(verifier),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  })
  return `${AUTH_URL}?${params}`
}

const claimsSchema = z.object({
  iss: z.string(),
  aud: z.string(),
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.boolean(),
  name: z.string().optional(),
  exp: z.number(),
})

export type GoogleProfile = { sub: string; email: string; name: string }

/**
 * Reads the ID token Google returned from its token endpoint. OpenID Connect allows
 * skipping the signature check here because the token came straight from Google over TLS.
 */
export function profileFromIdToken(idToken: string, now = Date.now()): GoogleProfile {
  const payload = idToken.split('.')[1]
  const claims = claimsSchema.safeParse(
    payload ? JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) : null
  )
  const valid =
    claims.success &&
    ISSUERS.has(claims.data.iss) &&
    claims.data.aud === env.GOOGLE_CLIENT_ID &&
    claims.data.email_verified &&
    claims.data.exp * 1000 > now
  if (!valid) throw new AppError('unauthorized', 'Akun Google tidak bisa diverifikasi.')
  const { sub, email, name } = claims.data
  return { sub, email, name: name?.trim() || email.split('@')[0]! }
}

export async function exchangeCode(code: string, verifier: string): Promise<GoogleProfile> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      code_verifier: verifier,
      client_id: env.GOOGLE_CLIENT_ID ?? '',
      client_secret: env.GOOGLE_CLIENT_SECRET ?? '',
      redirect_uri: redirectUri(),
      grant_type: 'authorization_code',
    }),
    signal: AbortSignal.timeout(8000),
  })
  const body = (await response.json().catch(() => null)) as { id_token?: string } | null
  if (!response.ok || !body?.id_token) {
    throw new AppError('unauthorized', 'Masuk dengan Google gagal. Coba lagi.')
  }
  return profileFromIdToken(body.id_token)
}
