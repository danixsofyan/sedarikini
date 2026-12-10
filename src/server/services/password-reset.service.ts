import 'server-only'
import { randomToken, sha256Hex } from '@/lib/crypto'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { hashPassword } from '../auth/password'
import { isMailConfigured, sendMail } from '../integrations/mailer'
import { auditRepository } from '../repositories/audit.repository'
import { passwordResetRepository } from '../repositories/password-reset.repository'
import { userRepository } from '../repositories/user.repository'

export const RESET_TOKEN_MINUTES = 30

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

function resetMail(to: string, name: string, link: string) {
  const lines = [
    `Halo, ${name}.`,
    'Ada permintaan untuk mengatur ulang kata sandi admin Sedarikini Anda.',
    `Buka tautan ini dalam ${RESET_TOKEN_MINUTES} menit:`,
    link,
    'Jika Anda tidak memintanya, abaikan surel ini. Kata sandi Anda tidak berubah.',
  ]
  const html = lines
    .map((line) =>
      line === link ? `<p><a href="${link}">${link}</a></p>` : `<p>${escapeHtml(line)}</p>`
    )
    .join('')
  return { to, subject: 'Atur ulang kata sandi admin Sedarikini', text: lines.join('\n\n'), html }
}

async function issueResetToken(email: string) {
  const user = await userRepository.findByEmail(email)
  if (!user?.isActive) return
  const token = randomToken()
  await passwordResetRepository.replaceForUser({
    userId: user.id,
    tokenHash: sha256Hex(token),
    expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60_000),
  })
  await sendMail(
    resetMail(user.email, user.name, `${env.APP_URL}/admin/reset-password?token=${token}`)
  )
}

export async function requestPasswordReset(email: string) {
  if (!isMailConfigured()) return
  try {
    await issueResetToken(email)
  } catch (error) {
    logger.error(
      { event: 'auth.reset_request_failed', err: error },
      'password reset request failed'
    )
  }
}

const invalidLink = () =>
  new AppError('validation', 'Tautan atur ulang tidak valid atau sudah kedaluwarsa.')

export async function resetPassword(token: string, password: string) {
  const row = await passwordResetRepository.findByHash(sha256Hex(token))
  if (!row || row.usedAt || row.expiresAt.getTime() <= Date.now()) throw invalidLink()
  if (!(await passwordResetRepository.markUsed(row.id))) throw invalidLink()
  await userRepository.update(row.userId, { passwordHash: await hashPassword(password) })
  await userRepository.deleteSessionsForUser(row.userId)
  await passwordResetRepository.deleteForUser(row.userId)
  await auditRepository.record({
    actorId: row.userId,
    action: 'user.password_reset',
    entityType: 'user',
    entityId: row.userId,
  })
}
