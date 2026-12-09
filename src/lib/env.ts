import 'server-only'
import { z } from 'zod'

const isProductionRuntime =
  process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build'

const optional = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined)

const required = isProductionRuntime
  ? z.string().trim().min(1)
  : z
      .string()
      .optional()
      .transform((value) => value?.trim() ?? '')

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  VERCEL_GIT_COMMIT_SHA: optional,
  DATABASE_URL: required,
})

export const env = schema.parse(process.env)
