import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { Suspense } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { AdminMobileNav } from '@/components/admin/admin-mobile-nav'
import { AdminSidebar } from '@/components/admin/admin-sidebar'
import { ADMIN_NAV } from '@/components/admin/nav-items'
import { SidebarProvider } from '@/components/ui/sidebar'
import { can } from '@/server/auth/permissions'
import { requireUser } from '@/server/auth/session'

export const metadata: Metadata = { title: 'Admin', robots: { index: false } }

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  const allowed = ADMIN_NAV.filter(
    (item) => !item.permission || can(user.role, item.permission)
  ).map((item) => item.url)
  return (
    <NextIntlClientProvider>
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-background text-slate-900 dark:text-slate-100">
          <AdminSidebar allowed={allowed} />
          <div className="flex min-w-0 flex-1 flex-col">
            <AdminHeader user={{ name: user.name, email: user.email, role: user.role }} />
            <main className="flex-1 overflow-y-auto p-4 pb-32 md:p-8 md:pb-8">
              <div className="mx-auto max-w-7xl space-y-8">{children}</div>
            </main>
            <AdminMobileNav allowed={allowed} />
          </div>
        </div>
      </SidebarProvider>
    </NextIntlClientProvider>
  )
}

export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <Shell>{children}</Shell>
    </Suspense>
  )
}
