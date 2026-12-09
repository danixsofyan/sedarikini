import Image from 'next/image'
import { Sidebar, SidebarContent, SidebarHeader } from '@/components/ui/sidebar'
import { AdminSidebarNav } from './admin-sidebar-nav'

export function AdminSidebar({ allowed }: { allowed: string[] }) {
  return (
    <Sidebar
      className="hidden border-r border-sidebar-border bg-sidebar md:flex"
      collapsible="icon"
    >
      <SidebarHeader className="p-6 pb-2 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:p-3">
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:flex-col">
          <Image
            src="/logo-green.png"
            alt="Sedarikini"
            width={600}
            height={213}
            priority
            className="h-9 w-auto object-contain group-data-[collapsible=icon]:h-7 dark:hidden"
          />
          <Image
            src="/logo.png"
            alt="Sedarikini"
            width={600}
            height={213}
            priority
            className="hidden h-9 w-auto object-contain group-data-[collapsible=icon]:h-7 dark:block"
          />
          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-primary uppercase group-data-[collapsible=icon]:hidden">
            Admin
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent className="py-6">
        <AdminSidebarNav allowed={allowed} />
      </SidebarContent>
    </Sidebar>
  )
}
