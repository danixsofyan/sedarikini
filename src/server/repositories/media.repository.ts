import 'server-only'
import { and, eq, inArray, isNull } from 'drizzle-orm'
import { media } from '@/core/schema'
import { db } from '@/lib/db'

export const mediaRepository = {
  async create(input: {
    storageKey: string
    mimeType: string
    sizeBytes: number
    alt: string | null
    createdBy: string
    width?: number
    height?: number
  }) {
    const [row] = await db
      .insert(media)
      .values(input)
      .returning({ id: media.id, storageKey: media.storageKey })
    return row!
  },

  async findByKey(storageKey: string) {
    const [row] = await db
      .select({ mimeType: media.mimeType, sizeBytes: media.sizeBytes, data: media.data })
      .from(media)
      .where(and(eq(media.storageKey, storageKey), isNull(media.deletedAt)))
    return row ?? null
  },

  async findDimensions(storageKeys: string[]) {
    if (!storageKeys.length) return []
    return db
      .select({ storageKey: media.storageKey, width: media.width, height: media.height })
      .from(media)
      .where(and(inArray(media.storageKey, storageKeys), isNull(media.deletedAt)))
  },

  async remove(id: string) {
    const [row] = await db
      .delete(media)
      .where(eq(media.id, id))
      .returning({ storageKey: media.storageKey })
    return row ?? null
  },
}
