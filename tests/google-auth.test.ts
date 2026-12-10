import { beforeAll, describe, expect, it, vi } from 'vitest'

type Google = typeof import('@/server/integrations/google')
type Auth = typeof import('@/server/services/customer-auth.service')
let google: Google
let auth: Auth

beforeAll(async () => {
  vi.stubEnv('GOOGLE_CLIENT_ID', 'client-1')
  vi.stubEnv('GOOGLE_CLIENT_SECRET', 'secret-1')
  google = await import('@/server/integrations/google')
  auth = await import('@/server/services/customer-auth.service')
})

const NOW = 1_800_000_000_000
const token = (claims: Record<string, unknown>) =>
  `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.y`
const valid = {
  iss: 'https://accounts.google.com',
  aud: 'client-1',
  sub: '123',
  email: 'ani@example.com',
  email_verified: true,
  name: 'Ani',
  exp: NOW / 1000 + 60,
}

describe('profileFromIdToken', () => {
  it('reads a verified Google account', () => {
    expect(google.profileFromIdToken(token(valid), NOW)).toEqual({
      sub: '123',
      email: 'ani@example.com',
      name: 'Ani',
    })
  })

  it.each([
    ['another client', { aud: 'client-2' }],
    ['another issuer', { iss: 'https://evil.example' }],
    ['an unverified email', { email_verified: false }],
    ['an expired token', { exp: NOW / 1000 - 1 }],
  ])('rejects %s', (_label, change) => {
    expect(() => google.profileFromIdToken(token({ ...valid, ...change }), NOW)).toThrow()
  })

  it('falls back to the email name when Google sends no name', () => {
    expect(google.profileFromIdToken(token({ ...valid, name: undefined }), NOW).name).toBe('ani')
  })
})

describe('safeNext', () => {
  it.each([
    ['/checkout', '/checkout'],
    ['/orders/A1', '/orders/A1'],
    ['//evil.example', '/checkout'],
    ['/\\evil.example', '/checkout'],
    ['https://evil.example', '/checkout'],
    [null, '/checkout'],
  ])('%s goes to %s', (next, expected) => {
    expect(auth.safeNext(next)).toBe(expected)
  })
})
