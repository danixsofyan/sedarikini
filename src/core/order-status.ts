import type { ORDER_STATUSES } from './schema/store'

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const PAID_STATUSES = [
  'paid',
  'processing',
  'shipped',
  'completed',
] as const satisfies readonly OrderStatus[]

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Menunggu pembayaran',
  paid: 'Dibayar',
  processing: 'Dikemas',
  shipped: 'Dikirim',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
  expired: 'Kedaluwarsa',
}
