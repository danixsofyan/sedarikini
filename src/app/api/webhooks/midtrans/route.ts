import { NextResponse } from 'next/server'
import { handleRouteError } from '@/server/http/respond'
import { handleMidtransNotification } from '@/server/services/payment.service'

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Record<string, unknown>
    const outcome = await handleMidtransNotification(payload)
    return NextResponse.json({ data: { outcome } })
  } catch (error) {
    return handleRouteError(error, 'webhook.midtrans')
  }
}
