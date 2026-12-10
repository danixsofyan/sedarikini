import { describe, expect, it } from 'vitest'
import { cartCount, type CartLine } from '@/components/site/cart-store'
import {
  compareLabel,
  groupByCategory,
  groupProducts,
  OTHER_CATEGORY,
  priceLabel,
  priceRangeLabel,
  singleVariant,
  sortProducts,
  topCategories,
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
    expect(ids('popular')).toEqual(['b', 'a'])
    expect(ids('newest')).toEqual(['b', 'a'])
    expect(ids('price', false)).toEqual(['b', 'a'])
  })

  it('ranks popular by units sold, then by the newest product', () => {
    const products = groupProducts([
      row({ productId: 'old', soldCount: 5, createdAt: '2026-01-01T00:00:00.000Z' }),
      row({ productId: 'new', soldCount: 5, createdAt: '2026-02-01T00:00:00.000Z' }),
      row({ productId: 'top', soldCount: 9, createdAt: '2025-12-01T00:00:00.000Z' }),
    ])
    expect(sortProducts(products, 'popular', true).map((p) => p.productId)).toEqual([
      'top',
      'new',
      'old',
    ])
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

describe('storefront helpers', () => {
  it('returns the only variant, or null when there are several', () => {
    const [kapas, menspad] = groupProducts(rows)
    expect(singleVariant(kapas!)).toBeNull()
    expect(singleVariant(menspad!)?.variantId).toBe('b1')
  })

  it('lists the largest named categories first', () => {
    const many = [
      row({ productId: 'w1', category: 'Wajah' }),
      row({ productId: 'w2', category: 'Wajah' }),
      row({ productId: 'd1', category: 'Dapur' }),
      row({ productId: 'x1', category: null }),
    ]
    expect(topCategories(many, 5)).toEqual(['Wajah', 'Dapur'])
    expect(topCategories(many, 1)).toEqual(['Wajah'])
  })

  it('counts cart items by quantity', () => {
    const line = (qty: number) => ({ qty }) as CartLine
    expect(cartCount([])).toBe(0)
    expect(cartCount([line(2), line(3)])).toBe(5)
  })
})
