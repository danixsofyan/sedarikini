import { beforeEach, describe, expect, it, vi } from 'vitest'
import { sha256Hex } from '@/lib/crypto'

type Row = { id: string; userId: string; tokenHash: string; expiresAt: Date; usedAt: Date | null }

const state = vi.hoisted(() => ({
  rows: [] as Row[],
  mails: [] as { to: string; text: string }[],
  mailConfigured: true,
  users: new Map<string, { id: string; name: string; email: string; isActive: boolean }>(),
  updates: [] as { id: string; input: Record<string, unknown> }[],
  sessionsDeleted: [] as string[],
}))

vi.mock('@/lib/db', () => ({ db: {} }))
vi.mock('@/server/integrations/mailer', () => ({
  isMailConfigured: () => state.mailConfigured,
  sendMail: async (message: { to: string; text: string }) => void state.mails.push(message),
}))
vi.mock('@/server/repositories/audit.repository', () => ({
  auditRepository: { record: vi.fn() },
}))
vi.mock('@/server/repositories/user.repository', () => ({
  userRepository: {
    findByEmail: async (email: string) =>
      [...state.users.values()].find((user) => user.email === email),
    update: async (id: string, input: Record<string, unknown>) =>
      void state.updates.push({ id, input }),
    deleteSessionsForUser: async (id: string) => void state.sessionsDeleted.push(id),
  },
}))
vi.mock('@/server/repositories/password-reset.repository', () => ({
  passwordResetRepository: {
    replaceForUser: async (input: Omit<Row, 'id' | 'usedAt'>) => {
      state.rows = state.rows.filter((row) => row.userId !== input.userId)
      state.rows.push({ id: crypto.randomUUID(), usedAt: null, ...input })
    },
    findByHash: async (hash: string) => state.rows.find((row) => row.tokenHash === hash),
    markUsed: async (id: string) => {
      const row = state.rows.find((candidate) => candidate.id === id && !candidate.usedAt)
      if (row) row.usedAt = new Date()
      return Boolean(row)
    },
    deleteForUser: async (userId: string) => {
      state.rows = state.rows.filter((row) => row.userId !== userId)
    },
  },
}))

const { requestPasswordReset, resetPassword } =
  await import('@/server/services/password-reset.service')

const tokenFromMail = () => /token=([\w-]+)/.exec(state.mails.at(-1)?.text ?? '')?.[1] ?? ''

beforeEach(() => {
  state.rows = []
  state.mails = []
  state.updates = []
  state.sessionsDeleted = []
  state.mailConfigured = true
  state.users = new Map([
    ['u1', { id: 'u1', name: 'Rina', email: 'rina@example.com', isActive: true }],
    ['u2', { id: 'u2', name: 'Off', email: 'off@example.com', isActive: false }],
  ])
})

describe('requestPasswordReset', () => {
  it('mails a link and stores only the sha-256 hash of the token', async () => {
    await requestPasswordReset('rina@example.com')
    const token = tokenFromMail()
    expect(token).toMatch(/^[\w-]{43}$/)
    expect(state.rows).toHaveLength(1)
    expect(state.rows[0]?.tokenHash).toBe(sha256Hex(token))
    expect(JSON.stringify(state.rows)).not.toContain(token)
    const minutes = ((state.rows[0]?.expiresAt.getTime() ?? 0) - Date.now()) / 60_000
    expect(minutes).toBeGreaterThan(29)
    expect(minutes).toBeLessThanOrEqual(30)
  })

  it('does nothing for unknown or inactive accounts, or without SMTP', async () => {
    await requestPasswordReset('nobody@example.com')
    await requestPasswordReset('off@example.com')
    state.mailConfigured = false
    await requestPasswordReset('rina@example.com')
    expect(state.mails).toHaveLength(0)
    expect(state.rows).toHaveLength(0)
  })

  it('replaces an earlier token', async () => {
    await requestPasswordReset('rina@example.com')
    const first = tokenFromMail()
    await requestPasswordReset('rina@example.com')
    await expect(resetPassword(first, 'kata-sandi-baru-1')).rejects.toThrow(/tidak valid/)
  })
})

describe('resetPassword', () => {
  it('sets a new argon2 hash, ends sessions, and works only once', async () => {
    await requestPasswordReset('rina@example.com')
    const token = tokenFromMail()
    await resetPassword(token, 'kata-sandi-baru-1')
    expect(state.updates[0]?.id).toBe('u1')
    expect(String(state.updates[0]?.input.passwordHash)).toMatch(/^\$argon2id\$/)
    expect(state.sessionsDeleted).toEqual(['u1'])
    await expect(resetPassword(token, 'kata-sandi-baru-2')).rejects.toThrow(/tidak valid/)
  })

  it('rejects an expired, used, or unknown token', async () => {
    await requestPasswordReset('rina@example.com')
    const token = tokenFromMail()
    const [row] = state.rows
    if (!row) throw new Error('token was not stored')
    row.expiresAt = new Date(Date.now() - 1)
    await expect(resetPassword(token, 'kata-sandi-baru-1')).rejects.toThrow(/kedaluwarsa/)
    row.expiresAt = new Date(Date.now() + 60_000)
    row.usedAt = new Date()
    await expect(resetPassword(token, 'kata-sandi-baru-1')).rejects.toThrow(/tidak valid/)
    await expect(resetPassword('x'.repeat(43), 'kata-sandi-baru-1')).rejects.toThrow(/tidak valid/)
    expect(state.updates).toHaveLength(0)
  })
})
