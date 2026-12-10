import { describe, expect, it } from 'vitest'
import { randomToken, sha256Hex } from '@/lib/crypto'
import { hashPassword, verifyPassword } from '@/server/auth/password'

describe('password', () => {
  it('hashes with argon2id and verifies only the right password', async () => {
    const hash = await hashPassword('kapas-kain-123')
    expect(hash).toMatch(/^\$argon2id\$/)
    expect(await verifyPassword(hash, 'kapas-kain-123')).toBe(true)
    expect(await verifyPassword(hash, 'kapas-kain-124')).toBe(false)
  })

  it('returns false for a malformed hash instead of throwing', async () => {
    expect(await verifyPassword('not-a-hash', 'secret')).toBe(false)
  })
})

describe('session token', () => {
  it('stores a deterministic sha-256 hash, never the token itself', () => {
    const token = randomToken()
    expect(token).toMatch(/^[\w-]{43}$/)
    expect(sha256Hex(token)).toMatch(/^[0-9a-f]{64}$/)
    expect(sha256Hex(token)).toBe(sha256Hex(token))
    expect(sha256Hex(token)).not.toContain(token)
    expect(randomToken()).not.toBe(token)
  })
})
