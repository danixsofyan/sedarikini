import 'server-only'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { AppError } from '@/lib/errors'
import { logger } from '@/lib/logger'

export type ActionState = {
  error?: string
  message?: string
  details?: { field: string; message: string }[]
}

export async function toActionState(error: unknown): Promise<ActionState> {
  if (error instanceof AppError) return { error: error.message }
  if (error instanceof z.ZodError) {
    return {
      error: (await getTranslations('common'))('invalidForm'),
      details: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    }
  }
  logger.error({ event: 'admin.action_failed', err: error }, 'admin action failed')
  throw error
}

export const text = (formData: FormData, name: string) => String(formData.get(name) ?? '')
export const checked = (formData: FormData, name: string) => formData.get(name) === 'on'
