import 'server-only'
import type { User } from '@/core/schema'
import { AppError, isUniqueViolation } from '@/lib/errors'
import { hashPassword, verifyPassword } from '../auth/password'
import { auditRepository } from '../repositories/audit.repository'
import { passwordResetRepository } from '../repositories/password-reset.repository'
import { userRepository } from '../repositories/user.repository'

let dummyHash: Promise<string> | null = null

export async function authenticate(email: string, password: string) {
  const user = await userRepository.findByEmail(email)
  const valid = await verifyPassword(
    user?.passwordHash ?? (await (dummyHash ??= hashPassword(crypto.randomUUID()))),
    password
  )
  if (!user || !user.passwordHash || !valid || !user.isActive) {
    throw new AppError('unauthorized', 'Email atau kata sandi salah.')
  }
  await userRepository.touchLogin(user.id)
  return user
}

export const listUsers = () => userRepository.list()

export async function createUser(
  actorId: string,
  input: { name: string; email: string; role: User['role']; password: string }
) {
  try {
    const user = await userRepository.create({
      name: input.name,
      email: input.email,
      role: input.role,
      passwordHash: await hashPassword(input.password),
    })
    await auditRepository.record({
      actorId,
      action: 'user.create',
      entityType: 'user',
      entityId: user.id,
    })
    return user
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError('conflict', 'Email sudah terdaftar.')
    throw error
  }
}

export async function updateUser(
  actorId: string,
  id: string,
  input: { role: User['role']; isActive: boolean }
) {
  if (actorId === id)
    throw new AppError('conflict', 'Anda tidak bisa mengubah peran atau status akun sendiri.')
  await userRepository.update(id, input)
  if (!input.isActive) await userRepository.deleteSessionsForUser(id)
  await auditRepository.record({
    actorId,
    action: 'user.update',
    entityType: 'user',
    entityId: id,
    changes: input,
  })
}

async function verifiedUser(userId: string, current: string) {
  const user = await userRepository.findById(userId)
  if (!user?.passwordHash || !(await verifyPassword(user.passwordHash, current))) {
    throw new AppError('validation', 'Kata sandi saat ini salah.')
  }
  return user
}

export async function changePassword(userId: string, current: string, next: string) {
  await verifiedUser(userId, current)
  await userRepository.update(userId, { passwordHash: await hashPassword(next) })
  await userRepository.deleteSessionsForUser(userId)
  await passwordResetRepository.deleteForUser(userId)
  await auditRepository.record({
    actorId: userId,
    action: 'user.password',
    entityType: 'user',
    entityId: userId,
  })
}

export async function changeEmail(userId: string, current: string, email: string) {
  const user = await verifiedUser(userId, current)
  if (user.email === email) {
    throw new AppError('validation', 'Email baru sama dengan email saat ini.')
  }
  try {
    await userRepository.update(userId, { email })
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError('conflict', 'Email sudah terdaftar.')
    throw error
  }
  await passwordResetRepository.deleteForUser(userId)
  await auditRepository.record({
    actorId: userId,
    action: 'user.email',
    entityType: 'user',
    entityId: userId,
  })
}
