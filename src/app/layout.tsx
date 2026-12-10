import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { env } from '@/lib/env'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'], preload: false })

export const metadata: Metadata = {
  metadataBase: new URL(env.APP_URL || 'http://localhost:3000'),
  title: { default: 'Sedarikini — Produk reusable untuk rumah', template: '%s · Sedarikini' },
  description:
    'Sedarikini membuat kapas wajah kain, menspad kain, dan wet bag reusable handmade di Bandung Barat. Hemat, awet, dan mengurangi sampah sekali pakai.',
  openGraph: { siteName: 'Sedarikini', locale: 'id_ID', type: 'website' },
  twitter: { card: 'summary_large_image' },
  alternates: { types: { 'text/plain': '/llms.txt' } },
}

export const viewport: Viewport = { themeColor: '#012b26' }

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        {children}
        {env.VERCEL_ENV && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </body>
    </html>
  )
}
