'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { ADMIN_NAV, isActive } from './nav-items'

export function AdminSidebarNav({ allowed }: { allowed: string[] }) {
  const t = useTranslations('nav')
  const pathname = usePathname()
  const items = ADMIN_NAV.filter((item) => allowed.includes(item.url))

  return (
    <div className="px-3">
      <h2 className="mb-2 px-3 text-[10px] font-bold tracking-[0.15em] text-muted-foreground/30 uppercase group-data-[collapsible=icon]:hidden">
        {t('heading')}
      </h2>
      <SidebarMenu className="space-y-1">
        {items.map((item) => {
          const active = isActive(pathname, item.url)
          return (
            <SidebarMenuItem key={item.url}>
              <SidebarMenuButton asChild isActive={active} tooltip={t(item.key)}>
                <Link
                  href={item.url}
                  className={cn(
                    'group relative flex items-center gap-3.5 rounded-xl px-3 py-2 text-sm font-medium transition-all',
                    active
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                  )}
                >
                  <item.icon
                    className={cn(
                      'size-[18px] shrink-0 transition-colors',
                      active
                        ? 'text-primary'
                        : 'text-muted-foreground/80 group-hover:text-foreground'
                    )}
                  />
                  <span
                    className={cn(
                      active ? 'font-bold' : 'font-medium',
                      'group-data-[collapsible=icon]:hidden'
                    )}
                  >
                    {t(item.key)}
                  </span>
                  {active && (
                    <div className="absolute top-1/2 -right-3 h-5 w-[3px] -translate-y-1/2 rounded-l-full bg-lime group-data-[collapsible=icon]:hidden" />
                  )}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </div>
  )
}
