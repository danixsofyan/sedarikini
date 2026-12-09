import type { Metadata } from 'next'
import { CheckoutForm } from '@/components/site/checkout-form'
import { getPublicSettings } from '@/server/services/settings.service'

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } }

export default async function CheckoutPage() {
  const settings = await getPublicSettings()
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Checkout</h1>
      <CheckoutForm
        shippingFlatRate={settings.shippingFlatRate}
        freeShippingMinimum={settings.freeShippingMinimum}
      />
    </div>
  )
}
