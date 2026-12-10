import { z } from 'zod'
import { USER_ROLES } from '@/core/schema/core'

const email = z.email('Email tidak valid.').transform((value) => value.toLowerCase())

const password = z.string().min(12, 'Kata sandi minimal 12 karakter.').max(200)

const confirmed = (value: { next: string; confirm: string }) => value.next === value.confirm
const confirmIssue = { message: 'Konfirmasi kata sandi tidak sama.', path: ['confirm'] }

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Kata sandi wajib diisi.').max(200),
})

export const userCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  role: z.enum(USER_ROLES),
  password,
})

export const userUpdateSchema = z.object({
  role: z.enum(USER_ROLES),
  isActive: z.boolean(),
})

export const passwordChangeSchema = z
  .object({ current: z.string().min(1).max(200), next: password, confirm: z.string() })
  .refine(confirmed, confirmIssue)

export const forgotPasswordSchema = z.object({ email })

export const passwordResetSchema = z
  .object({ token: z.string().min(32).max(128), next: password, confirm: z.string() })
  .refine(confirmed, confirmIssue)

export const emailChangeSchema = z.object({ email, current: z.string().min(1).max(200) })
