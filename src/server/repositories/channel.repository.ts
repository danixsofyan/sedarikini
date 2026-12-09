import 'server-only'
import { and, eq, inArray, isNull, sql } from 'drizzle-orm'
import {
  channelAccounts,
  channelEvents,
  channelListings,
  productVariants,
  products,
} from '@/core/schema'
import { db } from '@/lib/db'

export type ChannelAccount = typeof channelAccounts.$inferSelect

export const channelRepository = {
  listAccounts() {
    return db.select().from(channelAccounts).where(isNull(channelAccounts.deletedAt))
  },

  findAccount(id: string) {
    return db.query.channelAccounts.findFirst({
      where: and(eq(channelAccounts.id, id), isNull(channelAccounts.deletedAt)),
    })
  },

  findAccountByShop(channel: 'shopee' | 'tiktok', externalShopId: string) {
    return db.query.channelAccounts.findFirst({
      where: and(
        eq(channelAccounts.channel, channel),
        eq(channelAccounts.externalShopId, externalShopId),
        isNull(channelAccounts.deletedAt)
      ),
    })
  },

  async upsertAccount(values: typeof channelAccounts.$inferInsert) {
    const existing = await this.findAccountByShop(values.channel, values.externalShopId)
    if (existing) {
      await db.update(channelAccounts).set(values).where(eq(channelAccounts.id, existing.id))
      return existing.id
    }
    const [row] = await db
      .insert(channelAccounts)
      .values(values)
      .returning({ id: channelAccounts.id })
    return row!.id
  },

  async updateAccount(id: string, values: Partial<typeof channelAccounts.$inferInsert>) {
    await db.update(channelAccounts).set(values).where(eq(channelAccounts.id, id))
  },

  async disconnect(id: string) {
    await db
      .update(channelAccounts)
      .set({
        status: 'disconnected',
        accessTokenEnc: null,
        refreshTokenEnc: null,
        deletedAt: sql`now()`,
      })
      .where(eq(channelAccounts.id, id))
  },

  async upsertListing(values: typeof channelListings.$inferInsert) {
    await db
      .insert(channelListings)
      .values(values)
      .onConflictDoUpdate({
        target: [
          channelListings.channelAccountId,
          channelListings.externalItemId,
          channelListings.externalModelId,
        ],
        set: { variantId: values.variantId, updatedAt: sql`now()` },
      })
  },

  listingsForVariants(variantIds: string[]) {
    if (variantIds.length === 0) return Promise.resolve([])
    return db
      .select({
        id: channelListings.id,
        channelAccountId: channelListings.channelAccountId,
        externalItemId: channelListings.externalItemId,
        externalModelId: channelListings.externalModelId,
        stockQty: productVariants.stockQty,
      })
      .from(channelListings)
      .innerJoin(productVariants, eq(productVariants.id, channelListings.variantId))
      .where(inArray(channelListings.variantId, variantIds))
  },

  listingsForAccount(channelAccountId: string) {
    return db
      .select({
        id: channelListings.id,
        externalItemId: channelListings.externalItemId,
        externalModelId: channelListings.externalModelId,
        lastPushedStock: channelListings.lastPushedStock,
        lastPushedAt: channelListings.lastPushedAt,
        syncError: channelListings.syncError,
        sku: productVariants.sku,
        variantName: productVariants.name,
        productName: products.name,
        stockQty: productVariants.stockQty,
        variantId: productVariants.id,
      })
      .from(channelListings)
      .innerJoin(productVariants, eq(productVariants.id, channelListings.variantId))
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(eq(channelListings.channelAccountId, channelAccountId))
  },

  variantByListing(channelAccountId: string, itemId: string, modelId: string) {
    return db
      .select({ variantId: channelListings.variantId })
      .from(channelListings)
      .where(
        and(
          eq(channelListings.channelAccountId, channelAccountId),
          eq(channelListings.externalItemId, itemId),
          eq(channelListings.externalModelId, modelId)
        )
      )
      .then((rows) => rows[0]?.variantId ?? null)
  },

  async markPushed(ids: string[], stockById: Map<string, number>, error: string | null) {
    for (const id of ids) {
      await db
        .update(channelListings)
        .set({
          syncError: error,
          ...(error
            ? {}
            : { lastPushedStock: stockById.get(id) ?? null, lastPushedAt: sql`now()` }),
        })
        .where(eq(channelListings.id, id))
    }
  },

  variantsBySku(skus: string[]) {
    if (skus.length === 0) return Promise.resolve([])
    return db
      .select({ id: productVariants.id, sku: sql<string>`upper(${productVariants.sku})` })
      .from(productVariants)
      .where(
        and(inArray(sql`upper(${productVariants.sku})`, skus), isNull(productVariants.deletedAt))
      )
  },

  async recordEvent(values: typeof channelEvents.$inferInsert) {
    const [row] = await db
      .insert(channelEvents)
      .values(values)
      .onConflictDoNothing()
      .returning({ id: channelEvents.id })
    return row?.id ?? null
  },

  async finishEvent(id: string, error: string | null) {
    await db
      .update(channelEvents)
      .set({
        attempts: sql`${channelEvents.attempts} + 1`,
        ...(error ? { error } : { processedAt: sql`now()`, error: null }),
      })
      .where(eq(channelEvents.id, id))
  },

  pendingEvents(limit = 50) {
    return db
      .select()
      .from(channelEvents)
      .where(and(isNull(channelEvents.processedAt), sql`${channelEvents.attempts} < 5`))
      .orderBy(channelEvents.createdAt)
      .limit(limit)
  },
}
