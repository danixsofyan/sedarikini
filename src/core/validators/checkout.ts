import type { ShippingRules } from './settings'
import { z } from 'zod'
import { nullableText, uuid } from './common'

const items = z
  .array(z.object({ variantId: uuid, qty: z.coerce.number().int().min(1).max(99) }))
  .min(1, 'Keranjang masih kosong.')
  .max(30)

const areaId = z.coerce
  .number({ message: 'Pilih daerah tujuan dari daftar.' })
  .int()
  .positive('Pilih daerah tujuan dari daftar.')

export const shippingRatesSchema = z.object({ items, areaId })

export const areaSearchSchema = z.object({ q: z.string().trim().min(3).max(60) })

/** Indonesian mobile number as digits with the 62 country code, e.g. 6281234567890. */
export const canonicalPhone = (value: string) =>
  `62${value.replace(/\D/g, '').replace(/^(62|0)/, '')}`

export const checkoutSchema = z.object({
  idempotencyKey: uuid,
  items,
  areaId,
  service: z.string().regex(/^[a-z]{1,20}$/, 'Pilih layanan pengiriman.'),
  name: z.string().trim().min(2, 'Nama wajib diisi.').max(80),
  email: z
    .email('Email tidak valid.')
    .max(120)
    .transform((value) => value.toLowerCase())
    .nullable()
    .or(z.literal('').transform(() => null)),
  phone: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s-]/g, ''))
    .pipe(
      z
        .string()
        .regex(/^(\+62|62|0)?8\d{7,12}$/, 'Nomor WhatsApp tidak valid. Contoh: 81234567890.')
        .transform(canonicalPhone)
    ),
  address: z.string().trim().min(10, 'Alamat lengkap wajib diisi.').max(500),
  note: nullableText(300),
})

export type CheckoutInput = z.infer<typeof checkoutSchema>

export const ORDER_TRANSITIONS = {
  pending_payment: ['cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
  expired: [],
} as const

export const orderStatusUpdateSchema = z.object({
  status: z.enum(['processing', 'shipped', 'completed', 'cancelled']),
  trackingNumber: nullableText(60),
  shippingCourier: nullableText(40),
})

export type OrderStatusUpdate = z.infer<typeof orderStatusUpdateSchema>

export function canTransition(from: keyof typeof ORDER_TRANSITIONS, to: string): boolean {
  return (ORDER_TRANSITIONS[from] as readonly string[]).includes(to)
}

/**
 * What the free-shipping promo takes off a shipping fee. The promo applies from
 * `freeShippingMinimum` (0 = no promo) and covers at most `freeShippingMaximum`
 * (0 = the whole fee).
 */
export function shippingDiscount(subtotal: number, fee: number, rules: ShippingRules): number {
  const { freeShippingMinimum, freeShippingMaximum } = rules
  if (freeShippingMinimum <= 0 || subtotal < freeShippingMinimum) return 0
  return freeShippingMaximum > 0 ? Math.min(fee, freeShippingMaximum) : fee
}
