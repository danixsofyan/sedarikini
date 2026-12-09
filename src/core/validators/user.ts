import { z } from 'zod'
import { USER_ROLES } from '@/core/schema/core'

const password = z.string().min(12, 'Kata sandi minimal 12 karakter.').max(200)

export const loginSchema = z.object({
  email: z.email('Email tidak valid.').transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Kata sandi wajib diisi.').max(200),
})

export const userCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email('Email tidak valid.').transform((value) => value.toLowerCase()),
  role: z.enum(USER_ROLES),
  password,
})

export const userUpdateSchema = z.object({
  role: z.enum(USER_ROLES),
  isActive: z.boolean(),
})

export const passwordChangeSchema = z
  .object({ current: z.string().min(1).max(200), next: password, confirm: z.string() })
  .refine((value) => value.next === value.confirm, {
    message: 'Konfirmasi kata sandi tidak sama.',
    path: ['confirm'],
  })
