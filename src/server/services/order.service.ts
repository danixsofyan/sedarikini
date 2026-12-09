import 'server-only'
import { randomBytes } from 'node:crypto'
import { after } from 'next/server'
import {
  canTransition,
  shippingCost,
  type CheckoutInput,
  type OrderStatusUpdate,
} from '@/core/validators/checkout'
import { db } from '@/lib/db'
import { decrypt, encrypt } from '@/lib/crypto'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { mask } from '@/lib/mask'
import {
  cancelTransaction,
  createSnapTransaction,
  getTransactionStatus,
  isMidtransConfigured,
  paymentOutcome,
  verifyNotificationSignature,
} from '../integrations/midtrans'
import { auditRepository } from '../repositories/audit.repository'
import { inventoryRepository, type Executor } from '../repositories/inventory.repository'
import { orderRepository } from '../repositories/order.repository'
import { productRepository } from '../repositories/product.repository'
import { settingsRepository } from '../repositories/settings.repository'
import { invalidateProducts } from './catalog.service'
import { pushStockToChannels } from './channel-sync.service'
import { trackPurchase } from './tracking.service'

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function newOrderCode(): string {
  const bytes = randomBytes(10)
  return `SDK-${Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('')}`
}

const releaseStock = (tx: Executor, code: string) =>
  inventoryRepository.releaseReference(tx, code, 'web')

function afterStockChange(variantIds: string[]) {
  if (variantIds.length === 0) return
  invalidateProducts()
  after(() => pushStockToChannels(variantIds))
}

export async function checkout(input: CheckoutInput, visitorId: string | null) {
  if (!isMidtransConfigured()) {
    throw new AppError('notConfigured', 'Pembayaran belum dikonfigurasi. Hubungi admin toko.')
  }
  const existing = await orderRepository.findByIdempotencyKey(input.idempotencyKey)
  if (existing) {
    const payment = await orderRepository.payment(existing.id)
    return { code: existing.code, redirectUrl: payment?.redirectUrl ?? null }
  }

  const merged = new Map<string, number>()
  for (const item of input.items)
    merged.set(item.variantId, (merged.get(item.variantId) ?? 0) + item.qty)
  const variants = await productRepository.variantsByIds([...merged.keys()])
  if (variants.length !== merged.size) {
    throw new AppError(
      'conflict',
      'Ada produk di keranjang yang sudah tidak tersedia. Muat ulang keranjang.'
    )
  }

  const settings = await settingsRepository.get()
  const lines = variants.map((variant) => ({ variant, qty: merged.get(variant.id)! }))
  const subtotal = lines.reduce((sum, line) => sum + line.variant.price * line.qty, 0)
  const shipping = shippingCost(subtotal, settings.shippingFlatRate, settings.freeShippingMinimum)
  const code = newOrderCode()

  const order = await db.transaction(async (tx) => {
    const created = await orderRepository.insert(
      tx,
      {
        code,
        channel: 'web',
        status: 'pending_payment',
        customerName: input.name,
        customerEmail: input.email,
        customerPhoneEnc: encrypt(input.phone),
        shippingAddressEnc: encrypt(input.address),
        shippingCity: input.city,
        shippingPostalCode: input.postalCode,
        subtotal,
        shippingCost: shipping,
        total: subtotal + shipping,
        note: input.note,
        visitorId,
        idempotencyKey: input.idempotencyKey,
      },
      lines.map(({ variant, qty }) => ({
        variantId: variant.id,
        productName: variant.productName,
        variantName: variant.name,
        sku: variant.sku,
        unitPrice: variant.price,
        qty,
      }))
    )
    for (const { variant, qty } of lines) {
      await inventoryRepository.move(tx, {
        variantId: variant.id,
        qtyChange: -qty,
        reason: 'order',
        channel: 'web',
        reference: code,
      })
    }
    return created
  })
  afterStockChange(lines.map((line) => line.variant.id))

  try {
    const snap = await createSnapTransaction({
      orderCode: code,
      grossAmount: order.total,
      items: [
        ...lines.map(({ variant, qty }) => ({
          id: variant.sku,
          name: `${variant.productName} - ${variant.name}`,
          price: variant.price,
          quantity: qty,
        })),
        ...(shipping > 0
          ? [{ id: 'ONGKIR', name: 'Ongkos kirim', price: shipping, quantity: 1 }]
          : []),
      ],
      customer: { firstName: input.name, email: input.email, phone: input.phone },
      finishUrl: `${env.APP_URL}/orders/${code}`,
      notificationUrl: `${env.APP_URL}/api/webhooks/midtrans`,
    })
    await orderRepository.upsertPayment(db, {
      orderId: order.id,
      status: 'pending',
      grossAmount: order.total,
      redirectUrl: snap.redirectUrl,
    })
    return { code, redirectUrl: snap.redirectUrl }
  } catch (error) {
    const released = await db.transaction(async (tx) => {
      await orderRepository.update(tx, order.id, { status: 'cancelled', cancelledAt: new Date() })
      return releaseStock(tx, code)
    })
    afterStockChange(released)
    throw error
  }
}

export async function handleMidtransNotification(payload: Record<string, unknown>) {
  const orderId = String(payload.order_id ?? '')
  const valid = verifyNotificationSignature({
    orderId,
    statusCode: String(payload.status_code ?? ''),
    grossAmount: String(payload.gross_amount ?? ''),
    signatureKey: String(payload.signature_key ?? ''),
  })
  if (!valid) throw new AppError('unauthorized', 'Invalid signature')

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
      status: ([
        'pending',
        'settlement',
        'capture',
        'deny',
        'cancel',
        'expire',
        'refund',
        'failure',
      ].includes(status.transaction_status)
        ? status.transaction_status
        : 'failure') as 'pending',
      method: status.payment_type ?? null,
      providerTransactionId: status.transaction_id ?? null,
      grossAmount: order.total,
      lastNotification: status,
    })
    if (order.status !== 'pending_payment') {
      if (outcome === 'paid' && (order.status === 'cancelled' || order.status === 'expired')) {
        logger.error(
          { order_code: order.code, order_status: order.status },
          'payment received for closed order, refund or reopen manually'
        )
      }
      return { order, released: [] as string[], paid: false }
    }
    if (outcome === 'paid') {
      await orderRepository.update(tx, order.id, { status: 'paid', paidAt: new Date() })
      return { order, released: [] as string[], paid: true }
    }
    if (outcome === 'failed' || outcome === 'expired') {
      await orderRepository.update(tx, order.id, {
        status: outcome === 'expired' ? 'expired' : 'cancelled',
        cancelledAt: new Date(),
      })
      return {
        order,
        released: await releaseStock(tx, order.code),
        paid: false,
      }
    }
    return { order, released: [] as string[], paid: false }
  })

  afterStockChange(result.released)
  if (result.paid) after(() => trackPurchase(result.order.id))
  logger.info({ order_code: orderId, outcome }, 'midtrans notification processed')
  return outcome
}

export async function getOrderForCustomer(code: string) {
  const order = await orderRepository.findByCode(code)
  if (!order || order.channel !== 'web') return null
  const [items, payment] = await Promise.all([
    orderRepository.items(order.id),
    orderRepository.payment(order.id),
  ])
  return {
    code: order.code,
    status: order.status,
    customerName: order.customerName,
    phone: order.customerPhoneEnc ? mask(decrypt(order.customerPhoneEnc)) : '',
    city: order.shippingCity,
    subtotal: order.subtotal,
    shippingCost: order.shippingCost,
    total: order.total,
    trackingNumber: order.trackingNumber,
    shippingCourier: order.shippingCourier,
    createdAt: order.createdAt,
    paymentUrl: order.status === 'pending_payment' ? (payment?.redirectUrl ?? null) : null,
    items: items.map((item) => ({
      name: `${item.productName} - ${item.variantName}`,
      qty: item.qty,
      unitPrice: item.unitPrice,
      sku: item.sku,
    })),
  }
}

export const listOrders = (status: string | null) => orderRepository.listForAdmin(status)

export async function getOrderForAdmin(id: string) {
  const order = await orderRepository.findById(id)
  if (!order) return null
  const [items, payment] = await Promise.all([
    orderRepository.items(order.id),
    orderRepository.payment(order.id),
  ])
  return {
    ...order,
    phone: order.customerPhoneEnc ? decrypt(order.customerPhoneEnc) : null,
    address: order.shippingAddressEnc ? decrypt(order.shippingAddressEnc) : null,
    items,
    payment,
  }
}

export async function updateOrderStatus(actorId: string, id: string, input: OrderStatusUpdate) {
  const result = await db.transaction(async (tx) => {
    const order = await orderRepository.lockById(tx, id)
    if (!order) throw new AppError('notFound', 'Pesanan tidak ditemukan.')
    if (order.channel !== 'web') {
      throw new AppError('conflict', 'Status pesanan marketplace diubah di aplikasi marketplace.')
    }
    if (!canTransition(order.status, input.status)) {
      throw new AppError(
        'conflict',
        `Status tidak bisa diubah dari ${order.status} ke ${input.status}.`
      )
    }
    if (input.status === 'shipped' && !input.trackingNumber) {
      throw new AppError('validation', 'Nomor resi wajib diisi saat pesanan dikirim.')
    }
    await orderRepository.update(tx, id, {
      status: input.status,
      ...(input.status === 'shipped'
        ? {
            shippedAt: new Date(),
            trackingNumber: input.trackingNumber,
            shippingCourier: input.shippingCourier,
          }
        : {}),
      ...(input.status === 'cancelled' ? { cancelledAt: new Date() } : {}),
    })
    const released = input.status === 'cancelled' ? await releaseStock(tx, order.code) : []
    return { from: order.status, code: order.code, released }
  })
  await auditRepository.record({
    actorId,
    action: 'order.status',
    entityType: 'order',
    entityId: id,
    changes: { from: result.from, to: input.status },
  })
  afterStockChange(result.released)
  if (result.from === 'pending_payment' && input.status === 'cancelled') {
    after(() =>
      cancelTransaction(result.code).catch((error: unknown) =>
        logger.warn({ err: error, order_code: result.code }, 'midtrans cancel failed')
      )
    )
  }
}

export async function expireStalePendingOrders(limit = 50) {
  if (!isMidtransConfigured()) return 0
  let expired = 0
  for (const { id, code } of await orderRepository.stalePendingWeb(25, limit)) {
    try {
      const status = await getTransactionStatus(code)
      if (status && paymentOutcome(status) === 'paid') {
        logger.error({ order_code: code }, 'paid order still pending_payment, check notification')
        continue
      }
      const released = await db.transaction(async (tx) => {
        const order = await orderRepository.lockById(tx, id)
        if (order?.status !== 'pending_payment') return null
        await orderRepository.update(tx, id, { status: 'expired', cancelledAt: new Date() })
        return releaseStock(tx, code)
      })
      if (!released) continue
      afterStockChange(released)
      expired++
    } catch (error) {
      logger.error({ err: error, order_code: code }, 'stale order expiry failed')
    }
  }
  return expired
}

export async function dashboardStats() {
  const [byStatus, weekRows, monthRows] = await Promise.all([
    orderRepository.countByStatus(),
    orderRepository.revenueSince(7),
    orderRepository.revenueSince(30),
  ])
  const empty = { total: 0, count: 0 }
  return { byStatus, week: weekRows[0] ?? empty, month: monthRows[0] ?? empty }
}
