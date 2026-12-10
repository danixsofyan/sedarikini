import { NextResponse, type NextRequest } from 'next/server'
import { handleRouteError } from '@/server/http/respond'
import { signOutCustomer } from '@/server/services/customer-auth.service'

export async function POST(request: NextRequest) {
  try {
    await signOutCustomer()
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleRouteError(error, 'customer-logout', request)
  }
}
