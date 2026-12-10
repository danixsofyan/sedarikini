import 'server-only'
import { shippingDiscount } from '@/core/validators/checkout'
import { AppError } from '@/lib/errors'
import { fetchJneRates, isJneConfigured } from '../integrations/jne'
import { settingsRepository } from '../repositories/settings.repository'
import { shippingRepository } from '../repositories/shipping.repository'

type Area = NonNullable<Awaited<ReturnType<typeof shippingRepository.areaById>>>

/** One way to ship an order: `price` is the courier fee, `discount` what the promo covers. */
export type ShippingOption = {
  service: string
  name: string
  etd: string | null
  price: number
  discount: number
}

const ACRONYMS = new Set(['dki', 'di'])

export const titleCase = (value: string) =>
  value
    .toLowerCase()
    .replace(/\b\w+/g, (word) =>
      ACRONYMS.has(word) ? word.toUpperCase() : word[0]!.toUpperCase() + word.slice(1)
    )

export const areaLabel = (area: Omit<Area, 'tariffCode' | 'id'>) =>
  `${titleCase(area.subdistrict)}, ${titleCase(area.district)}, ${titleCase(area.city)}, ${titleCase(area.province)} ${area.zipCode}`

export async function searchAreas(query: string) {
  const rows = await shippingRepository.searchAreas(query)
  return rows.map((area) => ({
    id: area.id,
    label: areaLabel(area),
    village: titleCase(area.subdistrict),
    district: titleCase(area.district),
    city: titleCase(area.city),
    province: titleCase(area.province),
    zipCode: area.zipCode,
  }))
}

export const listOrigins = () => shippingRepository.listOrigins()

export async function findArea(id: number): Promise<Area> {
  const area = await shippingRepository.areaById(id)
  if (!area) throw new AppError('validation', 'Pilih daerah tujuan dari daftar.')
  return area
}

/** Courier options for an order going to `area`, with the free-shipping promo applied. */
export async function quoteShipping(
  area: Area,
  order: { subtotal: number; weightGrams: number }
): Promise<ShippingOption[]> {
  const settings = await settingsRepository.get()
  const rates = isJneConfigured()
    ? await fetchJneRates({
        origin: settings.shippingOriginCode,
        destination: area.tariffCode,
        weightGrams: order.weightGrams,
      })
    : [{ service: 'flat', name: 'Ongkos kirim', etd: null, price: settings.shippingFlatRate }]
  if (rates.length === 0) {
    throw new AppError('conflict', 'JNE belum melayani pengiriman ke area ini. Hubungi admin toko.')
  }
  return rates.map((rate) => ({
    ...rate,
    discount: shippingDiscount(order.subtotal, rate.price, settings),
  }))
}
