import { Images, Megaphone, Palette, Store, Truck } from 'lucide-react'
import Image from 'next/image'
import { getTranslations } from 'next-intl/server'
import { ActionForm } from '@/components/admin/action-form'
import { ImageUploadForm } from '@/components/admin/panel/image-upload-form'
import { SettingsCard } from '@/components/admin/panel/settings-card'
import { SettingsTabs } from '@/components/admin/panel/settings-tabs'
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

async function ShippingSection({ settings }: { settings: Settings }) {
  const t = await getTranslations('settings')
  return (
    <SettingsCard icon={Truck} title={t('shipping')} description={t('flatRateHint')}>
      <ActionForm action={saveSettingsAction}>
        <OriginField settings={settings} />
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
      </ActionForm>
    </SettingsCard>
  )
}

async function StoreSection({ settings }: { settings: Settings }) {
  const t = await getTranslations('settings')
  return (
    <SettingsCard icon={Store} title={t('store')} description={t('storeHint')}>
      <ActionForm action={saveSettingsAction}>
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
      </ActionForm>
    </SettingsCard>
  )
}

async function AdsSection({ settings }: { settings: Settings }) {
  const t = await getTranslations('settings')
  return (
    <SettingsCard icon={Megaphone} title={t('ads')} description={t('adsHint')}>
      <ActionForm action={saveSettingsAction}>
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
          <input
            name="tiktokPixelId"
            defaultValue={settings.tiktokPixelId ?? ''}
            className="input"
          />
        </label>
      </ActionForm>
    </SettingsCard>
  )
}

const SLOT_LABELS = { hero: 'heroImage', share: 'shareImage' } as const

async function HomeImagesSection() {
  const t = await getTranslations('settings')
  const home = await getHomeSettings()
  const current = { hero: home.heroMediaKey, share: home.shareMediaKey }
  return (
    <SettingsCard icon={Images} title={t('homeImages')} description={t('homeImagesHint')}>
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
    </SettingsCard>
  )
}

const COLOR_FIELDS = ['adminPrimary', 'adminAccent'] as const

async function AppearanceSection({ settings }: { settings: Settings }) {
  const t = await getTranslations('settings')
  return (
    <SettingsCard icon={Palette} title={t('appearance')} description={t('appearanceHint')}>
      <ActionForm action={saveSettingsAction}>
        <div className="grid gap-4 sm:grid-cols-2">
          {COLOR_FIELDS.map((name) => (
            <label key={name} className="label">
              {t(name)}
              <span className="flex items-center gap-3">
                <input
                  name={name}
                  type="color"
                  defaultValue={settings[name]}
                  className="h-10 w-16 cursor-pointer rounded-md border border-input bg-transparent p-1"
                />
                <span className="font-mono text-sm text-muted-foreground">{settings[name]}</span>
              </span>
            </label>
          ))}
        </div>
      </ActionForm>
    </SettingsCard>
  )
}

export default async function SettingsPage() {
  await requireUser('settings:manage')
  const t = await getTranslations('settings')
  const settings = await getSettings()
  const tabs = [
    { id: 'store', label: t('tabs.store'), content: <StoreSection settings={settings} /> },
    { id: 'shipping', label: t('tabs.shipping'), content: <ShippingSection settings={settings} /> },
    { id: 'ads', label: t('tabs.ads'), content: <AdsSection settings={settings} /> },
    { id: 'images', label: t('tabs.images'), content: <HomeImagesSection /> },
    {
      id: 'appearance',
      label: t('tabs.appearance'),
      content: <AppearanceSection settings={settings} />,
    },
  ]
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
      </div>
      <SettingsTabs tabs={tabs} />
    </div>
  )
}
