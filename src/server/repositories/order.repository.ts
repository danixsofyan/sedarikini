import 'server-only'
import { and, desc, eq, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm'
import { PAID_STATUSES } from '@/core/order-status'
import { orderItems, orders, payments } from '@/core/schema'
import { db } from '@/lib/db'
import type { Executor } from './inventory.repository'

export type NewOrder = typeof orders.$inferInsert
export type NewOrderItem = Omit<typeof orderItems.$inferInsert, 'orderId'>

export const orderRepository = {
  async insert(tx: Executor, order: NewOrder, items: NewOrderItem[]) {
    const [row] = await tx.insert(orders).values(order).returning()
    await tx.insert(orderItems).values(
      items.map((item) => ({
        ...item,
        orderId: row!.id,
        unitCost:
          item.unitCost ??
          (item.variantId
            ? sql`(select unit_cost from store.product_variants where id = ${item.variantId})`
            : null),
      }))
    )
    return row!
  },

  findByIdempotencyKey(key: string) {
    return db.query.orders.findFirst({ where: eq(orders.idempotencyKey, key) })
  },

  findByCode(code: string) {
    return db.query.orders.findFirst({
      where: and(eq(orders.code, code), isNull(orders.deletedAt)),
    })
  },

  listForCustomer(customerId: string, emailHash: string, limit = 50) {
    return db
      .select({
        code: orders.code,
        status: orders.status,
        total: orders.total,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(
        and(
          eq(orders.channel, 'web'),
          isNull(orders.deletedAt),
          or(eq(orders.customerId, customerId), eq(orders.customerEmailHash, emailHash))
        )
      )
      .orderBy(desc(orders.createdAt))
      .limit(limit)
  },

  findByExternal(channel: 'shopee' | 'tiktok', externalOrderId: string) {
    return db.query.orders.findFirst({
      where: and(eq(orders.channel, channel), eq(orders.externalOrderId, externalOrderId)),
    })
  },

  async lockByCode(tx: Executor, code: string) {
    const [row] = await tx.select().from(orders).where(eq(orders.code, code)).for('update')
    return row ?? null
  },

  async lockById(tx: Executor, id: string) {
    const [row] = await tx.select().from(orders).where(eq(orders.id, id)).for('update')
    return row ?? null
  },

  items(orderId: string, tx: Executor | typeof db = db) {
    return tx.select().from(orderItems).where(eq(orderItems.orderId, orderId))
  },

  async update(tx: Executor, id: string, values: Partial<NewOrder>) {
    await tx.update(orders).set(values).where(eq(orders.id, id))
  },

  async upsertPayment(
    tx: Executor | typeof db,
    values: Omit<typeof payments.$inferInsert, 'provider'> & { provider?: string }
  ) {
    await tx
      .insert(payments)
      .values({ provider: 'midtrans', ...values })
      .onConflictDoUpdate({
        target: [payments.orderId, payments.provider],
        set: {
          status: values.status,
          method: values.method,
          providerTransactionId: values.providerTransactionId,
          lastNotification: values.lastNotification,
          ...(values.redirectUrl ? { redirectUrl: values.redirectUrl } : {}),
          updatedAt: sql`now()`,
        },
      })
  },

  payment(orderId: string) {
    return db.query.payments.findFirst({ where: eq(payments.orderId, orderId) })
  },

  stalePendingWeb(olderThanHours: number, limit: number) {
    return db
      .select({ id: orders.id, code: orders.code })
      .from(orders)
      .where(
        and(
          eq(orders.channel, 'web'),
          eq(orders.status, 'pending_payment'),
          lt(orders.createdAt, new Date(Date.now() - olderThanHours * 3_600_000))
        )
      )
      .orderBy(orders.createdAt)
      .limit(limit)
  },

  listForAdmin(status: string | null, limit = 100) {
    return db
      .select({
        id: orders.id,
        code: orders.code,
        channel: orders.channel,
        status: orders.status,
        customerName: orders.customerName,
        total: orders.total,
        createdAt: orders.createdAt,
        itemCount:
          sql<number>`(select coalesce(sum(qty), 0) from store.order_items i where i.order_id = orders.id)`.mapWith(
            Number
          ),
      })
      .from(orders)
      .where(
        and(
          isNull(orders.deletedAt),
          status ? eq(orders.status, status as NewOrder['status'] & string) : undefined
        )
      )
      .orderBy(desc(orders.createdAt))
      .limit(limit)
  },

  unprotectedContacts(limit: number) {
    return db
      .select({
        id: orders.id,
        customerEmail: orders.customerEmail,
        customerPhoneEnc: orders.customerPhoneEnc,
      })
      .from(orders)
      .where(
        or(
          isNotNull(orders.customerEmail),
          and(isNotNull(orders.customerPhoneEnc), isNull(orders.customerPhoneHash))
        )
      )
      .limit(limit)
  },

  async protectContacts(id: string, values: Partial<NewOrder>) {
    await db.update(orders).set(values).where(eq(orders.id, id))
  },

  findById(id: string) {
    return db.query.orders.findFirst({ where: and(eq(orders.id, id), isNull(orders.deletedAt)) })
  },

  countByStatus() {
    return db
      .select({ status: orders.status, count: sql<number>`count(*)`.mapWith(Number) })
      .from(orders)
      .where(isNull(orders.deletedAt))
      .groupBy(orders.status)
  },

  revenueSince(days: number) {
    return db
      .select({
        total: sql<number>`coalesce(sum(${orders.total}), 0)`.mapWith(Number),
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(orders)
      .where(
        and(
          isNull(orders.deletedAt),
          inArray(orders.status, [...PAID_STATUSES]),
          sql`${orders.createdAt} >= now() - make_interval(days => ${days})`
        )
      )
  },
}
