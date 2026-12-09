import 'server-only'
import { auditLogs } from '@/core/schema'
import { db } from '@/lib/db'

export const auditRepository = {
  async record(input: {
    actorId: string | null
    action: string
    entityType: string
    entityId: string
    changes?: unknown
  }) {
    await db.insert(auditLogs).values(input)
  },
}
