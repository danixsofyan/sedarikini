import { describe, expect, it, vi } from 'vitest'
import { rejectWithoutCronSecret } from '@/server/http/respond'

const SECRET = vi.hoisted(() => 'test-cron-secret-0123456789abcdef')
vi.mock('@/lib/env', async (original) => {
  const actual = await original<typeof import('@/lib/env')>()
  return { env: { ...actual.env, CRON_SECRET: SECRET } }
})

const request = (authorization?: string) =>
  new Request('https://example.com/api/v1/posts/import', {
    method: 'POST',
    headers: authorization ? { authorization } : {},
  })

describe('rejectWithoutCronSecret', () => {
  it('rejects a missing or wrong token and lets the right one through', () => {
    expect(rejectWithoutCronSecret(request())?.status).toBe(401)
    expect(rejectWithoutCronSecret(request('Bearer wrong'))?.status).toBe(401)
    expect(rejectWithoutCronSecret(request(`Bearer ${SECRET}`))).toBeNull()
  })
})
