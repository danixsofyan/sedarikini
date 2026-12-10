export const ERROR_CODES = {
  validation: 'SDK-4001',
  unauthorized: 'SDK-4011',
  forbidden: 'SDK-4031',
  notFound: 'SDK-4041',
  conflict: 'SDK-4091',
  outOfStock: 'SDK-4092',
  rateLimited: 'SDK-4291',
  notConfigured: 'SDK-5031',
  upstream: 'SDK-5021',
  internal: 'SDK-5001',
} as const

type ErrorKind = keyof typeof ERROR_CODES

const STATUS: Record<ErrorKind, number> = {
  validation: 400,
  unauthorized: 401,
  forbidden: 403,
  notFound: 404,
  conflict: 409,
  outOfStock: 409,
  rateLimited: 429,
  notConfigured: 503,
  upstream: 502,
  internal: 500,
}

export class AppError extends Error {
  readonly code: string
  readonly status: number
  readonly headers: Record<string, string>

  constructor(kind: ErrorKind, message: string, headers: Record<string, string> = {}) {
    super(message)
    this.name = 'AppError'
    this.code = ERROR_CODES[kind]
    this.status = STATUS[kind]
    this.headers = headers
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === '23505'
  )
}

export function errorBody(
  code: string,
  message: string,
  details?: { field: string; message: string }[]
) {
  return { error: { code, message, ...(details ? { details } : {}) } }
}
