import type { Metadata } from 'next'
import { Checkout } from '@/components/storefront/checkout'
import { getPublicSettings } from '@/server/services/settings.service'

export const metadata: Metadata = { title: 'Pembayaran', robots: { index: false } }

export default async function CheckoutPage() {
  const settings = await getPublicSettings()
  return (
    <Checkout
      storeName={settings.storeName}
      rules={{
        shippingFlatRate: settings.shippingFlatRate,
        freeShippingMinimum: settings.freeShippingMinimum,
        freeShippingMaximum: settings.freeShippingMaximum,
      }}
    />
  )
}
