import { NextResponse, type NextRequest } from 'next/server'
import { areaSearchSchema } from '@/core/validators/checkout'
import { LIMITS, enforce } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'
import { handleRouteError } from '@/server/http/respond'
import { searchAreas } from '@/server/services/shipping.service'

export async function GET(request: NextRequest) {
  try {
    await enforce(`areas:${clientIp(request.headers)}`, LIMITS.publicRead)
    const { q } = areaSearchSchema.parse({ q: request.nextUrl.searchParams.get('q') ?? '' })
    const data = await searchAreas(q)
    return NextResponse.json(
      { data },
      { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=86400' } }
    )
  } catch (error) {
    return handleRouteError(error, 'shipping-areas', request)
  }
}
