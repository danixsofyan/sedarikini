import { NextResponse, type NextRequest } from 'next/server'
import { LIMITS, enforce } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'
import { handleRouteError } from '@/server/http/respond'
import { beginGoogleSignIn } from '@/server/services/customer-auth.service'

export async function GET(request: NextRequest) {
  try {
    await enforce(`google-start:${clientIp(request.headers)}`, LIMITS.login)
    const url = await beginGoogleSignIn(request.nextUrl.searchParams.get('next'))
    return NextResponse.redirect(url)
  } catch (error) {
    return handleRouteError(error, 'google-start', request)
  }
}
