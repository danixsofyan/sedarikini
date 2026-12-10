import 'server-only'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'
import { signPublic, signShop } from './signing'

const AUTH_PATH = '/api/v2/shop/auth_partner'
const nowUnix = () => Math.floor(Date.now() / 1000)

export function shopeeConfig() {
  if (!env.SHOPEE_PARTNER_ID || !env.SHOPEE_PARTNER_KEY) {
    throw new AppError(
      'notConfigured',
      'Integrasi Shopee belum dikonfigurasi (SHOPEE_PARTNER_ID/KEY).'
    )
  }
  return {
    partnerId: env.SHOPEE_PARTNER_ID,
    partnerKey: env.SHOPEE_PARTNER_KEY,
    baseUrl: (env.SHOPEE_API_BASE_URL ?? 'https://partner.shopeemobile.com').replace(/\/+$/, ''),
  }
}

export const isShopeeConfigured = () => Boolean(env.SHOPEE_PARTNER_ID && env.SHOPEE_PARTNER_KEY)

export type ShopeeTokens = { accessToken: string; refreshToken: string; expiresInSeconds: number }

type Json = Record<string, unknown>

async function parse(response: Response): Promise<Json> {
  const data = (await response.json()) as Json
  if (data.error)
    throw new AppError('upstream', `Shopee: ${String(data.error)} ${String(data.message ?? '')}`)
  return data
}

function publicUrl(path: string) {
  const { partnerId, partnerKey, baseUrl } = shopeeConfig()
  const timestamp = nowUnix()
  const params = new URLSearchParams({
    partner_id: partnerId,
    timestamp: String(timestamp),
    sign: signPublic(partnerId, partnerKey, path, timestamp),
  })
  return `${baseUrl}${path}?${params}`
}

function shopUrl(
  path: string,
  accessToken: string,
  shopId: string,
  extra: Record<string, string> = {}
) {
  const { partnerId, partnerKey, baseUrl } = shopeeConfig()
  const timestamp = nowUnix()
  const params = new URLSearchParams({
    partner_id: partnerId,
    timestamp: String(timestamp),
    access_token: accessToken,
    shop_id: shopId,
    sign: signShop(partnerId, partnerKey, path, timestamp, accessToken, shopId),
    ...extra,
  })
  return `${baseUrl}${path}?${params}`
}

export function buildAuthUrl(redirectUrl: string) {
  const url = new URL(publicUrl(AUTH_PATH))
  url.searchParams.set('redirect', redirectUrl)
  return url.toString()
}

function tokens(data: Json): ShopeeTokens {
  return {
    accessToken: String(data.access_token),
    refreshToken: String(data.refresh_token),
    expiresInSeconds: Number(data.expire_in ?? 0),
  }
}

export async function getAccessToken(code: string, shopId: string) {
  const { partnerId } = shopeeConfig()
  const response = await fetch(publicUrl('/api/v2/auth/token/get'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, shop_id: Number(shopId), partner_id: Number(partnerId) }),
  })
  return tokens(await parse(response))
}

export async function refreshAccessToken(refreshToken: string, shopId: string) {
  const { partnerId } = shopeeConfig()
  const response = await fetch(publicUrl('/api/v2/auth/access_token/get'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      refresh_token: refreshToken,
      shop_id: Number(shopId),
      partner_id: Number(partnerId),
    }),
  })
  return tokens(await parse(response))
}

async function shopGet(
  path: string,
  accessToken: string,
  shopId: string,
  extra: Record<string, string> = {}
) {
  return parse(await fetch(shopUrl(path, accessToken, shopId, extra)))
}

async function shopPost(path: string, accessToken: string, shopId: string, body: unknown) {
  return parse(
    await fetch(shopUrl(path, accessToken, shopId), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  )
}

export async function getShopName(accessToken: string, shopId: string) {
  const info = await shopGet('/api/v2/shop/get_shop_info', accessToken, shopId)
  return String(info.shop_name ?? `Shopee ${shopId}`)
}

export type ShopeeListing = { itemId: string; modelId: string; sku: string; name: string }

type BaseItem = { item_id: number; item_name: string; item_sku?: string; has_model?: boolean }

async function listItemIds(accessToken: string, shopId: string) {
  const itemIds: string[] = []
  for (let offset = 0; ;) {
    const page = (
      await shopGet('/api/v2/product/get_item_list', accessToken, shopId, {
        offset: String(offset),
        page_size: '100',
        item_status: 'NORMAL',
      })
    ).response as
      { item?: { item_id: number }[]; has_next_page?: boolean; next_offset?: number } | undefined
    for (const item of page?.item ?? []) itemIds.push(String(item.item_id))
    if (!page?.has_next_page) return itemIds
    offset = Number(page.next_offset ?? offset + 100)
  }
}

async function itemListings(
  accessToken: string,
  shopId: string,
  item: BaseItem
): Promise<ShopeeListing[]> {
  const itemId = String(item.item_id)
  if (!item.has_model) {
    return [{ itemId, modelId: '', sku: item.item_sku ?? '', name: item.item_name }]
  }
  const models = (
    await shopGet('/api/v2/product/get_model_list', accessToken, shopId, { item_id: itemId })
  ).response as { model?: { model_id: number; model_sku?: string; model_name?: string }[] }
  return (models?.model ?? []).map((model) => ({
    itemId,
    modelId: String(model.model_id),
    sku: model.model_sku ?? '',
    name: `${item.item_name} - ${model.model_name ?? model.model_id}`,
  }))
}

export async function listListings(accessToken: string, shopId: string): Promise<ShopeeListing[]> {
  const itemIds = await listItemIds(accessToken, shopId)
  const listings: ShopeeListing[] = []
  for (let i = 0; i < itemIds.length; i += 50) {
    const info = (
      await shopGet('/api/v2/product/get_item_base_info', accessToken, shopId, {
        item_id_list: itemIds.slice(i, i + 50).join(','),
      })
    ).response as { item_list?: BaseItem[] }
    for (const item of info?.item_list ?? [])
      listings.push(...(await itemListings(accessToken, shopId, item)))
  }
  return listings
}

export async function updateStock(
  accessToken: string,
  shopId: string,
  itemId: string,
  models: { modelId: string; stock: number }[]
) {
  await shopPost('/api/v2/product/update_stock', accessToken, shopId, {
    item_id: Number(itemId),
    stock_list: models.map((model) => ({
      model_id: Number(model.modelId || 0),
      seller_stock: [{ stock: model.stock }],
    })),
  })
}

export type ShopeeOrder = {
  order_sn: string
  order_status: string
  total_amount: number
  buyer_username?: string
  create_time: number
  item_list?: {
    item_id: number
    model_id: number
    item_name: string
    model_name?: string
    item_sku?: string
    model_sku?: string
    model_quantity_purchased: number
    model_discounted_price: number
  }[]
}

export async function orderDetails(accessToken: string, shopId: string, orderSns: string[]) {
  const orders: ShopeeOrder[] = []
  for (let i = 0; i < orderSns.length; i += 50) {
    const detail = (
      await shopGet('/api/v2/order/get_order_detail', accessToken, shopId, {
        order_sn_list: orderSns.slice(i, i + 50).join(','),
        response_optional_fields: 'buyer_username,total_amount,item_list',
      })
    ).response as { order_list?: ShopeeOrder[] }
    orders.push(...(detail?.order_list ?? []))
  }
  return orders
}

export async function listOrderSns(
  accessToken: string,
  shopId: string,
  timeFrom: number,
  timeTo: number
) {
  const sns: string[] = []
  let cursor = ''
  for (;;) {
    const page = (
      await shopGet('/api/v2/order/get_order_list', accessToken, shopId, {
        time_range_field: 'update_time',
        time_from: String(timeFrom),
        time_to: String(timeTo),
        page_size: '50',
        cursor,
      })
    ).response as { order_list?: { order_sn: string }[]; more?: boolean; next_cursor?: string }
    for (const order of page?.order_list ?? []) sns.push(order.order_sn)
    if (!page?.more || !page.next_cursor) break
    cursor = page.next_cursor
  }
  return sns
}
