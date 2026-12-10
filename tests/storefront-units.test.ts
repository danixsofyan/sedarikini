import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { JsonLd } from '@/components/json-ld'
import { cart, cartTotal, type CartLine } from '@/components/site/cart-store'
import { formatRupiah } from '@/lib/format'

describe('JsonLd', () => {
  it('escapes < so data cannot close the script tag', () => {
    const html = renderToStaticMarkup(
      createElement(JsonLd, { data: { name: '</script><script>alert(1)</script>' } })
    )
    expect(html).not.toContain('</script><script>')
    expect(html).toContain('\\u003c/script>')
  })
})

function fakeWindow() {
  const store = new Map<string, string>()
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    },
    dispatchEvent: () => true,
  })
  return () => JSON.parse(store.get('sdk_cart') ?? '[]') as CartLine[]
}

const line = (variantId: string, price: number, qty: number): CartLine => ({
  variantId,
  sku: variantId,
  productSlug: 'kapas',
  productName: 'Kapas',
  variantName: 'Putih',
  price,
  qty,
})

describe('cart', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('caps quantities at 99 and removes a line set to zero', () => {
    const lines = fakeWindow()
    cart.add(line('a', 10_000, 60))
    cart.add(line('a', 10_000, 60))
    cart.add(line('b', 5_000, 1))
    expect(lines().map((item) => item.qty)).toEqual([99, 1])
    cart.setQty('b', 500)
    expect(lines()[1]!.qty).toBe(99)
    cart.setQty('a', 0)
    expect(lines().map((item) => item.variantId)).toEqual(['b'])
  })

  it('totals price times quantity', () => {
    expect(cartTotal([line('a', 10_000, 2), line('b', 5_500, 3)])).toBe(36_500)
    expect(cartTotal([])).toBe(0)
  })
})

describe('formatRupiah', () => {
  it('writes Rp without a space and with thousand dots', () => {
    expect(formatRupiah(4_800_000)).toBe('Rp4.800.000')
    expect(formatRupiah(0)).toBe('Rp0')
  })
})
