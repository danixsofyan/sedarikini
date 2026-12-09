import 'server-only'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'
import { safeEqual } from '@/lib/crypto'
import { createHash } from 'node:crypto'

const baseUrls = (production: boolean) =>
  production
    ? { snap: 'https://app.midtrans.com/snap/v1/transactions', api: 'https://api.midtrans.com' }
    : {
        snap: 'https://app.sandbox.midtrans.com/snap/v1/transactions',
        api: 'https://api.sandbox.midtrans.com',
      }

function serverKey(): string {
  if (!env.MIDTRANS_SERVER_KEY) {
    throw new AppError('notConfigured', 'Pembayaran belum dikonfigurasi. Hubungi admin toko.')
  }
  return env.MIDTRANS_SERVER_KEY
}

function authHeaders(): Record<string, string> {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Authorization: `Basic ${Buffer.from(`${serverKey()}:`).toString('base64')}`,
  }
}

export const isMidtransConfigured = () => Boolean(env.MIDTRANS_SERVER_KEY)

export type SnapItem = { id: string; name: string; price: number; quantity: number }

export async function createSnapTransaction(input: {
  orderCode: string
  grossAmount: number
  items: SnapItem[]
  customer: { firstName: string; email: string | null; phone: string }
  finishUrl: string
  notificationUrl: string
}): Promise<{ token: string; redirectUrl: string }> {
  const response = await fetch(baseUrls(env.MIDTRANS_IS_PRODUCTION).snap, {
    method: 'POST',
    headers: { ...authHeaders(), 'X-Override-Notification': input.notificationUrl },
    body: JSON.stringify({
      transaction_details: { order_id: input.orderCode, gross_amount: input.grossAmount },
      item_details: input.items.map((item) => ({ ...item, name: item.name.slice(0, 50) })),
      customer_details: {
        first_name: input.customer.firstName.slice(0, 50),
        email: input.customer.email ?? undefined,
        phone: input.customer.phone,
      },
      callbacks: { finish: input.finishUrl },
      expiry: { unit: 'hours', duration: 24 },
    }),
  })
  const data = (await response.json()) as {
    token?: string
    redirect_url?: string
    error_messages?: string[]
  }
  if (!response.ok || !data.token || !data.redirect_url) {
    throw new AppError(
      'upstream',
      `Midtrans menolak transaksi: ${data.error_messages?.join('; ') ?? response.status}`
    )
  }
  return { token: data.token, redirectUrl: data.redirect_url }
}

export type MidtransStatus = {
  order_id: string
  transaction_id?: string
  transaction_status: string
  fraud_status?: string
  payment_type?: string
  gross_amount: string
  status_code: string
}

export async function getTransactionStatus(orderCode: string): Promise<MidtransStatus | null> {
  const response = await fetch(
    `${baseUrls(env.MIDTRANS_IS_PRODUCTION).api}/v2/${encodeURIComponent(orderCode)}/status`,
    { headers: authHeaders() }
  )
  if (response.status === 404) return null
  if (!response.ok) throw new AppError('upstream', `Midtrans status HTTP ${response.status}`)
  const data = (await response.json()) as MidtransStatus
  return data.status_code === '404' ? null : data
}

export async function cancelTransaction(orderCode: string): Promise<void> {
  const response = await fetch(
    `${baseUrls(env.MIDTRANS_IS_PRODUCTION).api}/v2/${encodeURIComponent(orderCode)}/cancel`,
    { method: 'POST', headers: authHeaders() }
  )
  if (!response.ok) throw new AppError('upstream', `Midtrans cancel HTTP ${response.status}`)
}

export function verifyNotificationSignature(input: {
  orderId: string
  statusCode: string
  grossAmount: string
  signatureKey: string
}): boolean {
  const expected = createHash('sha512')
    .update(input.orderId + input.statusCode + input.grossAmount + serverKey())
    .digest('hex')
  return safeEqual(expected, input.signatureKey)
}

export type PaymentOutcome = 'paid' | 'pending' | 'failed' | 'expired' | 'refunded'

export function paymentOutcome(
  status: Pick<MidtransStatus, 'transaction_status' | 'fraud_status'>
): PaymentOutcome {
  switch (status.transaction_status) {
    case 'settlement':
      return 'paid'
    case 'capture':
      return status.fraud_status === 'accept' ? 'paid' : 'pending'
    case 'pending':
    case 'deny':
      return 'pending'
    case 'expire':
      return 'expired'
    case 'refund':
    case 'partial_refund':
      return 'refunded'
    default:
      return 'failed'
  }
}
