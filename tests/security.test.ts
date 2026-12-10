import { createHash, createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { decrypt, encrypt, safeEqual } from '@/lib/crypto'
import { renderMarkdown } from '@/lib/markdown'
import { mask } from '@/lib/mask'
import { paymentOutcome, verifyNotificationSignature } from '@/server/integrations/midtrans'
import { signPublic, verifyPush } from '@/server/integrations/shopee/signing'

describe('crypto', () => {
  it('round-trips and uses a fresh IV per call', () => {
    const a = encrypt('Jl. Merdeka 1')
    const b = encrypt('Jl. Merdeka 1')
    expect(a).not.toBe(b)
    expect(decrypt(a)).toBe('Jl. Merdeka 1')
  })

  it('rejects tampered ciphertext', () => {
    const [iv, tag, data] = encrypt('081234567890').split(':')
    const bytes = Buffer.from(data!, 'base64')
    bytes[0] = bytes[0]! ^ 1
    const tampered = [iv, tag, bytes.toString('base64')].join(':')
    expect(() => decrypt(tampered)).toThrow()
  })

  it('compares strings of different length safely', () => {
    expect(safeEqual('abc', 'abcd')).toBe(false)
    expect(safeEqual('abc', 'abc')).toBe(true)
  })
})

describe('mask', () => {
  it('keeps only the edges visible', () => {
    expect(mask('081234567890')).toBe('081******890')
    expect(mask('abc')).toBe('***')
    expect(mask(null)).toBe('')
  })
})

describe('markdown', () => {
  it('strips scripts, event handlers and javascript links', () => {
    const html = renderMarkdown(
      '<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n<img src="https://a.test/i.png" onerror="alert(1)">'
    )
    expect(html).not.toContain('<script')
    expect(html).not.toContain('javascript:')
    expect(html).not.toContain('onerror')
    expect(html).toContain('loading="lazy"')
  })

  it('adds rel to links', () => {
    expect(renderMarkdown('[Sedarikini](https://sedarikini.my.id)')).toContain(
      'rel="noopener noreferrer"'
    )
  })
})

describe('midtrans', () => {
  const sign = (orderId: string, status: string, gross: string) =>
    createHash('sha512').update(`${orderId}${status}${gross}unit-test-server-key`).digest('hex')

  it('accepts a valid notification signature only', () => {
    const base = { orderId: 'SDK-ABCDEFGHJK', statusCode: '200', grossAmount: '50000.00' }
    expect(
      verifyNotificationSignature({
        ...base,
        signatureKey: sign('SDK-ABCDEFGHJK', '200', '50000.00'),
      })
    ).toBe(true)
    expect(
      verifyNotificationSignature({ ...base, signatureKey: sign('SDK-ABCDEFGHJK', '200', '1.00') })
    ).toBe(false)
  })

  it('maps transaction status to outcome', () => {
    expect(paymentOutcome({ transaction_status: 'settlement' })).toBe('paid')
    expect(paymentOutcome({ transaction_status: 'capture', fraud_status: 'accept' })).toBe('paid')
    expect(paymentOutcome({ transaction_status: 'capture', fraud_status: 'challenge' })).toBe(
      'pending'
    )
    expect(paymentOutcome({ transaction_status: 'expire' })).toBe('expired')
    expect(paymentOutcome({ transaction_status: 'deny' })).toBe('pending')
    expect(paymentOutcome({ transaction_status: 'cancel' })).toBe('failed')
  })
})

describe('shopee signing', () => {
  it('signs public calls as HMAC-SHA256 of partner id, path and timestamp', () => {
    const expected = createHmac('sha256', 'key')
      .update('1001/api/v2/shop/auth_partner1700000000')
      .digest('hex')
    expect(signPublic('1001', 'key', '/api/v2/shop/auth_partner', 1700000000)).toBe(expected)
  })

  it('verifies push authorization', () => {
    const url = 'https://sedarikini.my.id/api/webhooks/shopee'
    const body = '{"code":3}'
    const good = createHmac('sha256', 'key').update(`${url}|${body}`).digest('hex')
    expect(verifyPush('key', url, body, good)).toBe(true)
    expect(verifyPush('key', url, '{"code":4}', good)).toBe(false)
    expect(verifyPush('key', url, body, '')).toBe(false)
  })
})
