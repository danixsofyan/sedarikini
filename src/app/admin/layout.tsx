import { ThemeProvider } from 'next-themes'
import { adminThemeCss } from '@/lib/admin-theme'
import { getPublicSettings } from '@/server/services/settings.service'

async function AdminTheme() {
  return <style>{adminThemeCss(await getPublicSettings())}</style>
}

export default function AdminRootLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <AdminTheme />
      {children}
    </ThemeProvider>
  )
}
