import type { Metadata } from 'next'
import Link from 'next/link'
import { Checkout } from '@/components/storefront/checkout'
import { getPublicSettings } from '@/server/services/settings.service'

export const metadata: Metadata = { title: 'Pembayaran', robots: { index: false } }

export default async function CheckoutPage() {
  const settings = await getPublicSettings()
  return (
    <>
      <header className="flex items-center gap-3 border-b border-neutral-200 bg-[var(--sf-primary)] px-4 py-3 text-white">
        <Link href="/products" className="text-sm font-semibold">
          {settings.storeName}
        </Link>
        <span className="text-sm text-white/70">· Pembayaran</span>
      </header>
      <Checkout
        shippingFlatRate={settings.shippingFlatRate}
        freeShippingMinimum={settings.freeShippingMinimum}
      />
    </>
  )
}
