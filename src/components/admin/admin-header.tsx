'use client'

import Image from 'next/image'
import Link from 'next/link'
import {
  Bell,
  ChevronDown,
  ExternalLink,
  LogOut,
  Moon,
  Settings as SettingsIcon,
  Sun,
  UserRound,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { logoutAction } from '@/app/admin/auth-actions'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import type { USER_ROLES } from '@/core/schema/core'
import { useMounted } from '@/hooks/use-mounted'
import { cn } from '@/lib/utils'
import { LocaleSwitcher } from './locale-switcher'

type HeaderUser = { name: string; email: string; role: (typeof USER_ROLES)[number] }

function ThemeMenu() {
  const t = useTranslations('header')
  const { setTheme } = useTheme()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex size-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
          <div className="relative flex size-5 items-center justify-center">
            <Sun className="h-full w-full scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
            <Moon className="absolute h-full w-full scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
          </div>
          <span className="sr-only">{t('toggleTheme')}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-32">
        <DropdownMenuItem onClick={() => setTheme('light')} className="cursor-pointer">
          <Sun className="mr-2 h-4 w-4" />
          <span>{t('light')}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')} className="cursor-pointer">
          <Moon className="mr-2 h-4 w-4" />
          <span>{t('dark')}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')} className="cursor-pointer">
          <SettingsIcon className="mr-2 h-4 w-4" />
          <span>{t('system')}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function UserMenu({ user }: { user: HeaderUser }) {
  const t = useTranslations('header')
  const tr = useTranslations('roles')
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-lg p-0.5 transition-all hover:bg-slate-100 dark:hover:bg-slate-800">
          <Image
            src="/avatar.png"
            alt=""
            width={32}
            height={32}
            className="size-8 shrink-0 rounded-lg object-cover"
          />
          <div className="hidden flex-col items-start px-1 md:flex">
            <span className="text-xs leading-none font-bold">{user.name}</span>
            <span className="mt-1 text-[10px] leading-none text-slate-500 dark:text-slate-400">
              {tr(user.role)}
            </span>
          </div>
          <ChevronDown className="hidden size-3.5 text-slate-400 md:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56" sideOffset={8}>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1 py-1">
            <p className="text-sm leading-none font-semibold">{user.name}</p>
            <p className="text-xs leading-none text-slate-500 dark:text-slate-400">{user.email}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="cursor-pointer">
          <Link href="/admin/account">
            <UserRound className="mr-2 h-4 w-4" />
            <span>{t('myAccount')}</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer text-red-600 focus:bg-red-50 focus:text-red-700 dark:text-red-400 dark:focus:bg-red-950/50"
          onClick={() => void logoutAction()}
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>{t('logout')}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AuthToolbar({ className }: { className?: string }) {
  const mounted = useMounted()
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <LocaleSwitcher />
      {mounted ? <ThemeMenu /> : <div className="size-9" />}
    </div>
  )
}

export function AdminHeader({ user }: { user: HeaderUser }) {
  const t = useTranslations('header')
  const mounted = useMounted()

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-md md:px-8">
      <div className="flex min-w-0 items-center gap-2 md:gap-4">
        <div className="hidden items-center gap-2 md:flex">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-4" />
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <Image src="/avatar.png" alt="" width={32} height={32} className="size-8 rounded-lg" />
          <span className="text-sm font-bold tracking-tight">Sedarikini</span>
        </div>
      </div>

      <div className="flex flex-shrink-0 items-center gap-2 md:gap-4">
        <Link
          href="/"
          target="_blank"
          className="hidden items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground sm:inline-flex"
        >
          <ExternalLink className="size-3.5" />
          {t('viewStore')}
        </Link>
        <Link
          href="/admin/inbox"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <Bell className="size-5" />
          <span className="sr-only">{t('notifications')}</span>
        </Link>
        <LocaleSwitcher className="hidden sm:inline-flex" />
        {mounted ? <ThemeMenu /> : <div className="size-9" />}

        {mounted ? (
          <UserMenu user={user} />
        ) : (
          <div className="size-8 w-24 animate-pulse rounded-lg bg-muted" />
        )}
      </div>
    </header>
  )
}
