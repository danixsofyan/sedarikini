import { describe, expect, it } from 'vitest'
import { canTransition, checkoutSchema, shippingCost } from '@/core/validators/checkout'
import { formatFaqLines, parseFaqLines } from '@/core/validators/common'
import { parseSpecLines, productInputSchema } from '@/core/validators/product'

const variant = {
  id: null,
  sku: 'KAPAS-6',
  name: 'Paket 6',
  price: 35000,
  compareAtPrice: null,
  unitCost: null,
  weightGrams: 80,
  isActive: true,
}

describe('checkout', () => {
  const valid = {
    idempotencyKey: crypto.randomUUID(),
    items: [{ variantId: crypto.randomUUID(), qty: 2 }],
    name: 'Rina',
    email: '',
    phone: '0812-3456-7890',
    address: 'Jl. Cihanjuang No. 10, Parongpong',
    city: 'Bandung Barat',
    postalCode: '40559',
    note: '',
  }

  it('normalizes phone and empty optional fields', () => {
    const parsed = checkoutSchema.parse(valid)
    expect(parsed.phone).toBe('081234567890')
    expect(parsed.email).toBeNull()
    expect(parsed.note).toBeNull()
  })

  it('rejects invalid phone, postal code and empty cart', () => {
    expect(checkoutSchema.safeParse({ ...valid, phone: '12345' }).success).toBe(false)
    expect(checkoutSchema.safeParse({ ...valid, postalCode: '4055' }).success).toBe(false)
    expect(checkoutSchema.safeParse({ ...valid, items: [] }).success).toBe(false)
  })

  it('computes shipping with free threshold', () => {
    const rules = (freeShippingMinimum: number, freeShippingMaximum = 0) => ({
      shippingFlatRate: 15000,
      freeShippingMinimum,
      freeShippingMaximum,
    })
    expect(shippingCost(100000, rules(0))).toBe(15000)
    expect(shippingCost(100000, rules(100000))).toBe(0)
    expect(shippingCost(99999, rules(100000))).toBe(15000)
    expect(shippingCost(50000, rules(50000, 15000))).toBe(0)
    expect(shippingCost(50000, rules(50000, 10000))).toBe(5000)
    expect(shippingCost(49999, rules(50000, 10000))).toBe(15000)
  })

  it('only allows forward order transitions', () => {
    expect(canTransition('paid', 'processing')).toBe(true)
    expect(canTransition('shipped', 'cancelled')).toBe(false)
    expect(canTransition('completed', 'processing')).toBe(false)
  })
})

describe('product', () => {
  const base = {
    name: 'Kapas Wajah',
    slug: 'kapas-wajah',
    summary: '',
    descriptionMarkdown: '',
    category: '',
    specs: {},
    faq: [],
    status: 'draft',
    metaTitle: '',
    metaDescription: '',
  }

  it('rejects duplicate SKUs regardless of case', () => {
    const result = productInputSchema.safeParse({
      ...base,
      variants: [variant, { ...variant, sku: 'kapas-6' }],
    })
    expect(result.success).toBe(false)
  })

  it('rejects compare-at price not above price', () => {
    const result = productInputSchema.safeParse({
      ...base,
      variants: [{ ...variant, compareAtPrice: 30000 }],
    })
    expect(result.success).toBe(false)
  })

  it('accepts a whole-rupiah unit cost and rejects a negative one', () => {
    const ok = productInputSchema.safeParse({
      ...base,
      variants: [{ ...variant, unitCost: '12000' }],
    })
    expect(ok.success && ok.data.variants[0]?.unitCost).toBe(12000)
    const negative = productInputSchema.safeParse({
      ...base,
      variants: [{ ...variant, unitCost: -1 }],
    })
    expect(negative.success).toBe(false)
  })

  it('parses spec and FAQ text formats', () => {
    expect(parseSpecLines('Bahan: katun bambu\nUkuran: 8 cm\nrusak')).toEqual({
      Bahan: 'katun bambu',
      Ukuran: '8 cm',
    })
    const faq = [{ question: 'Bisa dicuci mesin?', answer: 'Bisa, pakai kantong laundry.' }]
    expect(parseFaqLines(formatFaqLines(faq))).toEqual(faq)
  })
})
