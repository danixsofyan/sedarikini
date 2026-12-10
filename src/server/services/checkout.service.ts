import 'server-only'
import { randomBytes } from 'node:crypto'
import { shippingCost, type CheckoutInput } from '@/core/validators/checkout'
import { db } from '@/lib/db'
import { encrypt } from '@/lib/crypto'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'
import { createSnapTransaction, isMidtransConfigured } from '../integrations/midtrans'
import { inventoryRepository } from '../repositories/inventory.repository'
import { orderRepository } from '../repositories/order.repository'
import { productRepository } from '../repositories/product.repository'
import { settingsRepository } from '../repositories/settings.repository'
import { afterStockChange, releaseStock } from './order-stock'

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

type Variant = Awaited<ReturnType<typeof productRepository.variantsByIds>>[number]
type Line = { variant: Variant; qty: number }
type Totals = { subtotal: number; shipping: number }
type Order = Awaited<ReturnType<typeof orderRepository.insert>>

export function newOrderCode(): string {
  const bytes = randomBytes(10)
  return `SDK-${Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('')}`
}

export function mergeItems(items: CheckoutInput['items']) {
  const merged = new Map<string, number>()
  for (const item of items) merged.set(item.variantId, (merged.get(item.variantId) ?? 0) + item.qty)
  return merged
}

export async function priceLines(items: CheckoutInput['items']) {
  const merged = mergeItems(items)
  const variants = await productRepository.variantsByIds([...merged.keys()])
  if (variants.length !== merged.size) {
    throw new AppError(
      'conflict',
      'Ada produk di keranjang yang sudah tidak tersedia. Muat ulang keranjang.'
    )
  }
  const settings = await settingsRepository.get()
  const lines: Line[] = variants.map((variant) => ({ variant, qty: merged.get(variant.id)! }))
  const subtotal = lines.reduce((sum, line) => sum + line.variant.price * line.qty, 0)
  const shipping = shippingCost(subtotal, settings.shippingFlatRate, settings.freeShippingMinimum)
  return { lines, totals: { subtotal, shipping } }
}

function placeOrder(
  input: CheckoutInput,
  visitorId: string | null,
  code: string,
  lines: Line[],
  { subtotal, shipping }: Totals
) {
  return db.transaction(async (tx) => {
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
}

async function startPayment(input: CheckoutInput, order: Order, lines: Line[], shipping: number) {
  const snap = await createSnapTransaction({
    orderCode: order.code,
    grossAmount: order.total,
    items: [
      ...lines.map(({ variant, qty }) => ({
        id: variant.sku,
        name: `${variant.productName} - ${variant.name}`,
        price: variant.price,
        quantity: qty,
      })),
      ...(shipping > 0
        ? [{ id: 'SHIPPING', name: 'Ongkos kirim', price: shipping, quantity: 1 }]
        : []),
    ],
    customer: { firstName: input.name, email: input.email, phone: input.phone },
    finishUrl: `${env.APP_URL}/orders/${order.code}`,
    notificationUrl: `${env.APP_URL}/api/webhooks/midtrans`,
  })
  await orderRepository.upsertPayment(db, {
    orderId: order.id,
    status: 'pending',
    grossAmount: order.total,
    redirectUrl: snap.redirectUrl,
  })
  return snap.redirectUrl
}

async function cancelUnpaid(order: Order) {
  const released = await db.transaction(async (tx) => {
    await orderRepository.update(tx, order.id, { status: 'cancelled', cancelledAt: new Date() })
    return releaseStock(tx, order.code)
  })
  afterStockChange(released)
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
  const { lines, totals } = await priceLines(input.items)
  const order = await placeOrder(input, visitorId, newOrderCode(), lines, totals)
  afterStockChange(lines.map((line) => line.variant.id))
  try {
    return {
      code: order.code,
      redirectUrl: await startPayment(input, order, lines, totals.shipping),
    }
  } catch (error) {
    await cancelUnpaid(order)
    throw error
  }
}
