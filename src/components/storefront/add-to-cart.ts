'use client'

import { cart } from '@/components/site/cart-store'
import { trackEvent } from '@/components/site/pixels'
import type { StorefrontVariant } from './catalog'

export function addToCart(variant: StorefrontVariant, qty: number) {
  cart.add({
    variantId: variant.variantId,
    sku: variant.sku,
    productSlug: variant.slug,
    productName: variant.productName,
    variantName: variant.variantName,
    price: variant.price,
    qty,
  })
  trackEvent('AddToCart', {
    content_ids: [variant.sku],
    content_name: variant.productName,
    content_type: 'product',
    value: variant.price * qty,
    currency: 'IDR',
  })
}
