import { NextResponse, type NextRequest } from 'next/server'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'
import { requestLogger } from '@/lib/logger'
import { requestId } from '@/lib/request'
import { completeGoogleSignIn } from '@/server/services/customer-auth.service'

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  try {
    const next = await completeGoogleSignIn(params.get('code'), params.get('state'))
    return NextResponse.redirect(new URL(next, env.APP_URL))
  } catch (error) {
    if (!(error instanceof AppError)) {
      requestLogger(requestId(request.headers)).error(
        { event: 'google-callback', err: error },
        'google sign-in failed'
      )
    }
    return NextResponse.redirect(new URL('/checkout?login=gagal', env.APP_URL))
  }
}
