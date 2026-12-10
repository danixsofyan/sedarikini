import { describe, expect, it } from 'vitest'
import {
  compareLabel,
  groupByCategory,
  groupProducts,
  OTHER_CATEGORY,
  priceLabel,
  priceRangeLabel,
  sortProducts,
  type StorefrontVariant,
} from '@/components/storefront/catalog'

function row(over: Partial<StorefrontVariant>): StorefrontVariant {
  return {
    variantId: 'v1',
    productId: 'p1',
    slug: 'kapas',
    productName: 'Kapas',
    variantName: 'Putih',
    sku: 'K-1',
    summary: null,
    category: 'Wajah',
    price: 5_500,
    compareAtPrice: null,
    stockQty: 3,
    createdAt: '2026-01-01T00:00:00.000Z',
    imageKeys: [],
    soldCount: 0,
    ...over,
  }
}

const rows = [
  row({ variantId: 'a1', productId: 'a', price: 7_000, compareAtPrice: 9_000 }),
  row({ variantId: 'a2', productId: 'a', price: 5_000 }),
  row({
    variantId: 'b1',
    productId: 'b',
    slug: 'menspad',
    category: null,
    price: 25_000,
    soldCount: 40,
    createdAt: '2026-03-01T00:00:00.000Z',
  }),
]

describe('storefront catalog', () => {
  it('groups variants into products and categories, with uncategorised last', () => {
    const products = groupProducts(rows)
    expect(products.map((p) => p.variants.length)).toEqual([2, 1])
    expect(groupByCategory(products).map(([name]) => name)).toEqual(['Wajah', OTHER_CATEGORY])
  })

  it('sorts like the Pebisnice storefront', () => {
    const products = groupProducts(rows)
    const ids = (sortBy: Parameters<typeof sortProducts>[1], asc = true) =>
      sortProducts(products, sortBy, asc).map((p) => p.productId)
    expect(ids('popular')).toEqual(['a', 'b'])
    expect(ids('newest')).toEqual(['b', 'a'])
    expect(ids('bestselling')).toEqual(['b', 'a'])
    expect(ids('price', false)).toEqual(['b', 'a'])
  })

  it('labels the cheapest price, the range, and a real discount only', () => {
    const [kapas, menspad] = groupProducts(rows)
    expect(priceLabel(kapas!)).toBe('Rp5.000')
    expect(priceRangeLabel(kapas!)).toBe('Rp5.000 – Rp7.000')
    expect(compareLabel(kapas!)).toBeNull()
    expect(compareLabel(groupProducts([rows[0]!])[0]!)).toBe('Rp9.000')
    expect(priceRangeLabel(menspad!)).toBe('Rp25.000')
  })
})
