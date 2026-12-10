import Image from 'next/image'
import Link from 'next/link'
import { CartCount } from '@/components/site/cart-count'
import { ChatWidget } from '@/components/site/chat-widget'
import { Pixels } from '@/components/site/pixels'
import { WhatsAppButton } from '@/components/site/whatsapp-button'
import { SocialLinks } from '@/components/site/social-links'
import { listPublicPosts } from '@/server/services/post.service'
import { getPublicSettings } from '@/server/services/settings.service'

const NAV = [
  { href: '/', label: 'Beranda' },
  { href: '/products', label: 'Produk' },
  { href: '/blog', label: 'Artikel' },
]

export default async function SiteLayout({ children }: LayoutProps<'/'>) {
  const [settings, posts] = await Promise.all([getPublicSettings(), listPublicPosts()])
  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream text-ink">
      <header className="sticky top-0 z-40 bg-brand/95 text-white shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/" aria-label={`${settings.storeName} — beranda`}>
            <Image src="/logo.png" alt={settings.storeName} width={90} height={32} priority />
          </Link>
          <nav className="flex items-center gap-3 text-sm font-medium whitespace-nowrap sm:gap-5">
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
      <footer className="bg-brand text-sm text-white/75">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-col items-start justify-between gap-4 border-b border-white/10 py-10 sm:flex-row sm:items-center">
            <div>
              <p className="text-xl font-bold text-white">
                Sekali beli, dipakai <span className="text-lime">bertahun-tahun.</span>
              </p>
              <p className="mt-1">Hemat untuk dompet, ringan untuk bumi.</p>
            </div>
            <Link
              href="/products"
              className="rounded-full bg-lime px-6 py-3 font-semibold text-brand hover:opacity-90"
            >
              Belanja sekarang
            </Link>
          </div>
          <div className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.4fr_1fr]">
            <div>
              <Image src="/logo.png" alt={settings.storeName} width={110} height={39} />
              <p className="mt-4 max-w-xs">{settings.tagline}</p>
              <SocialLinks className="mt-3 -ml-2 text-white" />
            </div>
            <FooterColumn title="Belanja">
              <FooterLink href="/products">Semua produk</FooterLink>
              <FooterLink href="/products?keranjang=1">Keranjang</FooterLink>
            </FooterColumn>
            <FooterColumn title="Artikel">
              {posts.slice(0, 3).map((post) => (
                <FooterLink key={post.slug} href={`/blog/${post.slug}`}>
                  {post.title}
                </FooterLink>
              ))}
              <FooterLink href="/blog">Semua artikel →</FooterLink>
            </FooterColumn>
            <FooterColumn title="Hubungi kami">
              {settings.whatsappNumber && (
                <li>
                  <a
                    className="hover:text-lime"
                    href={`https://wa.me/${settings.whatsappNumber}`}
                    rel="noopener"
                  >
                    WhatsApp +{settings.whatsappNumber}
                  </a>
                </li>
              )}
              <li>
                <a
                  className="hover:text-lime"
                  href="https://www.instagram.com/sedarikini/"
                  target="_blank"
                  rel="noopener"
                >
                  DM Instagram @sedarikini
                </a>
              </li>
              <li>Bandung Barat, Jawa Barat</li>
            </FooterColumn>
          </div>
          <p className="border-t border-white/10 py-6 text-xs text-white/60">
            © {settings.storeName}. Produk reusable, dijahit tangan di Bandung Barat.
          </p>
        </div>
      </footer>
      <Pixels metaPixelId={settings.metaPixelId} tiktokPixelId={settings.tiktokPixelId} />
      {settings.whatsappNumber && <WhatsAppButton number={settings.whatsappNumber} />}
      {settings.isChatbotEnabled && (
        <ChatWidget storeName={settings.storeName} whatsappNumber={settings.whatsappNumber} />
      )}
    </div>
  )
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-semibold text-white">{title}</p>
      <ul className="mt-3 space-y-2">{children}</ul>
    </div>
  )
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="line-clamp-2 hover:text-lime">
        {children}
      </Link>
    </li>
  )
}
