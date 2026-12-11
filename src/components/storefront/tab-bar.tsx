'use client'

import { BookOpen, House, Store, UserRound } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/', label: 'Beranda', Icon: House },
  { href: '/products', label: 'Produk', Icon: Store },
  { href: '/blog', label: 'Artikel', Icon: BookOpen },
  { href: '/orders', label: 'Akun', Icon: UserRound },
] as const

/** App-style navigation pinned to the bottom of the store column. */
export function TabBar() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Menu utama"
      className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="grid h-16 grid-cols-4">
        {TABS.map(({ href, label, Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  active ? 'text-[var(--sf-primary)]' : 'text-neutral-500'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                    active ? 'bg-[var(--sf-fg)]' : ''
                  }`}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
