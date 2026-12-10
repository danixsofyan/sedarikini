import 'server-only'
import { after } from 'next/server'
import { ORDER_STATUS_LABELS } from '@/core/order-status'
import { canTransition, canonicalPhone, type OrderStatusUpdate } from '@/core/validators/checkout'
import { db } from '@/lib/db'
import { blindIndex, decrypt, encrypt } from '@/lib/crypto'
import { AppError } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { mask } from '@/lib/mask'
import { cancelTransaction } from '../integrations/midtrans'
import { auditRepository } from '../repositories/audit.repository'
import { orderRepository } from '../repositories/order.repository'
import { afterStockChange, releaseStock } from './order-stock'

/** Orders a signed-in buyer placed while signed in or with the same verified email. */
export function listCustomerOrders(customer: { id: string; email: string }) {
  return orderRepository.listForCustomer(customer.id, blindIndex(customer.email))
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
    discount: order.discount,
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

/** The buyer's email; older orders kept it in plain text until the daily cron encrypts it. */
export function orderEmail(order: {
  customerEmail: string | null
  customerEmailEnc: string | null
}): string | null {
  if (order.customerEmailEnc) return decrypt(order.customerEmailEnc)
  return order.customerEmail
}

/** Encrypts plain-text emails and hashes phone numbers left by older orders, a batch at a time. */
export async function protectLegacyContacts(limit = 200): Promise<number> {
  const rows = await orderRepository.unprotectedContacts(limit)
  for (const row of rows) {
    const email = row.customerEmail
    const phone = row.customerPhoneEnc ? decrypt(row.customerPhoneEnc) : null
    await orderRepository.protectContacts(row.id, {
      ...(email && {
        customerEmail: null,
        customerEmailEnc: encrypt(email),
        customerEmailHash: blindIndex(email),
      }),
      ...(phone && { customerPhoneHash: blindIndex(canonicalPhone(phone)) }),
    })
  }
  return rows.length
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
    email: orderEmail(order),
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
        `Status tidak bisa diubah dari ${ORDER_STATUS_LABELS[order.status]} ke ${ORDER_STATUS_LABELS[input.status]}.`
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

export async function dashboardStats() {
  const [byStatus, weekRows, monthRows] = await Promise.all([
    orderRepository.countByStatus(),
    orderRepository.revenueSince(7),
    orderRepository.revenueSince(30),
  ])
  const empty = { total: 0, count: 0 }
  return { byStatus, week: weekRows[0] ?? empty, month: monthRows[0] ?? empty }
}
