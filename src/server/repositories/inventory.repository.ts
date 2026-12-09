import 'server-only'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { inventoryMovements, productVariants, users } from '@/core/schema'
import { db } from '@/lib/db'
import { AppError } from '@/lib/errors'

export type Executor = Parameters<Parameters<typeof db.transaction>[0]>[0]

export type MovementInput = {
  variantId: string
  qtyChange?: number
  setTo?: number
  reason: 'order' | 'cancel' | 'restock' | 'adjustment' | 'marketplace'
  channel?: 'web' | 'shopee' | 'tiktok' | null
  reference?: string | null
  note?: string | null
  actorId?: string | null
}

export const inventoryRepository = {
  async move(tx: Executor, input: MovementInput) {
    const [variant] = await tx
      .select({ stockQty: productVariants.stockQty, sku: productVariants.sku })
      .from(productVariants)
      .where(eq(productVariants.id, input.variantId))
      .for('update')
    if (!variant) throw new AppError('notFound', 'Varian produk tidak ditemukan.')
    const change =
      input.setTo !== undefined ? input.setTo - variant.stockQty : (input.qtyChange ?? 0)
    if (change === 0)
      return { variantId: input.variantId, stockQty: variant.stockQty, changed: false }
    const after = variant.stockQty + change
    if (after < 0) {
      throw new AppError(
        'outOfStock',
        `Stok ${variant.sku} tidak cukup (sisa ${variant.stockQty}).`
      )
    }
    await tx
      .update(productVariants)
      .set({ stockQty: after })
      .where(eq(productVariants.id, input.variantId))
    await tx.insert(inventoryMovements).values({
      variantId: input.variantId,
      qtyChange: change,
      qtyAfter: after,
      reason: input.reason,
      channel: input.channel ?? null,
      reference: input.reference ?? null,
      note: input.note ?? null,
      createdBy: input.actorId ?? null,
    })
    return { variantId: input.variantId, stockQty: after, changed: true }
  },

  async releaseReference(
    tx: Executor,
    reference: string,
    channel: NonNullable<MovementInput['channel']>
  ) {
    const outstanding = await tx
      .select({
        variantId: inventoryMovements.variantId,
        qty: sql<number>`-sum(${inventoryMovements.qtyChange})`.mapWith(Number),
      })
      .from(inventoryMovements)
      .where(
        and(
          eq(inventoryMovements.reference, reference),
          inArray(inventoryMovements.reason, ['order', 'marketplace', 'cancel'])
        )
      )
      .groupBy(inventoryMovements.variantId)
    const touched: string[] = []
    for (const { variantId, qty } of outstanding) {
      if (qty <= 0) continue
      await inventoryRepository.move(tx, {
        variantId,
        qtyChange: qty,
        reason: 'cancel',
        channel,
        reference,
      })
      touched.push(variantId)
    }
    return touched
  },

  history(variantId: string, limit = 50) {
    return db
      .select({
        id: inventoryMovements.id,
        qtyChange: inventoryMovements.qtyChange,
        qtyAfter: inventoryMovements.qtyAfter,
        reason: inventoryMovements.reason,
        channel: inventoryMovements.channel,
        reference: inventoryMovements.reference,
        note: inventoryMovements.note,
        createdAt: inventoryMovements.createdAt,
        actorName: sql<string | null>`${users.name}`,
      })
      .from(inventoryMovements)
      .leftJoin(users, eq(users.id, inventoryMovements.createdBy))
      .where(eq(inventoryMovements.variantId, variantId))
      .orderBy(desc(inventoryMovements.createdAt))
      .limit(limit)
  },
}
