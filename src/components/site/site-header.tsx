import Image from 'next/image'
import Link from 'next/link'
import { CartCount } from '@/components/site/cart-count'

const NAV = [
  { href: '/', label: 'Beranda' },
  { href: '/products', label: 'Produk' },
  { href: '/blog', label: 'Artikel' },
]

export function SiteHeader({ storeName }: { storeName: string }) {
  return (
    <header className="sticky top-0 z-40 bg-brand/95 text-white shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" aria-label={`${storeName} — beranda`}>
          <Image src="/logo.png" alt={storeName} width={90} height={32} priority />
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
  )
}
