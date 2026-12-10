import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hashPassword } from '@/server/auth/password'

const state = vi.hoisted(() => ({
  user: { id: 'u1', email: 'rina@example.com', passwordHash: '' },
  taken: new Set<string>(),
  updates: [] as Record<string, unknown>[],
  audits: [] as { action: string; changes?: unknown }[],
  tokensCleared: [] as string[],
}))

vi.mock('@/lib/db', () => ({ db: {} }))
vi.mock('@/server/repositories/audit.repository', () => ({
  auditRepository: {
    record: async (input: { action: string; changes?: unknown }) => void state.audits.push(input),
  },
}))
vi.mock('@/server/repositories/password-reset.repository', () => ({
  passwordResetRepository: {
    deleteForUser: async (id: string) => void state.tokensCleared.push(id),
  },
}))
vi.mock('@/server/repositories/user.repository', () => ({
  userRepository: {
    findById: async (id: string) => (id === state.user.id ? state.user : undefined),
    update: async (_id: string, input: { email?: string }) => {
      if (input.email && state.taken.has(input.email)) throw { code: '23505' }
      state.updates.push(input)
    },
  },
}))

const { changeEmail } = await import('@/server/services/user.service')
const { emailChangeSchema } = await import('@/core/validators/user')

beforeEach(async () => {
  state.user.passwordHash = await hashPassword('kata-sandi-lama-1')
  state.taken = new Set(['owner@example.com'])
  state.updates = []
  state.audits = []
  state.tokensCleared = []
})

describe('changeEmail', () => {
  it('changes the email with the right password and audits without the address', async () => {
    await changeEmail('u1', 'kata-sandi-lama-1', 'baru@example.com')
    expect(state.updates).toEqual([{ email: 'baru@example.com' }])
    expect(state.audits).toEqual([expect.objectContaining({ action: 'user.email' })])
    expect(JSON.stringify(state.audits)).not.toContain('@')
    expect(state.tokensCleared).toEqual(['u1'])
  })

  it('rejects a wrong current password', async () => {
    await expect(changeEmail('u1', 'salah-sandi', 'baru@example.com')).rejects.toThrow(
      /Kata sandi saat ini salah/
    )
    expect(state.updates).toHaveLength(0)
  })

  it('rejects the same email and an email that is taken', async () => {
    await expect(changeEmail('u1', 'kata-sandi-lama-1', 'rina@example.com')).rejects.toThrow(
      /sama dengan/
    )
    await expect(changeEmail('u1', 'kata-sandi-lama-1', 'owner@example.com')).rejects.toThrow(
      /sudah terdaftar/
    )
    expect(state.audits).toHaveLength(0)
  })
})

describe('emailChangeSchema', () => {
  it('lowercases the email and requires the current password', () => {
    expect(emailChangeSchema.parse({ email: 'Baru@Example.COM', current: 'x' }).email).toBe(
      'baru@example.com'
    )
    expect(emailChangeSchema.safeParse({ email: 'bukan-email', current: 'x' }).success).toBe(false)
    expect(emailChangeSchema.safeParse({ email: 'a@b.co', current: '' }).success).toBe(false)
  })
})
