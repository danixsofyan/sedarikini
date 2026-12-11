import 'server-only'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { safeEqual } from '@/lib/crypto'
import { env } from '@/lib/env'
import { AppError, ERROR_CODES, errorBody } from '@/lib/errors'
import { requestLogger } from '@/lib/logger'
import { requestId } from '@/lib/request'

export function handleRouteError(error: unknown, event: string, request?: Request) {
  if (error instanceof AppError) {
    return NextResponse.json(errorBody(error.code, error.message), {
      status: error.status,
      headers: error.headers,
    })
  }
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      errorBody(
        ERROR_CODES.validation,
        'Data tidak valid.',
        error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }))
      ),
      { status: 400 }
    )
  }
  const log = requestLogger(request ? requestId(request.headers) : null)
  log.error({ event, err: error }, 'request failed')
  return NextResponse.json(errorBody(ERROR_CODES.internal, 'Terjadi kesalahan. Coba lagi nanti.'), {
    status: 500,
  })
}

/** Returns a 401 response unless the request carries `Authorization: Bearer <CRON_SECRET>`. */
export function rejectWithoutCronSecret(request: Request): NextResponse | null {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
  if (env.CRON_SECRET && safeEqual(token, env.CRON_SECRET)) return null
  return NextResponse.json(errorBody(ERROR_CODES.unauthorized, 'Unauthorized'), { status: 401 })
}

export async function readJson(request: Request, event: string): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => undefined)
  if (typeof body === 'object' && body !== null && !Array.isArray(body)) {
    return body as Record<string, unknown>
  }
  requestLogger(requestId(request.headers)).warn(
    { event, reason: 'invalid_json' },
    'request body is not a json object'
  )
  throw new AppError('validation', 'Isi permintaan harus berupa objek JSON yang valid.')
}

const SUNSET = 'Thu, 10 Jun 2027 00:00:00 GMT'

/** Keeps a moved endpoint answering at its old path until the sunset date. */
export function deprecated<R extends Request>(
  handler: (request: R) => Promise<Response>,
  successor: string
) {
  return async (request: R) => {
    const response = await handler(request)
    response.headers.set('Deprecation', 'true')
    response.headers.set('Sunset', SUNSET)
    response.headers.set('Link', `<${successor}>; rel="successor-version"`)
    return response
  }
}
