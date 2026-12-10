import { deprecated } from '@/server/http/respond'
import { POST as createOrder } from '../v1/orders/route'

export const POST = deprecated(createOrder, '/api/v1/orders')
