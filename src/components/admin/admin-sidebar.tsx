import { cookies } from 'next/headers'
import Image from 'next/image'
import { Sidebar, SidebarContent, SidebarHeader } from '@/components/ui/sidebar'
import { AdminSidebarNav, SIDEBAR_COLLAPSE_COOKIE } from './admin-sidebar-nav'

async function collapsedGroups(): Promise<string[]> {
  const raw = (await cookies()).get(SIDEBAR_COLLAPSE_COOKIE)?.value
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(raw))
    return Array.isArray(parsed) ? parsed.filter((key) => typeof key === 'string') : []
  } catch {
    return []
  }
}

export async function AdminSidebar({ allowed }: { allowed: string[] }) {
  return (
    <Sidebar
      className="hidden border-r border-sidebar-border bg-sidebar md:flex"
      collapsible="icon"
    >
      <SidebarHeader className="p-6 pb-2 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:p-3">
        <Image
          src="/logo-green.png"
          alt="Sedarikini"
          width={600}
          height={213}
          priority
          className="h-10 w-auto object-contain object-left group-data-[collapsible=icon]:hidden dark:hidden"
        />
        <Image
          src="/logo.png"
          alt="Sedarikini"
          width={600}
          height={213}
          priority
          className="hidden h-10 w-auto object-contain object-left dark:block dark:group-data-[collapsible=icon]:hidden"
        />
        <Image
          src="/avatar.png"
          alt="Sedarikini"
          width={256}
          height={256}
          className="hidden size-8 rounded-lg group-data-[collapsible=icon]:block"
        />
      </SidebarHeader>
      <SidebarContent className="py-6">
        <AdminSidebarNav allowed={allowed} initialCollapsed={await collapsedGroups()} />
      </SidebarContent>
    </Sidebar>
  )
}
