import 'server-only'
import { z } from 'zod'

const isProductionRuntime =
  process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build'

const DEVELOPMENT_APP_URL = 'http://localhost:3000'

const optional = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined)

const flag = z
  .string()
  .optional()
  .transform((value) => value?.trim() === 'true')

const required = isProductionRuntime
  ? z.string().trim().min(1)
  : z
      .string()
      .optional()
      .transform((value) => value?.trim() ?? '')

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  VERCEL_ENV: optional,
  VERCEL_GIT_COMMIT_SHA: optional,
  GIT_COMMIT_SHA: optional,
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),

  DATABASE_URL: required,
  APP_URL: required.transform((value) => (value || DEVELOPMENT_APP_URL).replace(/\/+$/, '')),
  ENCRYPTION_KEY: required,
  CRON_SECRET: required,

  MIDTRANS_SERVER_KEY: optional,
  MIDTRANS_IS_PRODUCTION: flag,

  JNE_API_URL: optional,
  JNE_USERNAME: optional,
  JNE_API_KEY: optional,
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,

  META_CAPI_ACCESS_TOKEN: optional,
  TIKTOK_EVENTS_ACCESS_TOKEN: optional,

  SHOPEE_PARTNER_ID: optional,
  SHOPEE_PARTNER_KEY: optional,
  SHOPEE_API_BASE_URL: optional,

  STORAGE_ENDPOINT: required,
  STORAGE_REGION: required,
  STORAGE_BUCKET: required,
  STORAGE_ACCESS_KEY_ID: required,
  STORAGE_SECRET_ACCESS_KEY: required,
  STORAGE_PREFIX: z.string().trim().default(''),

  SMTP_HOST: optional,
  SMTP_PORT: optional
    .transform((value) => (value === undefined ? undefined : Number(value)))
    .pipe(z.number().int().min(1).max(65535).optional()),
  SMTP_USER: optional,
  SMTP_PASSWORD: optional,
  MAIL_FROM: optional,
})

const SMTP_KEYS = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'MAIL_FROM'] as const

export const env = schema
  .superRefine((value, context) => {
    const set = SMTP_KEYS.filter((key) => value[key] !== undefined)
    if (set.length > 0 && set.length < SMTP_KEYS.length) {
      context.addIssue({
        code: 'custom',
        message: `Set all of ${SMTP_KEYS.join(', ')} or none of them`,
        path: SMTP_KEYS.filter((key) => value[key] === undefined),
      })
    }
  })
  .parse(process.env)

export const isProduction = env.NODE_ENV === 'production'
