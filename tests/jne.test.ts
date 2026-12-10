import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/env', () => ({ env: {} }))

const { pickRates } = await import('@/server/integrations/jne')

const row = (service_display: string, price: number, etd_from = '1', etd_thru = '2') => ({
  service_display,
  price,
  etd_from,
  etd_thru,
})

describe('pickRates', () => {
  it('keeps OKE, REG and YES, folds city-courier codes in and takes the cheapest', () => {
    const rates = pickRates([
      row('JTR', 25_000),
      row('REG', 12_000),
      row('REG', 11_000),
      row('CTCYES', 9_000, '1', '1'),
      row('SPS', 400_000),
    ])
    expect(rates).toEqual([
      { service: 'reg', name: 'JNE REG', price: 11_000, etd: '1–2 hari' },
      { service: 'yes', name: 'JNE YES', price: 9_000, etd: '1 hari' },
    ])
  })
})
