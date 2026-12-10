import 'server-only'
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'
import { env } from './env'
import { AppError } from './errors'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12

let cachedKey: Buffer | null = null

function encryptionKey(): Buffer {
  if (cachedKey) return cachedKey
  if (!env.ENCRYPTION_KEY) throw new AppError('notConfigured', 'ENCRYPTION_KEY belum diisi.')
  cachedKey = scryptSync(env.ENCRYPTION_KEY, 'sedarikini-v1', 32)
  return cachedKey
}

export function encrypt(plainText: string): string {
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv)
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64')).join(':')
}

export function decrypt(cipherText: string): string {
  const [iv, tag, data] = cipherText.split(':').map((part) => Buffer.from(part, 'base64'))
  if (!iv || !tag || !data) throw new Error('Invalid ciphertext format')
  const decipher = createDecipheriv(ALGORITHM, encryptionKey(), iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
}

let cachedHashKey: Buffer | null = null

/**
 * Keyed hash of a normalized identifier (email, phone) so encrypted values can still be
 * matched. Without the key the hash cannot be reversed by trying common values.
 */
export function blindIndex(value: string): string {
  if (!env.ENCRYPTION_KEY) throw new AppError('notConfigured', 'ENCRYPTION_KEY belum diisi.')
  cachedHashKey ??= scryptSync(env.ENCRYPTION_KEY, 'sedarikini-hash-v1', 32)
  return createHmac('sha256', cachedHashKey).update(value.trim().toLowerCase()).digest('hex')
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

export function hmacSha256Hex(key: string, value: string): string {
  return createHmac('sha256', key).update(value).digest('hex')
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url')
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}
