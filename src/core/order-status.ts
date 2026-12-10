import type { ORDER_STATUSES } from './schema/store'

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const PAID_STATUSES = [
  'paid',
  'processing',
  'shipped',
  'completed',
] as const satisfies readonly OrderStatus[]
