import { NextResponse, type NextRequest } from 'next/server'
import { checkoutSchema } from '@/core/validators/checkout'
import { AppError } from '@/lib/errors'
import { LIMITS, enforce } from '@/lib/rate-limit'
import { requestLogger } from '@/lib/logger'
import { clientIp, requestId } from '@/lib/request'
import { handleRouteError, readJson } from '@/server/http/respond'
import { visitorId } from '@/server/http/visitor'
import { checkout } from '@/server/services/checkout.service'
import { currentCustomer } from '@/server/services/customer-auth.service'

export async function POST(request: NextRequest) {
  try {
    await enforce(`checkout:${clientIp(request.headers)}`, LIMITS.write)
    const customer = await currentCustomer()
    if (!customer) throw new AppError('unauthorized', 'Masuk dengan Google dulu untuk memesan.')
    const body = await readJson(request, 'checkout')
    const idempotencyKey = request.headers.get('idempotency-key') ?? body.idempotencyKey
    const input = checkoutSchema.parse({ ...body, email: customer.email, idempotencyKey })
    const started = Date.now()
    const data = await checkout(input, { visitorId: await visitorId(), customerId: customer.id })
    requestLogger(requestId(request.headers)).info(
      {
        event: 'order.create',
        order_code: data.code,
        user_id: customer.id,
        duration_ms: Date.now() - started,
      },
      'web order created'
    )
    return NextResponse.json({ data }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return handleRouteError(error, 'checkout', request)
  }
}
