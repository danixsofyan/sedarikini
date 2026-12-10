import type { CSSProperties } from 'react'
import { Pixels } from '@/components/site/pixels'
import { getPublicSettings } from '@/server/services/settings.service'

// Brand colours for the storefront, which follows the Pebisnice storefront layout: a phone-width
// column centred on wide screens, so the shop reads the same on a phone and a laptop.
const BRAND = {
  '--sf-primary': '#012b26',
  '--sf-fg': '#bde513',
  '--sf-light': '#bde513',
} as CSSProperties

export default async function StoreLayout({ children }: LayoutProps<'/'>) {
  const settings = await getPublicSettings()
  return (
    <div className="min-h-svh bg-neutral-200 text-neutral-900" style={BRAND}>
      <main className="relative mx-auto min-h-svh max-w-md bg-neutral-50 shadow-sm">
        {children}
      </main>
      <Pixels metaPixelId={settings.metaPixelId} tiktokPixelId={settings.tiktokPixelId} />
    </div>
  )
}
