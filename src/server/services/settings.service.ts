import 'server-only'
import { cacheLife, cacheTag, revalidateTag } from 'next/cache'
import type { HomeImageSlot, StoreSettings } from '@/core/validators/settings'
import { AppError } from '@/lib/errors'
import { auditRepository } from '../repositories/audit.repository'
import { mediaRepository } from '../repositories/media.repository'
import { settingsRepository } from '../repositories/settings.repository'
import { removeMedia, storeImage } from './media.service'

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
  share: HomeImage | null
  partners: (HomeImage & { name: string })[]
}> {
  'use cache'
  cacheLife('hours')
  cacheTag(SETTINGS_TAG)
  const home = await settingsRepository.getHome()
  const keys = [
    home.heroMediaKey,
    home.shareMediaKey,
    ...home.partners.map((partner) => partner.mediaKey),
  ]
  const rows = await mediaRepository.findDimensions(keys.filter((key) => key !== null))
  const image = (key: string | null): HomeImage | null => {
    const row = rows.find((candidate) => candidate.storageKey === key)
    return row?.width && row.height
      ? { key: row.storageKey, width: row.width, height: row.height }
      : null
  }
  return {
    hero: image(home.heroMediaKey),
    share: image(home.shareMediaKey),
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

export const getHomeSettings = () => settingsRepository.getHome()

const SLOT_KEYS = { hero: 'heroMediaKey', share: 'shareMediaKey' } as const

/** Replaces the homepage hero or the link-preview photo; the old file stays in the media library. */
export async function saveHomeImage(actorId: string, slot: HomeImageSlot, file: File, alt: string) {
  const stored = await storeImage(file, alt || null, actorId)
  if (slot === 'share' && !/\.(jpg|png)$/.test(stored.storageKey)) {
    await removeMedia(stored.id)
    throw new AppError('validation', 'Gambar bagikan harus JPG atau PNG.')
  }
  const home = await settingsRepository.getHome()
  const value = { ...home, [SLOT_KEYS[slot]]: stored.storageKey }
  await settingsRepository.saveHome(value)
  await auditRepository.record({
    actorId,
    action: 'settings.update',
    entityType: 'settings',
    entityId: 'home',
    changes: { [SLOT_KEYS[slot]]: stored.storageKey },
  })
  revalidateTag(SETTINGS_TAG, 'max')
}
