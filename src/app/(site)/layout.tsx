import { Pixels } from '@/components/site/pixels'
import { WhatsAppButton } from '@/components/site/whatsapp-button'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { topCategories } from '@/components/storefront/catalog'
import { listStorefront } from '@/server/services/catalog.service'
import { listPublicPosts } from '@/server/services/post.service'
import { getPublicSettings } from '@/server/services/settings.service'

export default async function SiteLayout({ children }: LayoutProps<'/'>) {
  const [settings, posts, rows] = await Promise.all([
    getPublicSettings(),
    listPublicPosts(),
    listStorefront(),
  ])
  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream text-ink">
      <SiteHeader storeName={settings.storeName} />
      <main className="flex-1">{children}</main>
      <SiteFooter
        storeName={settings.storeName}
        tagline={settings.tagline}
        whatsappNumber={settings.whatsappNumber}
        posts={posts}
        categories={topCategories(rows, 5)}
      />
      <Pixels metaPixelId={settings.metaPixelId} tiktokPixelId={settings.tiktokPixelId} />
      {settings.whatsappNumber && <WhatsAppButton number={settings.whatsappNumber} />}
    </div>
  )
}
