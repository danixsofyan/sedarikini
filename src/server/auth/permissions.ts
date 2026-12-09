import type { UserRole } from '@/core/schema'

export const PERMISSIONS = [
  'posts:write',
  'products:write',
  'inventory:write',
  'orders:read',
  'orders:write',
  'chat:reply',
  'channels:manage',
  'settings:manage',
  'users:manage',
] as const

export type Permission = (typeof PERMISSIONS)[number]

const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  owner: PERMISSIONS,
  admin: PERMISSIONS.filter((permission) => permission !== 'users:manage'),
  editor: ['posts:write', 'products:write'],
  agent: ['orders:read', 'chat:reply'],
}

export function can(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission)
}
