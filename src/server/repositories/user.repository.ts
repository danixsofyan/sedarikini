import 'server-only'
import { and, eq, gt, sql } from 'drizzle-orm'
import { sessions, users, type User } from '@/core/schema'
import { db } from '@/lib/db'

export type SessionUser = Pick<User, 'id' | 'name' | 'email' | 'role'>

const sessionUserColumns = { id: users.id, name: users.name, email: users.email, role: users.role }

export const userRepository = {
  findByEmail(email: string) {
    return db.query.users.findFirst({ where: eq(users.email, email) })
  },

  findById(id: string) {
    return db.query.users.findFirst({ where: eq(users.id, id) })
  },

  list() {
    return db
      .select({ ...sessionUserColumns, isActive: users.isActive, lastLoginAt: users.lastLoginAt })
      .from(users)
      .orderBy(users.createdAt)
  },

  async create(input: { name: string; email: string; passwordHash: string; role: User['role'] }) {
    const [user] = await db
      .insert(users)
      .values({ id: crypto.randomUUID(), ...input })
      .returning(sessionUserColumns)
    return user!
  },

  async update(
    id: string,
    input: Partial<Pick<User, 'name' | 'email' | 'role' | 'isActive' | 'passwordHash'>>
  ) {
    await db.update(users).set(input).where(eq(users.id, id))
  },

  async touchLogin(id: string) {
    await db
      .update(users)
      .set({ lastLoginAt: sql`now()` })
      .where(eq(users.id, id))
  },

  async createSession(input: {
    userId: string
    tokenHash: string
    expiresAt: Date
    ipAddress: string
    userAgent: string | null
  }) {
    await db.insert(sessions).values({ id: crypto.randomUUID(), ...input })
  },

  async findSessionUser(tokenHash: string): Promise<SessionUser | undefined> {
    const [row] = await db
      .select(sessionUserColumns)
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          eq(sessions.tokenHash, tokenHash),
          gt(sessions.expiresAt, sql`now()`),
          eq(users.isActive, true)
        )
      )
      .limit(1)
    return row
  },

  async deleteSession(tokenHash: string) {
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash))
  },

  async deleteSessionsForUser(userId: string) {
    await db.delete(sessions).where(eq(sessions.userId, userId))
  },
}
