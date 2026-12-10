import 'server-only'
import { randomBytes } from 'node:crypto'
import type { CheckoutInput } from '@/core/validators/checkout'
import { db } from '@/lib/db'
import { blindIndex, encrypt } from '@/lib/crypto'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'
import { createSnapTransaction, isMidtransConfigured } from '../integrations/midtrans'
import { inventoryRepository } from '../repositories/inventory.repository'
import { orderRepository } from '../repositories/order.repository'
import { productRepository } from '../repositories/product.repository'
import { afterStockChange, releaseStock } from './order-stock'
import { findArea, quoteShipping, titleCase, type ShippingOption } from './shipping.service'

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

type Variant = Awaited<ReturnType<typeof productRepository.variantsByIds>>[number]
type Line = { variant: Variant; qty: number }
type Area = Awaited<ReturnType<typeof findArea>>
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
  const lines: Line[] = variants.map((variant) => ({ variant, qty: merged.get(variant.id)! }))
  const subtotal = lines.reduce((sum, line) => sum + line.variant.price * line.qty, 0)
  const weightGrams = lines.reduce((sum, line) => sum + line.variant.weightGrams * line.qty, 0)
  return { lines, subtotal, weightGrams }
}

async function pickShipping(
  input: CheckoutInput,
  area: Area,
  subtotal: number,
  weightGrams: number
) {
  const options = await quoteShipping(area, { subtotal, weightGrams })
  const option = options.find((item) => item.service === input.service)
  if (!option)
    throw new AppError('conflict', 'Pilihan ongkir berubah. Pilih ulang layanan pengiriman.')
  return option
}

type Placement = { area: Area; subtotal: number; shipping: ShippingOption }

type Buyer = { visitorId: string | null; customerId: string | null }

function orderValues(
  input: CheckoutInput,
  { visitorId, customerId }: Buyer,
  code: string,
  { area, subtotal, shipping }: Placement
) {
  return {
    code,
    channel: 'web',
    status: 'pending_payment',
    customerId,
    customerName: input.name,
    customerEmailEnc: input.email ? encrypt(input.email) : null,
    customerEmailHash: input.email ? blindIndex(input.email) : null,
    customerPhoneEnc: encrypt(input.phone),
    customerPhoneHash: blindIndex(input.phone),
    shippingAddressEnc: encrypt(
      `${input.address}, ${titleCase(area.subdistrict)}, ${titleCase(area.district)}`
    ),
    shippingCity: `${titleCase(area.city)}, ${titleCase(area.province)}`,
    shippingPostalCode: area.zipCode,
    shippingCourier: shipping.name,
    shippingService: shipping.service,
    subtotal,
    shippingCost: shipping.price,
    discount: shipping.discount,
    total: subtotal + shipping.price - shipping.discount,
    note: input.note,
    visitorId,
    idempotencyKey: input.idempotencyKey,
  } as const
}

function placeOrder(
  input: CheckoutInput,
  buyer: Buyer,
  code: string,
  lines: Line[],
  placement: Placement
) {
  return db.transaction(async (tx) => {
    const created = await orderRepository.insert(
      tx,
      orderValues(input, buyer, code, placement),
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

async function startPayment(input: CheckoutInput, order: Order, lines: Line[]) {
  const shipping = order.shippingCost - order.discount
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
        ? [
            {
              id: 'SHIPPING',
              name: `Ongkos kirim ${order.shippingCourier ?? ''}`.trim(),
              price: shipping,
              quantity: 1,
            },
          ]
        : []),
    ],
    customer: { firstName: input.name, email: input.email, phone: input.phone },
    finishUrl: `${env.APP_URL}/orders/${order.code}`,
    notificationUrl: `${env.APP_URL}/api/v1/webhooks/midtrans`,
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

export async function checkout(input: CheckoutInput, buyer: Buyer) {
  if (!isMidtransConfigured()) {
    throw new AppError('notConfigured', 'Pembayaran belum dikonfigurasi. Hubungi admin toko.')
  }
  const existing = await orderRepository.findByIdempotencyKey(input.idempotencyKey)
  if (existing) {
    const payment = await orderRepository.payment(existing.id)
    return { code: existing.code, redirectUrl: payment?.redirectUrl ?? null }
  }
  const area = await findArea(input.areaId)
  const { lines, subtotal, weightGrams } = await priceLines(input.items)
  const shipping = await pickShipping(input, area, subtotal, weightGrams)
  const order = await placeOrder(input, buyer, newOrderCode(), lines, {
    area,
    subtotal,
    shipping,
  })
  afterStockChange(lines.map((line) => line.variant.id))
  try {
    return {
      code: order.code,
      redirectUrl: await startPayment(input, order, lines),
    }
  } catch (error) {
    await cancelUnpaid(order)
    throw error
  }
}
