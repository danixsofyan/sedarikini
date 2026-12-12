import {
  FileText,
  LayoutDashboard,
  MessagesSquare,
  Package,
  Plug,
  Receipt,
  Settings,
  UserCog,
  type LucideIcon,
} from 'lucide-react'
import type { Permission } from '@/server/auth/permissions'

export type AdminNavItem = {
  key: 'overview' | 'inbox' | 'orders' | 'products' | 'posts' | 'channels' | 'settings' | 'users'
  url: string
  icon: LucideIcon
  permission?: Permission
  mobile?: boolean
  /** Sidebar section; the overview sits above every section. */
  group?: AdminNavGroup
}

export const ADMIN_NAV_GROUPS = ['sales', 'catalog'] as const
export type AdminNavGroup = (typeof ADMIN_NAV_GROUPS)[number] | 'settings'

export const ADMIN_NAV: AdminNavItem[] = [
  { key: 'overview', url: '/admin', icon: LayoutDashboard, mobile: true },
  {
    key: 'inbox',
    group: 'sales',
    url: '/admin/inbox',
    icon: MessagesSquare,
    permission: 'chat:reply',
    mobile: true,
  },
  {
    key: 'orders',
    group: 'sales',
    url: '/admin/orders',
    icon: Receipt,
    permission: 'orders:read',
    mobile: true,
  },
  {
    key: 'products',
    group: 'catalog',
    url: '/admin/products',
    icon: Package,
    permission: 'products:write',
    mobile: true,
  },
  {
    key: 'posts',
    group: 'catalog',
    url: '/admin/posts',
    icon: FileText,
    permission: 'posts:write',
    mobile: true,
  },
  {
    key: 'channels',
    url: '/admin/channels',
    icon: Plug,
    permission: 'channels:manage',
    group: 'settings',
  },
  {
    key: 'settings',
    url: '/admin/settings',
    icon: Settings,
    permission: 'settings:manage',
    group: 'settings',
  },
  {
    key: 'users',
    url: '/admin/users',
    icon: UserCog,
    permission: 'users:manage',
    group: 'settings',
  },
]

export function isActive(pathname: string, url: string): boolean {
  return url === '/admin' ? pathname === '/admin' : pathname.startsWith(url)
}
