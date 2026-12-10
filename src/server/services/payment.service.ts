import 'server-only'
import { after } from 'next/server'
import { db } from '@/lib/db'
import { AppError } from '@/lib/errors'
import { logger } from '@/lib/logger'
import {
  getTransactionStatus,
  isMidtransConfigured,
  paymentOutcome,
  verifyNotificationSignature,
  type MidtransStatus,
  type PaymentOutcome,
} from '../integrations/midtrans'
import type { Executor } from '../repositories/inventory.repository'
import { orderRepository } from '../repositories/order.repository'
import { afterStockChange, releaseStock } from './order-stock'
import { trackPurchase } from './tracking.service'

const PAYMENT_STATUSES = [
  'pending',
  'settlement',
  'capture',
  'deny',
  'cancel',
  'expire',
  'refund',
  'failure',
] as const

type Order = NonNullable<Awaited<ReturnType<typeof orderRepository.lockByCode>>>
type Applied = { order: Order; released: string[]; paid: boolean }

function paymentStatus(status: MidtransStatus) {
  return (PAYMENT_STATUSES as readonly string[]).includes(status.transaction_status)
    ? (status.transaction_status as (typeof PAYMENT_STATUSES)[number])
    : 'failure'
}

async function applyOutcome(tx: Executor, order: Order, outcome: PaymentOutcome): Promise<Applied> {
  const unchanged = { order, released: [], paid: false }
  if (order.status !== 'pending_payment') {
    if (outcome === 'paid' && (order.status === 'cancelled' || order.status === 'expired')) {
      logger.error(
        { order_code: order.code, order_status: order.status },
        'payment received for closed order, refund or reopen manually'
      )
    }
    return unchanged
  }
  if (outcome === 'paid') {
    await orderRepository.update(tx, order.id, { status: 'paid', paidAt: new Date() })
    return { order, released: [], paid: true }
  }
  if (outcome !== 'failed' && outcome !== 'expired') return unchanged
  await orderRepository.update(tx, order.id, {
    status: outcome === 'expired' ? 'expired' : 'cancelled',
    cancelledAt: new Date(),
  })
  return { order, released: await releaseStock(tx, order.code), paid: false }
}

function verifiedOrderId(payload: Record<string, unknown>) {
  const orderId = String(payload.order_id ?? '')
  const valid = verifyNotificationSignature({
    orderId,
    statusCode: String(payload.status_code ?? ''),
    grossAmount: String(payload.gross_amount ?? ''),
    signatureKey: String(payload.signature_key ?? ''),
  })
  if (!valid) throw new AppError('unauthorized', 'Invalid signature')
  return orderId
}

export async function handleMidtransNotification(payload: Record<string, unknown>) {
  const orderId = verifiedOrderId(payload)
  const status = await getTransactionStatus(orderId)
  if (!status) throw new AppError('notFound', 'Transaction not found')
  const outcome = paymentOutcome(status)

  const result = await db.transaction(async (tx) => {
    const order = await orderRepository.lockByCode(tx, orderId)
    if (!order) throw new AppError('notFound', 'Order not found')
    if (Number(status.gross_amount) !== order.total) {
      throw new AppError('conflict', 'Gross amount mismatch')
    }
    await orderRepository.upsertPayment(tx, {
      orderId: order.id,
      status: paymentStatus(status),
      method: status.payment_type ?? null,
      providerTransactionId: status.transaction_id ?? null,
      grossAmount: order.total,
      lastNotification: status,
    })
    return applyOutcome(tx, order, outcome)
  })

  afterStockChange(result.released)
  if (result.paid) after(() => trackPurchase(result.order.id))
  logger.info({ order_code: orderId, outcome }, 'midtrans notification processed')
  return outcome
}

async function expireOrder(id: string, code: string) {
  const status = await getTransactionStatus(code)
  if (status && paymentOutcome(status) === 'paid') {
    logger.error({ order_code: code }, 'paid order still pending_payment, check notification')
    return false
  }
  const released = await db.transaction(async (tx) => {
    const order = await orderRepository.lockById(tx, id)
    if (order?.status !== 'pending_payment') return null
    await orderRepository.update(tx, id, { status: 'expired', cancelledAt: new Date() })
    return releaseStock(tx, code)
  })
  if (!released) return false
  afterStockChange(released)
  return true
}

export async function expireStalePendingOrders(limit = 50) {
  if (!isMidtransConfigured()) return 0
  let expired = 0
  for (const { id, code } of await orderRepository.stalePendingWeb(25, limit)) {
    try {
      if (await expireOrder(id, code)) expired++
    } catch (error) {
      logger.error({ err: error, order_code: code }, 'stale order expiry failed')
    }
  }
  return expired
}
