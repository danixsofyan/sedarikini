import { NextResponse } from 'next/server'
import { handleRouteError, rejectWithoutCronSecret } from '@/server/http/respond'
import {
  isShopeeReady,
  reconcileShopee,
  retryPendingEvents,
} from '@/server/services/channel-sync.service'
import { expireStalePendingOrders } from '@/server/services/payment.service'

export async function GET(request: Request) {
  const rejected = rejectWithoutCronSecret(request)
  if (rejected) return rejected
  try {
    const retried = await retryPendingEvents()
    const reconciled = isShopeeReady() ? await reconcileShopee() : []
    const expired = await expireStalePendingOrders()
    return NextResponse.json({ data: { retried, reconciled, expired } })
  } catch (error) {
    return handleRouteError(error, 'cron.daily', request)
  }
}
