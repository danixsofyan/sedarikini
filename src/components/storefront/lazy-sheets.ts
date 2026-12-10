'use client'

import dynamic from 'next/dynamic'

export const VariantSheet = dynamic(() => import('./variant-sheet').then((m) => m.VariantSheet), {
  ssr: false,
})
export const CartSheet = dynamic(() => import('./cart-sheet').then((m) => m.CartSheet), {
  ssr: false,
})
export const ProductDetailView = dynamic(
  () => import('./product-detail-view').then((m) => m.ProductDetailView),
  { ssr: false }
)
