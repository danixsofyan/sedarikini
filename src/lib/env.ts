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
})

export const env = schema.parse(process.env)

export const isProduction = env.NODE_ENV === 'production'
