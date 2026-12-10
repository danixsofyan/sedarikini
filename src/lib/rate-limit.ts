import 'server-only'
import { sql } from 'drizzle-orm'
import { db } from './db'
import { AppError } from './errors'

export const LIMITS = {
  login: { max: 5, windowSeconds: 15 * 60 },
  auth: { max: 10, windowSeconds: 60 },
  write: { max: 10, windowSeconds: 60 },
  publicRead: { max: 60, windowSeconds: 60 },
} as const

type Limit = { max: number; windowSeconds: number }

export async function hit(key: string, limit: Limit) {
  const rows = await db.execute<{ hits: number; window_ends_at: string }>(sql`
    insert into core.rate_limits (key, hits, window_ends_at)
    values (${key}, 1, now() + make_interval(secs => ${limit.windowSeconds}))
    on conflict (key) do update set
      hits = case when core.rate_limits.window_ends_at < now() then 1 else core.rate_limits.hits + 1 end,
      window_ends_at = case when core.rate_limits.window_ends_at < now()
        then excluded.window_ends_at else core.rate_limits.window_ends_at end
    returning hits, window_ends_at`)
  const row = rows[0]
  const hits = Number(row?.hits ?? 0)
  return {
    allowed: hits <= limit.max,
    remaining: Math.max(0, limit.max - hits),
    resetAt: new Date(row?.window_ends_at ?? Date.now()),
  }
}

export function rateLimitHeaders(limit: Limit, result: { remaining: number; resetAt: Date }) {
  return {
    'X-RateLimit-Limit': String(limit.max),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(Math.ceil(result.resetAt.getTime() / 1000)),
  }
}

export async function enforce(key: string, limit: Limit) {
  const result = await hit(key, limit)
  if (!result.allowed) {
    throw new AppError(
      'rateLimited',
      'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.',
      rateLimitHeaders(limit, result)
    )
  }
  return result
}
