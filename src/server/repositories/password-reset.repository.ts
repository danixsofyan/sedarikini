import 'server-only'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { passwordResetTokens } from '@/core/schema'
import { db } from '@/lib/db'

export const passwordResetRepository = {
  async replaceForUser(input: { userId: string; tokenHash: string; expiresAt: Date }) {
    await db.transaction(async (tx) => {
      await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, input.userId))
      await tx.insert(passwordResetTokens).values(input)
    })
  },

  findByHash(tokenHash: string) {
    return db.query.passwordResetTokens.findFirst({
      where: eq(passwordResetTokens.tokenHash, tokenHash),
    })
  },

  async markUsed(id: string): Promise<boolean> {
    const rows = await db
      .update(passwordResetTokens)
      .set({ usedAt: sql`now()` })
      .where(and(eq(passwordResetTokens.id, id), isNull(passwordResetTokens.usedAt)))
      .returning({ id: passwordResetTokens.id })
    return rows.length > 0
  },

  async deleteForUser(userId: string) {
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId))
  },
}
