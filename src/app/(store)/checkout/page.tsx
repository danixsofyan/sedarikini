import type { Metadata } from 'next'
import { Checkout } from '@/components/storefront/checkout'
import { StoreHeader } from '@/components/storefront/store-header'
import { getPublicSettings } from '@/server/services/settings.service'

export const metadata: Metadata = { title: 'Pembayaran', robots: { index: false } }

export default async function CheckoutPage() {
  const settings = await getPublicSettings()
  return (
    <>
      <StoreHeader storeName={settings.storeName} title="Pembayaran" />
      <Checkout
        shippingFlatRate={settings.shippingFlatRate}
        freeShippingMinimum={settings.freeShippingMinimum}
      />
    </>
  )
}
