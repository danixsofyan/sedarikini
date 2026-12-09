import { ThemeProvider } from 'next-themes'

export default function AdminRootLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      {children}
    </ThemeProvider>
  )
}
