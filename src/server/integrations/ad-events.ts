import 'server-only'
import { env } from '@/lib/env'
import { sha256Hex } from '@/lib/crypto'

const META_GRAPH_VERSION = 'v23.0'

export type PurchaseEvent = {
  eventId: string
  eventTime: Date
  value: number
  email: string | null
  phone: string
  ipAddress: string | null
  userAgent: string | null
  pageUrl: string
  contents: { id: string; quantity: number; price: number }[]
}

const normalizePhone = (phone: string) => phone.replace(/\D/g, '').replace(/^0/, '62')
const hashed = (value: string | null) => (value ? sha256Hex(value.trim().toLowerCase()) : undefined)

export async function sendMetaPurchase(pixelId: string, event: PurchaseEvent) {
  if (!env.META_CAPI_ACCESS_TOKEN) return 'skipped'
  const response = await fetch(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/${pixelId}/events`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.META_CAPI_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        data: [
          {
            event_name: 'Purchase',
            event_time: Math.floor(event.eventTime.getTime() / 1000),
            event_id: event.eventId,
            action_source: 'website',
            event_source_url: event.pageUrl,
            user_data: {
              em: hashed(event.email) ? [hashed(event.email)] : undefined,
              ph: [sha256Hex(normalizePhone(event.phone))],
              client_ip_address: event.ipAddress ?? undefined,
              client_user_agent: event.userAgent ?? undefined,
            },
            custom_data: {
              currency: 'IDR',
              value: event.value,
              content_type: 'product',
              contents: event.contents.map((item) => ({
                id: item.id,
                quantity: item.quantity,
                item_price: item.price,
              })),
            },
          },
        ],
      }),
    }
  )
  if (!response.ok) throw new Error(`Meta CAPI HTTP ${response.status}`)
  return 'sent'
}

export async function sendTiktokPurchase(pixelCode: string, event: PurchaseEvent) {
  if (!env.TIKTOK_EVENTS_ACCESS_TOKEN) return 'skipped'
  const response = await fetch('https://business-api.tiktok.com/open_api/v1.3/event/track/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Access-Token': env.TIKTOK_EVENTS_ACCESS_TOKEN },
    body: JSON.stringify({
      event_source: 'web',
      event_source_id: pixelCode,
      data: [
        {
          event: 'CompletePayment',
          event_time: Math.floor(event.eventTime.getTime() / 1000),
          event_id: event.eventId,
          user: {
            email: hashed(event.email),
            phone: sha256Hex(`+${normalizePhone(event.phone)}`),
            ip: event.ipAddress ?? undefined,
            user_agent: event.userAgent ?? undefined,
          },
          page: { url: event.pageUrl },
          properties: {
            currency: 'IDR',
            value: event.value,
            content_type: 'product',
            contents: event.contents.map((item) => ({
              content_id: item.id,
              quantity: item.quantity,
              price: item.price,
            })),
          },
        },
      ],
    }),
  })
  const body = (await response.json()) as { code?: number; message?: string }
  if (!response.ok || body.code !== 0)
    throw new Error(`TikTok Events API: ${body.message ?? response.status}`)
  return 'sent'
}
