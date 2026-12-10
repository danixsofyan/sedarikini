import { NextResponse, type NextRequest } from 'next/server'
import { checkoutSchema } from '@/core/validators/checkout'
import { LIMITS, enforce } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'
import { handleRouteError, readJson } from '@/server/http/respond'
import { visitorId } from '@/server/http/visitor'
import { checkout } from '@/server/services/checkout.service'
import { currentCustomer } from '@/server/services/customer-auth.service'

export async function POST(request: NextRequest) {
  try {
    await enforce(`checkout:${clientIp(request.headers)}`, LIMITS.write)
    const body = await readJson(request, 'checkout')
    const idempotencyKey = request.headers.get('idempotency-key') ?? body.idempotencyKey
    const input = checkoutSchema.parse({ ...body, idempotencyKey })
    const [visitor, customer] = await Promise.all([visitorId(), currentCustomer()])
    const data = await checkout(input, { visitorId: visitor, customerId: customer?.id ?? null })
    return NextResponse.json({ data }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return handleRouteError(error, 'checkout', request)
  }
}
