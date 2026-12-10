import Image from 'next/image'
import Link from 'next/link'
import { CartCount } from '@/components/site/cart-count'

const NAV = [
  { href: '/', label: 'Beranda', className: 'hidden sm:inline' },
  { href: '/products', label: 'Produk', className: 'hidden sm:inline' },
  { href: '/blog', label: 'Artikel', className: '' },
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
            <Link key={item.href} href={item.href} className={`hover:text-lime ${item.className}`}>
              {item.label}
            </Link>
          ))}
          <Link
            href="/products"
            className="rounded-full bg-lime px-4 py-2 text-sm font-semibold text-brand hover:opacity-90"
          >
            Belanja<span className="hidden sm:inline"> sekarang</span>
          </Link>
          <CartCount />
        </nav>
      </div>
    </header>
  )
}
