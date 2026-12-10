import { NextResponse, type NextRequest } from 'next/server'
import { shippingRatesSchema } from '@/core/validators/checkout'
import { LIMITS, enforce } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'
import { handleRouteError, readJson } from '@/server/http/respond'
import { priceLines } from '@/server/services/checkout.service'
import { findArea, quoteShipping } from '@/server/services/shipping.service'

export async function POST(request: NextRequest) {
  try {
    await enforce(`rates:${clientIp(request.headers)}`, LIMITS.publicRead)
    const input = shippingRatesSchema.parse(await readJson(request, 'shipping-rates'))
    const area = await findArea(input.areaId)
    const { subtotal, weightGrams } = await priceLines(input.items)
    const data = await quoteShipping(area, { subtotal, weightGrams })
    return NextResponse.json({ data }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return handleRouteError(error, 'shipping-rates', request)
  }
}
