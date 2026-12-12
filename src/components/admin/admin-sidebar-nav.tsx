'use client'

import { ChevronDown } from 'lucide-react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { ADMIN_NAV, ADMIN_NAV_GROUPS, type AdminNavItem, isActive } from './nav-items'

// Read by AdminSidebar on the server so the first paint matches the saved state.
export const SIDEBAR_COLLAPSE_COOKIE = 'sdk_sidebar_collapsed'

function NavLink({ item, label, active }: { item: AdminNavItem; label: string; active: boolean }) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={label}>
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
              active ? 'text-primary' : 'text-muted-foreground/80 group-hover:text-foreground'
            )}
          />
          <span
            className={cn(
              active ? 'font-bold' : 'font-medium',
              'group-data-[collapsible=icon]:hidden'
            )}
          >
            {label}
          </span>
          {active && (
            <div className="absolute top-1/2 -right-3 h-5 w-[3px] -translate-y-1/2 rounded-l-full bg-primary shadow-primary/40 group-data-[collapsible=icon]:hidden" />
          )}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function useCollapsedGroups(initialCollapsed: string[]) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set(initialCollapsed))
  function toggleGroup(key: string) {
    setCollapsed((previous) => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      document.cookie = `${SIDEBAR_COLLAPSE_COOKIE}=${encodeURIComponent(
        JSON.stringify([...next])
      )}; path=/admin; max-age=31536000; samesite=lax`
      return next
    })
  }
  return { collapsed, toggleGroup }
}

function NavItems({ items, pathname }: { items: AdminNavItem[]; pathname: string }) {
  const t = useTranslations('nav')
  return (
    <SidebarMenu className="space-y-1">
      {items.map((item) => (
        <NavLink
          key={item.url}
          item={item}
          label={t(item.key)}
          active={isActive(pathname, item.url)}
        />
      ))}
    </SidebarMenu>
  )
}

function NavGroupSection({
  groupKey,
  items,
  pathname,
  open,
  onToggle,
}: {
  groupKey: string
  items: AdminNavItem[]
  pathname: string
  open: boolean
  onToggle: () => void
}) {
  const t = useTranslations('nav')
  return (
    <div className="px-3">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="mb-2 flex w-full items-center justify-between px-3 text-[10px] font-bold tracking-[0.15em] text-muted-foreground/40 uppercase transition-colors group-data-[collapsible=icon]:hidden hover:text-muted-foreground/70"
      >
        <span>{t(`groups.${groupKey}`)}</span>
        <ChevronDown className={cn('size-3.5 transition-transform', !open && '-rotate-90')} />
      </button>
      {open && <NavItems items={items} pathname={pathname} />}
    </div>
  )
}

export function AdminSidebarNav({
  allowed,
  initialCollapsed = [],
}: {
  allowed: string[]
  initialCollapsed?: string[]
}) {
  const t = useTranslations('nav')
  const pathname = usePathname()
  const { collapsed, toggleGroup } = useCollapsedGroups(initialCollapsed)
  const visible = ADMIN_NAV.filter((item) => allowed.includes(item.url))
  const inGroup = (group?: string) => visible.filter((item) => item.group === group)
  const settings = inGroup('settings')

  return (
    <div className="flex flex-col gap-6">
      <div className="px-3">
        <NavItems items={inGroup(undefined)} pathname={pathname} />
      </div>
      {ADMIN_NAV_GROUPS.map((group) => {
        const items = inGroup(group)
        if (items.length === 0) return null
        // The section holding the current page stays open even if the user folded it.
        const open = !collapsed.has(group) || items.some((item) => isActive(pathname, item.url))
        return (
          <NavGroupSection
            key={group}
            groupKey={group}
            items={items}
            pathname={pathname}
            open={open}
            onToggle={() => toggleGroup(group)}
          />
        )
      })}
      {settings.length > 0 && (
        <div className="px-3">
          <h2 className="mb-2 px-3 text-[10px] font-bold tracking-[0.15em] text-muted-foreground/30 uppercase group-data-[collapsible=icon]:hidden">
            {t('groups.settings')}
          </h2>
          <NavItems items={settings} pathname={pathname} />
        </div>
      )}
    </div>
  )
}
