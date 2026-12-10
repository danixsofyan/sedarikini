import { NextResponse } from 'next/server'
import { handleRouteError, readJson } from '@/server/http/respond'
import { handleMidtransNotification } from '@/server/services/payment.service'

export async function POST(request: Request) {
  try {
    const payload = await readJson(request, 'webhook.midtrans')
    const outcome = await handleMidtransNotification(payload)
    return NextResponse.json({ data: { outcome } })
  } catch (error) {
    return handleRouteError(error, 'webhook.midtrans', request)
  }
}
