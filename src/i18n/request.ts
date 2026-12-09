import { getRequestConfig } from 'next-intl/server'
import { cookies } from 'next/headers'
import en from '../../messages/en.json'
import id from '../../messages/id.json'

export const LOCALES = ['id', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'id'
export const LOCALE_COOKIE = 'sdk_locale'

const MESSAGES = { id, en } as const

export default getRequestConfig(async () => {
  const store = await cookies()
  const locale: Locale = store.get(LOCALE_COOKIE)?.value === 'en' ? 'en' : DEFAULT_LOCALE
  return { locale, messages: MESSAGES[locale] }
})
