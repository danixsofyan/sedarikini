import 'server-only'
import { and, eq, gt } from 'drizzle-orm'
import { customerSessions, customers } from '@/core/schema'
import { blindIndex, decrypt, encrypt } from '@/lib/crypto'
import { db } from '@/lib/db'

export type SessionCustomer = { id: string; name: string; email: string }

export const customerRepository = {
  async upsertFromGoogle(profile: { sub: string; email: string; name: string }) {
    const now = new Date()
    const email = { emailEnc: encrypt(profile.email), emailHash: blindIndex(profile.email) }
    const [customer] = await db
      .insert(customers)
      .values({ googleSub: profile.sub, ...email, name: profile.name, lastLoginAt: now })
      .onConflictDoUpdate({
        target: customers.googleSub,
        set: { ...email, name: profile.name, lastLoginAt: now, updatedAt: now },
      })
      .returning({ id: customers.id })
    return customer!
  },

  async createSession(input: { customerId: string; tokenHash: string; expiresAt: Date }) {
    await db.insert(customerSessions).values(input)
  },

  async deleteSession(tokenHash: string) {
    await db.delete(customerSessions).where(eq(customerSessions.tokenHash, tokenHash))
  },

  async findSessionCustomer(tokenHash: string): Promise<SessionCustomer | undefined> {
    const [row] = await db
      .select({ id: customers.id, name: customers.name, emailEnc: customers.emailEnc })
      .from(customerSessions)
      .innerJoin(customers, eq(customers.id, customerSessions.customerId))
      .where(
        and(eq(customerSessions.tokenHash, tokenHash), gt(customerSessions.expiresAt, new Date()))
      )
      .limit(1)
    return row && { id: row.id, name: row.name, email: decrypt(row.emailEnc) }
  },
}
