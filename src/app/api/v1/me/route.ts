import { NextResponse, type NextRequest } from 'next/server'
import { handleRouteError } from '@/server/http/respond'
import { isGoogleConfigured } from '@/server/integrations/google'
import { currentCustomer } from '@/server/services/customer-auth.service'

export async function GET(request: NextRequest) {
  try {
    const customer = await currentCustomer()
    return NextResponse.json(
      { data: { customer, googleEnabled: isGoogleConfigured() } },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (error) {
    return handleRouteError(error, 'me', request)
  }
}
