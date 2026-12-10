import { NextResponse, type NextRequest } from 'next/server'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'
import { requestLogger } from '@/lib/logger'
import { requestId } from '@/lib/request'
import { completeGoogleSignIn } from '@/server/services/customer-auth.service'

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const log = requestLogger(requestId(request.headers), { event: 'auth.google.callback' })
  const started = Date.now()
  try {
    const { next, customerId } = await completeGoogleSignIn(params.get('code'), params.get('state'))
    log.info({ user_id: customerId, duration_ms: Date.now() - started }, 'buyer signed in')
    return NextResponse.redirect(new URL(next, env.APP_URL))
  } catch (error) {
    const fields = {
      google_error: params.get('error') ?? undefined,
      duration_ms: Date.now() - started,
    }
    if (error instanceof AppError)
      log.warn({ ...fields, reason: error.message }, 'sign-in rejected')
    else log.error({ ...fields, err: error }, 'google sign-in failed')
    return NextResponse.redirect(new URL('/checkout?login=gagal', env.APP_URL))
  }
}
