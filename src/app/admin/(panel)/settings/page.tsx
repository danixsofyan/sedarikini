import Image from 'next/image'
import { getTranslations } from 'next-intl/server'
import { ActionForm } from '@/components/admin/action-form'
import { ImageUploadForm } from '@/components/admin/panel/image-upload-form'
import { HOME_IMAGE_SLOTS } from '@/core/validators/settings'
import { requireUser } from '@/server/auth/session'
import { getHomeSettings, getSettings } from '@/server/services/settings.service'
import { listOrigins } from '@/server/services/shipping.service'
import { saveSettingsAction, uploadHomeImageAction } from '../../settings-actions'

type Settings = Awaited<ReturnType<typeof getSettings>>

const SHIPPING_FIELDS = ['shippingFlatRate', 'freeShippingMinimum', 'freeShippingMaximum'] as const
const SHIPPING_LABELS = {
  shippingFlatRate: 'flatRate',
  freeShippingMinimum: 'freeShippingMinimum',
  freeShippingMaximum: 'freeShippingMaximum',
} as const

async function OriginField({ settings }: { settings: Settings }) {
  const t = await getTranslations('settings')
  const origins = await listOrigins()
  return (
    <label className="label">
      {t('shippingOrigin')}
      <select
        name="shippingOriginCode"
        defaultValue={settings.shippingOriginCode}
        className="input"
      >
        {origins.length === 0 && (
          <option value={settings.shippingOriginCode}>{settings.shippingOriginCode}</option>
        )}
        {origins.map((origin) => (
          <option key={origin.code} value={origin.code}>
            {origin.name} ({origin.code})
          </option>
        ))}
      </select>
    </label>
  )
}

async function ShippingFields({ settings }: { settings: Settings }) {
  const t = await getTranslations('settings')
  return (
    <>
      <OriginField settings={settings} />
      <p className="text-sm text-muted-foreground">{t('flatRateHint')}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {SHIPPING_FIELDS.map((name) => (
          <label key={name} className="label">
            {t(SHIPPING_LABELS[name])}
            <input
              name={name}
              type="number"
              min={0}
              defaultValue={settings[name]}
              className="input"
            />
          </label>
        ))}
      </div>
    </>
  )
}

async function StoreSection({ settings }: { settings: Settings }) {
  const t = await getTranslations('settings')
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm">
      <h2 className="font-semibold">{t('store')}</h2>
      <label className="label">
        {t('storeName')}
        <input name="storeName" defaultValue={settings.storeName} required className="input" />
      </label>
      <label className="label">
        {t('tagline')}
        <input name="tagline" defaultValue={settings.tagline} maxLength={160} className="input" />
      </label>
      <label className="label">
        {t('whatsapp')}
        <input
          name="whatsappNumber"
          defaultValue={settings.whatsappNumber ?? ''}
          className="input"
        />
      </label>
      <ShippingFields settings={settings} />
    </section>
  )
}

async function AdsSection({ settings }: { settings: Settings }) {
  const t = await getTranslations('settings')
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm">
      <h2 className="font-semibold">{t('ads')}</h2>
      <p className="text-sm text-muted-foreground">{t('adsHint')}</p>
      <label className="label">
        {t('metaPixelId')}
        <input
          name="metaPixelId"
          defaultValue={settings.metaPixelId ?? ''}
          inputMode="numeric"
          className="input"
        />
      </label>
      <label className="label">
        {t('tiktokPixelId')}
        <input name="tiktokPixelId" defaultValue={settings.tiktokPixelId ?? ''} className="input" />
      </label>
    </section>
  )
}

const SLOT_LABELS = { hero: 'heroImage', share: 'shareImage' } as const

async function HomeImagesSection() {
  const t = await getTranslations('settings')
  const home = await getHomeSettings()
  const current = { hero: home.heroMediaKey, share: home.shareMediaKey }
  return (
    <section className="space-y-6 rounded-xl border border-border bg-card p-5 shadow-sm">
      <div>
        <h2 className="font-semibold">{t('homeImages')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('homeImagesHint')}</p>
      </div>
      {HOME_IMAGE_SLOTS.map((slot) => {
        const key = current[slot]
        return (
          <div key={slot}>
            <h3 className="text-sm font-semibold">{t(SLOT_LABELS[slot])}</h3>
            {key ? (
              <div className="relative mt-2 aspect-[1.91/1] max-w-sm overflow-hidden rounded-lg border border-border">
                <Image src={`/media/${key}`} alt="" fill sizes="384px" className="object-cover" />
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">{t('noImage')}</p>
            )}
            <ImageUploadForm action={uploadHomeImageAction} idName="slot" idValue={slot} />
          </div>
        )
      })}
    </section>
  )
}

export default async function SettingsPage() {
  await requireUser('settings:manage')
  const t = await getTranslations('settings')
  const settings = await getSettings()
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
      <ActionForm action={saveSettingsAction} className="mt-6 space-y-6">
        <StoreSection settings={settings} />
        <AdsSection settings={settings} />
      </ActionForm>
      <div className="mt-6">
        <HomeImagesSection />
      </div>
    </div>
  )
}
