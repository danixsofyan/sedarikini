import 'server-only'
import { decrypt } from '@/lib/crypto'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'
import { sendMetaPurchase, sendTiktokPurchase, type PurchaseEvent } from '../integrations/ad-events'
import { orderRepository } from '../repositories/order.repository'
import { orderEmail } from './order.service'
import { settingsRepository } from '../repositories/settings.repository'

export async function trackPurchase(orderId: string) {
  const [order, settings] = await Promise.all([
    orderRepository.findById(orderId),
    settingsRepository.get(),
  ])
  if (!order || !order.customerPhoneEnc) return
  const items = await orderRepository.items(order.id)
  const event: PurchaseEvent = {
    eventId: order.code,
    eventTime: order.paidAt ?? new Date(),
    value: order.total,
    email: orderEmail(order),
    phone: decrypt(order.customerPhoneEnc),
    ipAddress: null,
    userAgent: null,
    pageUrl: `${env.APP_URL}/orders/${order.code}`,
    contents: items.map((item) => ({ id: item.sku, quantity: item.qty, price: item.unitPrice })),
  }
  const jobs = [
    settings.metaPixelId ? sendMetaPurchase(settings.metaPixelId, event) : null,
    settings.tiktokPixelId ? sendTiktokPurchase(settings.tiktokPixelId, event) : null,
  ]
  const results = await Promise.allSettled(jobs.filter((job) => job !== null))
  for (const result of results) {
    if (result.status === 'rejected') {
      logger.error({ err: result.reason, order_code: order.code }, 'purchase event failed')
    }
  }
}
