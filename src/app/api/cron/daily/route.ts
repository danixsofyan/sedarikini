import { NextResponse } from 'next/server'
import { safeEqual } from '@/lib/crypto'
import { env } from '@/lib/env'
import { ERROR_CODES, errorBody } from '@/lib/errors'
import { handleRouteError } from '@/server/http/respond'
import {
  isShopeeReady,
  reconcileShopee,
  retryPendingEvents,
} from '@/server/services/channel-sync.service'
import { expireStalePendingOrders } from '@/server/services/payment.service'

export async function GET(request: Request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
  if (!env.CRON_SECRET || !safeEqual(token, env.CRON_SECRET)) {
    return NextResponse.json(errorBody(ERROR_CODES.unauthorized, 'Unauthorized'), { status: 401 })
  }
  try {
    const retried = await retryPendingEvents()
    const reconciled = isShopeeReady() ? await reconcileShopee() : []
    const expired = await expireStalePendingOrders()
    return NextResponse.json({ data: { retried, reconciled, expired } })
  } catch (error) {
    return handleRouteError(error, 'cron.daily', request)
  }
}
