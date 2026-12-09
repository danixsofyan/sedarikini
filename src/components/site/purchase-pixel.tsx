'use client'

import { useEffect } from 'react'
import { trackEvent } from './pixels'

export function PurchasePixel({
  code,
  value,
  contentIds,
}: {
  code: string
  value: number
  contentIds: string[]
}) {
  useEffect(() => {
    const key = `sdk_purchase_${code}`
    if (window.sessionStorage.getItem(key)) return
    const timer = setTimeout(() => {
      trackEvent(
        'Purchase',
        { value, currency: 'IDR', content_ids: contentIds, content_type: 'product' },
        code
      )
      window.sessionStorage.setItem(key, '1')
    }, 2500)
    return () => clearTimeout(timer)
  }, [code, value, contentIds])
  return null
}
