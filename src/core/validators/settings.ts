import { z } from 'zod'

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable()

const hexColor = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^#[0-9a-f]{6}$/, 'Warna harus berformat hex, contoh #012b26.')

export const settingsSchema = z.object({
  storeName: z.string().trim().min(1).max(80),
  tagline: z.string().trim().max(160),
  whatsappNumber: optionalText(20).refine((value) => !value || /^62\d{8,13}$/.test(value), {
    message: 'Nomor WhatsApp harus diawali 62, contoh 6281234567890.',
  }),
  shippingFlatRate: z.coerce.number().int().min(0).max(1_000_000),
  freeShippingMinimum: z.coerce.number().int().min(0).max(100_000_000),
  freeShippingMaximum: z.coerce.number().int().min(0).max(1_000_000),
  shippingOriginCode: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}\d{5}$/, 'Kode origin JNE tidak valid.'),
  metaPixelId: optionalText(32).refine((value) => !value || /^\d{6,20}$/.test(value), {
    message: 'ID Meta Pixel hanya berisi angka.',
  }),
  tiktokPixelId: optionalText(32).refine((value) => !value || /^[A-Z0-9]{10,32}$/.test(value), {
    message: 'ID TikTok Pixel berisi huruf kapital dan angka.',
  }),
  /** Admin panel brand colour: buttons, active menu and links in light mode. */
  adminPrimary: hexColor,
  /** Admin panel highlight colour: the primary colour in dark mode. */
  adminAccent: hexColor,
})

export type StoreSettings = z.infer<typeof settingsSchema>

export type ShippingRules = Pick<StoreSettings, 'freeShippingMinimum' | 'freeShippingMaximum'>

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Sedarikini',
  tagline: 'Perlengkapan pakai ulang untuk diri, bayi, dan rumah: hemat, awet, dan bisa dicuci.',
  whatsappNumber: null,
  shippingFlatRate: 15000,
  freeShippingMinimum: 0,
  freeShippingMaximum: 0,
  shippingOriginCode: 'BDO10000',
  metaPixelId: null,
  tiktokPixelId: null,
  adminPrimary: '#012b26',
  adminAccent: '#bde513',
}

export const homeSettingsSchema = z.object({
  heroMediaKey: z.string().min(1).nullable(),
  shareMediaKey: z.string().min(1).nullable().default(null),
  partners: z.array(z.object({ name: z.string().trim().min(1), mediaKey: z.string().min(1) })),
})

export type HomeSettings = z.infer<typeof homeSettingsSchema>

export const DEFAULT_HOME_SETTINGS: HomeSettings = {
  heroMediaKey: null,
  shareMediaKey: null,
  partners: [],
}

export const HOME_IMAGE_SLOTS = ['hero', 'share'] as const
export type HomeImageSlot = (typeof HOME_IMAGE_SLOTS)[number]
