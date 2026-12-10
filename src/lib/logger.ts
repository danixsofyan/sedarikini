import 'server-only'
import pino, { type LoggerOptions } from 'pino'
import { env } from './env'

const options: LoggerOptions = {
  level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
  base: { service: 'sedarikini', env: env.VERCEL_ENV ?? env.NODE_ENV },
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: { level: (label) => ({ level: label }) },
  redact: {
    paths: [
      'password',
      'token',
      'accessToken',
      'refreshToken',
      'authorization',
      'cookie',
      'phone',
      'address',
      'email',
      'secret',
      'clientSecret',
      'client_secret',
      'idToken',
      'id_token',
      'apiKey',
      'api_key',
      '*.password',
      '*.token',
      '*.accessToken',
      '*.refreshToken',
      '*.authorization',
      '*.cookie',
      '*.signature_key',
      '*.phone',
      '*.address',
      '*.email',
      '*.secret',
      '*.clientSecret',
      '*.client_secret',
      '*.idToken',
      '*.id_token',
      '*.apiKey',
      '*.api_key',
      'headers.authorization',
      'headers.cookie',
    ],
    censor: '[REDACTED]',
  },
}

export const logger = pino(options)

export function requestLogger(requestId: string | null, fields: Record<string, unknown> = {}) {
  return logger.child({ request_id: requestId ?? undefined, ...fields })
}
