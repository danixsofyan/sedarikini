import 'server-only'
import { z } from 'zod'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'

/** JNE service families shown to buyers; city-courier (CTC) variants fold into them. */
const SERVICES = {
  oke: { name: 'JNE OKE', codes: ['OKE', 'CTCOKE'] },
  reg: { name: 'JNE REG', codes: ['REG', 'CTC'] },
  yes: { name: 'JNE YES', codes: ['YES', 'CTCYES'] },
} as const

export type JneService = keyof typeof SERVICES
export type JneRate = { service: JneService; name: string; price: number; etd: string | null }

const responseSchema = z.object({
  price: z
    .array(
      z.object({
        service_display: z.string(),
        price: z.coerce.number().int().positive(),
        etd_from: z.string().nullable(),
        etd_thru: z.string().nullable(),
      })
    )
    .optional(),
  error: z.string().optional(),
})

const JNE_DOWN = 'Ongkir JNE belum bisa dicek. Coba lagi sebentar lagi.'

export const isJneConfigured = () => Boolean(env.JNE_API_URL && env.JNE_USERNAME && env.JNE_API_KEY)

const etd = (from: string | null, thru: string | null) =>
  from ? `${from === thru || !thru ? from : `${from}–${thru}`} hari` : null

type Row = NonNullable<z.infer<typeof responseSchema>['price']>[number]

/** Cheapest row per service family, in OKE, REG, YES order. */
export function pickRates(rows: Row[]): JneRate[] {
  return (Object.keys(SERVICES) as JneService[]).flatMap((service) => {
    const codes: readonly string[] = SERVICES[service].codes
    const matches = rows.filter((row) => codes.includes(row.service_display))
    if (matches.length === 0) return []
    const best = matches.reduce((low, row) => (row.price < low.price ? row : low))
    return [
      {
        service,
        name: SERVICES[service].name,
        price: best.price,
        etd: etd(best.etd_from, best.etd_thru),
      },
    ]
  })
}

/** Tariffs between two JNE codes; weight is rounded up to whole kilograms. */
export async function fetchJneRates(input: {
  origin: string
  destination: string
  weightGrams: number
}): Promise<JneRate[]> {
  const response = await fetch(`${env.JNE_API_URL}/tracing/api/pricedev`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'sedarikini',
    },
    body: new URLSearchParams({
      username: env.JNE_USERNAME ?? '',
      api_key: env.JNE_API_KEY ?? '',
      from: input.origin,
      thru: input.destination,
      weight: String(Math.max(1, Math.ceil(input.weightGrams / 1000))),
    }),
    signal: AbortSignal.timeout(8000),
  })
  const data = responseSchema.safeParse(await response.json().catch(() => null))
  if (!data.success) throw new AppError('upstream', JNE_DOWN)
  if (data.data.error === 'Price Not Found.') return []
  if (!response.ok || !data.data.price) {
    throw new AppError('upstream', JNE_DOWN)
  }
  return pickRates(data.data.price)
}
