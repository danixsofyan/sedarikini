import { describe, expect, it, vi } from 'vitest'

const execute = vi.hoisted(() => vi.fn())
vi.mock('@/lib/db', () => ({ db: { execute } }))

const { enforce, hit } = await import('@/lib/rate-limit')
const { handleRouteError } = await import('@/server/http/respond')

const LIMIT = { max: 2, windowSeconds: 60 }
const RESET = '2026-12-10T03:00:00.000Z'

describe('rate limit', () => {
  it('counts hits against the limit', async () => {
    execute.mockResolvedValueOnce([{ hits: 2, window_ends_at: RESET }])
    expect(await hit('k', LIMIT)).toEqual({
      allowed: true,
      remaining: 0,
      resetAt: new Date(RESET),
    })
  })

  it('answers 429 with the X-RateLimit headers once the limit is exceeded', async () => {
    execute.mockResolvedValueOnce([{ hits: 3, window_ends_at: RESET }])
    const error = await enforce('k', LIMIT).catch((caught: unknown) => caught)
    const response = handleRouteError(error, 'test')
    expect(response.status).toBe(429)
    expect(response.headers.get('X-RateLimit-Limit')).toBe('2')
    expect(response.headers.get('X-RateLimit-Remaining')).toBe('0')
    expect(response.headers.get('X-RateLimit-Reset')).toBe(String(new Date(RESET).getTime() / 1000))
  })
})
