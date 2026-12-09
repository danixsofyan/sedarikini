'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ADMIN_NAV, isActive } from './nav-items'

export function AdminMobileNav({ allowed }: { allowed: string[] }) {
  const t = useTranslations('nav')
  const pathname = usePathname()
  const items = ADMIN_NAV.filter((item) => item.mobile && allowed.includes(item.url))

  return (
    <nav className="pb-safe fixed right-0 bottom-0 left-0 z-50 flex h-16 items-center justify-around border-t border-slate-200 bg-white/80 px-2 backdrop-blur-lg md:hidden dark:border-slate-800 dark:bg-slate-900/80">
      {items.map((item) => {
        const active = isActive(pathname, item.url)
        return (
          <Link
            key={item.url}
            href={item.url}
            className={cn(
              'flex flex-col items-center justify-center gap-1 transition-colors',
              active ? 'font-bold text-primary' : 'text-slate-500 dark:text-slate-400'
            )}
          >
            <item.icon className={cn('size-5', active && 'fill-primary/10')} />
            <span className="text-[10px] tracking-tight uppercase">
              {t(item.key).split(' ')[0]}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
