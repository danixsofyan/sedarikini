import 'server-only'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AppError, ERROR_CODES, errorBody } from '@/lib/errors'
import { logger } from '@/lib/logger'

export function handleRouteError(error: unknown, event: string) {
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
  logger.error({ event, err: error }, 'request failed')
  return NextResponse.json(errorBody(ERROR_CODES.internal, 'Terjadi kesalahan. Coba lagi nanti.'), {
    status: 500,
  })
}
