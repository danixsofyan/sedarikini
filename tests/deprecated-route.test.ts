import { describe, expect, it } from 'vitest'
import { deprecated } from '@/server/http/respond'

describe('deprecated', () => {
  it('passes the response through and announces the successor and sunset', async () => {
    const handler = deprecated(
      async () => Response.json({ ok: true }, { status: 201 }),
      '/api/v1/orders'
    )
    const response = await handler(new Request('https://example.com/api/checkout'))
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ ok: true })
    expect(response.headers.get('Deprecation')).toBe('true')
    expect(response.headers.get('Sunset')).toBe('Thu, 10 Jun 2027 00:00:00 GMT')
    expect(response.headers.get('Link')).toBe('</api/v1/orders>; rel="successor-version"')
  })
})
