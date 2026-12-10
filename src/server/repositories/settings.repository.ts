import 'server-only'
import { sql } from 'drizzle-orm'
import { settings } from '@/core/schema'
import {
  DEFAULT_HOME_SETTINGS,
  DEFAULT_SETTINGS,
  homeSettingsSchema,
  settingsSchema,
  type HomeSettings,
  type StoreSettings,
} from '@/core/validators/settings'
import { db } from '@/lib/db'

const KEY = 'store'

export const settingsRepository = {
  async get(): Promise<StoreSettings> {
    const row = await db.query.settings.findFirst({ where: (t, { eq }) => eq(t.key, KEY) })
    const parsed = settingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...(row?.value as object) })
    return parsed.success ? parsed.data : DEFAULT_SETTINGS
  },

  async getHome(): Promise<HomeSettings> {
    const row = await db.query.settings.findFirst({ where: (t, { eq }) => eq(t.key, 'home') })
    const parsed = homeSettingsSchema.safeParse(row?.value)
    return parsed.success ? parsed.data : DEFAULT_HOME_SETTINGS
  },

  async saveHome(value: HomeSettings) {
    await db
      .insert(settings)
      .values({ key: 'home', value })
      .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: sql`now()` } })
  },

  async save(value: StoreSettings) {
    await db
      .insert(settings)
      .values({ key: KEY, value })
      .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: sql`now()` } })
  },
}
