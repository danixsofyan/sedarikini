import Image from 'next/image'
import Link from 'next/link'
import { CartCount } from '@/components/site/cart-count'
import { ChatWidget } from '@/components/site/chat-widget'
import { Pixels } from '@/components/site/pixels'
import { getPublicSettings } from '@/server/services/settings.service'

const NAV = [
  { href: '/', label: 'Beranda' },
  { href: '/products', label: 'Produk' },
  { href: '/blog', label: 'Blog' },
]

export default async function SiteLayout({ children }: LayoutProps<'/'>) {
  const settings = await getPublicSettings()
  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream text-ink">
      <header className="sticky top-0 z-40 bg-brand/95 text-white shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" aria-label={`${settings.storeName} — beranda`}>
            <Image src="/logo.png" alt={settings.storeName} width={150} height={53} priority />
          </Link>
          <nav className="flex items-center gap-5 text-sm font-medium">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-lime">
                {item.label}
              </Link>
            ))}
            <CartCount />
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-brand text-sm text-white/80">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-3">
          <div>
            <p className="font-semibold text-white">{settings.storeName}</p>
            <p className="mt-2">{settings.tagline}</p>
          </div>
          <ul className="space-y-1">
            <li>
              <Link href="/products" className="hover:text-lime">
                Semua produk
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:text-lime">
                Blog dan panduan
              </Link>
            </li>
            <li>
              <Link href="/llms.txt" className="hover:text-lime">
                llms.txt
              </Link>
            </li>
          </ul>
          {settings.whatsappNumber && (
            <p>
              WhatsApp:{' '}
              <a
                className="text-lime underline"
                href={`https://wa.me/${settings.whatsappNumber}`}
                rel="noopener"
              >
                +{settings.whatsappNumber}
              </a>
            </p>
          )}
        </div>
      </footer>
      <Pixels metaPixelId={settings.metaPixelId} tiktokPixelId={settings.tiktokPixelId} />
      {settings.isChatbotEnabled && <ChatWidget storeName={settings.storeName} />}
    </div>
  )
}
