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
}

export const ADMIN_NAV: AdminNavItem[] = [
  { key: 'overview', url: '/admin', icon: LayoutDashboard, mobile: true },
  {
    key: 'inbox',
    url: '/admin/inbox',
    icon: MessagesSquare,
    permission: 'chat:reply',
    mobile: true,
  },
  {
    key: 'orders',
    url: '/admin/orders',
    icon: Receipt,
    permission: 'orders:read',
    mobile: true,
  },
  {
    key: 'products',
    url: '/admin/products',
    icon: Package,
    permission: 'products:write',
    mobile: true,
  },
  {
    key: 'posts',
    url: '/admin/posts',
    icon: FileText,
    permission: 'posts:write',
    mobile: true,
  },
  { key: 'channels', url: '/admin/channels', icon: Plug, permission: 'channels:manage' },
  { key: 'settings', url: '/admin/settings', icon: Settings, permission: 'settings:manage' },
  { key: 'users', url: '/admin/users', icon: UserCog, permission: 'users:manage' },
]

export function isActive(pathname: string, url: string): boolean {
  return url === '/admin' ? pathname === '/admin' : pathname.startsWith(url)
}
