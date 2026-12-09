import { NextResponse, type NextRequest } from 'next/server'
import { AppError } from '@/lib/errors'
import { LIMITS, enforce } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'
import { handleRouteError } from '@/server/http/respond'
import { visitorId } from '@/server/http/visitor'
import {
  chatMessageSchema,
  sendVisitorMessage,
  visitorThread,
} from '@/server/services/chat.service'

const noStore = { 'Cache-Control': 'no-store' }

export async function GET(request: NextRequest) {
  try {
    const visitor = await visitorId()
    if (!visitor) return NextResponse.json({ data: { messages: [] } }, { headers: noStore })
    await enforce(`chat-read:${visitor}`, LIMITS.publicRead)
    const sinceParam = request.nextUrl.searchParams.get('since')
    const since = sinceParam ? new Date(sinceParam) : undefined
    const data = await visitorThread(
      visitor,
      since && !Number.isNaN(since.getTime()) ? since : undefined
    )
    return NextResponse.json({ data }, { headers: noStore })
  } catch (error) {
    return handleRouteError(error, 'chat.read')
  }
}

export async function POST(request: NextRequest) {
  try {
    const visitor = await visitorId()
    if (!visitor) throw new AppError('validation', 'Aktifkan cookie untuk memakai chat.')
    await enforce(`chat:${clientIp(request.headers)}`, LIMITS.chat)
    const { body } = chatMessageSchema.parse(await request.json())
    const data = await sendVisitorMessage(visitor, body)
    return NextResponse.json({ data }, { status: 201, headers: noStore })
  } catch (error) {
    return handleRouteError(error, 'chat.send')
  }
}
