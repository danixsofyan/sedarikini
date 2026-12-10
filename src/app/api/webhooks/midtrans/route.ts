import { deprecated } from '@/server/http/respond'
import { POST as notify } from '../../v1/webhooks/midtrans/route'

export const POST = deprecated(notify, '/api/v1/webhooks/midtrans')
