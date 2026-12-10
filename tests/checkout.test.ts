import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  variantsByIds: vi.fn(),
  settings: vi.fn(),
}))

vi.mock('@/lib/db', () => ({ db: {} }))
vi.mock('@/server/repositories/product.repository', () => ({
  productRepository: { variantsByIds: mocks.variantsByIds },
}))
vi.mock('@/server/repositories/settings.repository', () => ({
  settingsRepository: { get: mocks.settings },
}))
vi.mock('@/server/services/order-stock', () => ({
  afterStockChange: vi.fn(),
  releaseStock: vi.fn(),
}))

const { newOrderCode, priceLines } = await import('@/server/services/checkout.service')

const A = '00000000-0000-4000-8000-00000000000a'
const B = '00000000-0000-4000-8000-00000000000b'
const variant = (id: string, price: number) => ({ id, price, name: 'Putih', sku: id })

describe('priceLines', () => {
  beforeEach(() => {
    mocks.settings.mockResolvedValue({ shippingFlatRate: 15_000, freeShippingMinimum: 100_000 })
  })

  it('merges repeated variants and adds flat shipping below the free minimum', async () => {
    mocks.variantsByIds.mockResolvedValue([variant(A, 10_000), variant(B, 25_000)])
    const { lines, totals } = await priceLines([
      { variantId: A, qty: 2 },
      { variantId: B, qty: 1 },
      { variantId: A, qty: 1 },
    ])
    expect(lines.map((line) => line.qty)).toEqual([3, 1])
    expect(totals).toEqual({ subtotal: 55_000, shipping: 15_000 })
  })

  it('ships free from the minimum subtotal', async () => {
    mocks.variantsByIds.mockResolvedValue([variant(A, 50_000)])
    const { totals } = await priceLines([{ variantId: A, qty: 2 }])
    expect(totals).toEqual({ subtotal: 100_000, shipping: 0 })
  })

  it('answers 409 when a variant is no longer available', async () => {
    mocks.variantsByIds.mockResolvedValue([variant(A, 10_000)])
    await expect(
      priceLines([
        { variantId: A, qty: 1 },
        { variantId: B, qty: 1 },
      ])
    ).rejects.toMatchObject({ status: 409 })
  })
})

describe('newOrderCode', () => {
  it('uses the SDK- prefix and ten unambiguous characters', () => {
    const codes = Array.from({ length: 200 }, newOrderCode)
    for (const code of codes) expect(code).toMatch(/^SDK-[A-HJ-NP-Z2-9]{10}$/)
    expect(new Set(codes).size).toBe(codes.length)
  })
})
