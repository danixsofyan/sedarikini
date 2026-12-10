import { NextResponse } from 'next/server'
import { handleRouteError } from '@/server/http/respond'
import { receiveShopeePush } from '@/server/services/channel-sync.service'

export async function POST(request: Request) {
  try {
    const rawBody = await request.text()
    await receiveShopeePush(rawBody, request.headers.get('authorization') ?? '')
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleRouteError(error, 'webhook.shopee', request)
  }
}
