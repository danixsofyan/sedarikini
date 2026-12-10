import { getTranslations } from 'next-intl/server'
import { ActionForm } from '@/components/admin/action-form'
import { requireUser } from '@/server/auth/session'
import { isChatbotConfigured } from '@/server/services/chatbot.service'
import { getSettings } from '@/server/services/settings.service'
import { saveSettingsAction } from '../../settings-actions'

type Settings = Awaited<ReturnType<typeof getSettings>>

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
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          {t('flatRate')}
          <input
            name="shippingFlatRate"
            type="number"
            min={0}
            defaultValue={settings.shippingFlatRate}
            className="input"
          />
        </label>
        <label className="label">
          {t('freeShippingMinimum')}
          <input
            name="freeShippingMinimum"
            type="number"
            min={0}
            defaultValue={settings.freeShippingMinimum}
            className="input"
          />
        </label>
      </div>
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

async function ChatbotSection({ settings }: { settings: Settings }) {
  const t = await getTranslations('settings')
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm">
      <h2 className="font-semibold">{t('chatbot')}</h2>
      {!isChatbotConfigured() && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {t('chatbotMissingKey')}
        </p>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isChatbotEnabled" defaultChecked={settings.isChatbotEnabled} />
        {t('chatbotEnabled')}
      </label>
      <label className="label">
        {t('chatbotInstructions')}
        <textarea
          name="chatbotInstructions"
          rows={6}
          maxLength={4000}
          defaultValue={settings.chatbotInstructions}
          className="input"
        />
      </label>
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
        <ChatbotSection settings={settings} />
      </ActionForm>
    </div>
  )
}
