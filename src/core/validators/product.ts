import { z } from 'zod'
import { PRODUCT_STATUSES } from '@/core/schema/store'
import { faqItem, nullableText, slug, uuid } from './common'

export const variantInputSchema = z
  .object({
    id: uuid.nullable(),
    sku: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .regex(/^[A-Za-z0-9._-]+$/, 'SKU hanya huruf, angka, titik, garis bawah, dan tanda hubung.'),
    name: z.string().trim().min(1).max(80),
    price: z.coerce.number().int().min(0).max(100_000_000),
    compareAtPrice: z.coerce.number().int().min(0).max(100_000_000).nullable(),
    unitCost: z.coerce.number().int().min(0).max(100_000_000).nullable(),
    weightGrams: z.coerce.number().int().min(1).max(50_000),
    isActive: z.boolean(),
  })
  .refine((variant) => variant.compareAtPrice === null || variant.compareAtPrice > variant.price, {
    message: 'Harga coret harus lebih tinggi dari harga jual.',
    path: ['compareAtPrice'],
  })

export const productInputSchema = z.object({
  name: z.string().trim().min(3).max(120),
  slug,
  summary: nullableText(300),
  descriptionMarkdown: z.string().max(50_000),
  category: nullableText(60),
  specs: z.record(z.string().trim().min(1).max(40), z.string().trim().min(1).max(200)),
  faq: z.array(faqItem).max(20),
  status: z.enum(PRODUCT_STATUSES),
  metaTitle: nullableText(60),
  metaDescription: nullableText(160),
  variants: z
    .array(variantInputSchema)
    .min(1, 'Minimal satu varian.')
    .max(30)
    .refine(
      (variants) => new Set(variants.map((v) => v.sku.toUpperCase())).size === variants.length,
      {
        message: 'SKU varian tidak boleh sama.',
      }
    ),
})

export type ProductInput = z.infer<typeof productInputSchema>
export type VariantInput = z.infer<typeof variantInputSchema>

export const stockAdjustmentSchema = z.object({
  variantId: uuid,
  mode: z.enum(['set', 'add']),
  quantity: z.coerce.number().int().min(-100_000).max(100_000),
  note: nullableText(200),
})

export type StockAdjustment = z.infer<typeof stockAdjustmentSchema>

export function parseSpecLines(raw: string): Record<string, string> {
  return Object.fromEntries(
    raw
      .split('\n')
      .map((line) => line.split(':'))
      .filter((parts) => parts.length >= 2 && parts[0]!.trim())
      .map(([key, ...rest]) => [key!.trim(), rest.join(':').trim()])
  )
}

export function formatSpecLines(specs: Record<string, string>): string {
  return Object.entries(specs)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n')
}
