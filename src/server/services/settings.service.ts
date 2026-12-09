import 'server-only'
import { cacheLife, cacheTag, revalidateTag } from 'next/cache'
import type { StoreSettings } from '@/core/validators/settings'
import { auditRepository } from '../repositories/audit.repository'
import { mediaRepository } from '../repositories/media.repository'
import { settingsRepository } from '../repositories/settings.repository'

export const SETTINGS_TAG = 'settings'

export async function getPublicSettings(): Promise<StoreSettings> {
  'use cache'
  cacheLife('hours')
  cacheTag(SETTINGS_TAG)
  return settingsRepository.get()
}

export type HomeImage = { key: string; width: number; height: number }

export async function getPublicHome(): Promise<{
  hero: HomeImage | null
  partners: (HomeImage & { name: string })[]
}> {
  'use cache'
  cacheLife('hours')
  cacheTag(SETTINGS_TAG)
  const home = await settingsRepository.getHome()
  const keys = [home.heroMediaKey, ...home.partners.map((partner) => partner.mediaKey)]
  const rows = await mediaRepository.findDimensions(keys.filter((key) => key !== null))
  const image = (key: string | null): HomeImage | null => {
    const row = rows.find((candidate) => candidate.storageKey === key)
    return row?.width && row.height
      ? { key: row.storageKey, width: row.width, height: row.height }
      : null
  }
  return {
    hero: image(home.heroMediaKey),
    partners: home.partners.flatMap((partner) => {
      const found = image(partner.mediaKey)
      return found ? [{ ...found, name: partner.name }] : []
    }),
  }
}

export const getSettings = () => settingsRepository.get()

export async function saveSettings(actorId: string, value: StoreSettings) {
  await settingsRepository.save(value)
  await auditRepository.record({
    actorId,
    action: 'settings.update',
    entityType: 'settings',
    entityId: 'store',
    changes: value,
  })
  revalidateTag(SETTINGS_TAG, 'max')
}
