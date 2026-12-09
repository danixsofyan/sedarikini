import 'server-only'
import { db } from '@/lib/db'
import { decrypt, encrypt } from '@/lib/crypto'
import { env } from '@/lib/env'
import { AppError } from '@/lib/errors'
import { logger } from '@/lib/logger'
import * as shopee from '../integrations/shopee/client'
import { verifyPush } from '../integrations/shopee/signing'
import { channelRepository, type ChannelAccount } from '../repositories/channel.repository'
import { inventoryRepository } from '../repositories/inventory.repository'
import { orderRepository } from '../repositories/order.repository'

const SHOPEE_CALLBACK_PATH = '/api/channels/shopee/callback'
export const SHOPEE_STATE_COOKIE = 'shopee_oauth_state'
export const SHOPEE_STATE_COOKIE_PATH = '/api/channels/shopee'
export const SHOPEE_PUSH_PATH = '/api/webhooks/shopee'
const TOKEN_MARGIN_MS = 5 * 60 * 1000

type OrderStatus = 'pending_payment' | 'paid' | 'processing' | 'shipped' | 'completed' | 'cancelled'

const STOCK_HOLDING: OrderStatus[] = ['pending_payment', 'paid', 'processing']

const SHOPEE_STATUS: Record<string, OrderStatus> = {
  UNPAID: 'pending_payment',
  READY_TO_SHIP: 'paid',
  PROCESSED: 'processing',
  RETRY_SHIP: 'processing',
  SHIPPED: 'shipped',
  TO_CONFIRM_RECEIVE: 'shipped',
  TO_RETURN: 'shipped',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
}

export function shopeeConnectUrl(state: string) {
  return shopee.buildAuthUrl(
    `${env.APP_URL}${SHOPEE_CALLBACK_PATH}?state=${encodeURIComponent(state)}`
  )
}

export async function connectShopee(code: string, shopId: string) {
  const tokens = await shopee.getAccessToken(code, shopId)
  const shopName = await shopee.getShopName(tokens.accessToken, shopId)
  return channelRepository.upsertAccount({
    channel: 'shopee',
    externalShopId: shopId,
    shopName,
    accessTokenEnc: encrypt(tokens.accessToken),
    refreshTokenEnc: encrypt(tokens.refreshToken),
    tokenExpiresAt: new Date(Date.now() + tokens.expiresInSeconds * 1000),
    status: 'connected',
    syncError: null,
    deletedAt: null,
  })
}

async function shopeeToken(account: ChannelAccount, force = false): Promise<string> {
  if (!account.accessTokenEnc || !account.refreshTokenEnc) {
    throw new AppError('conflict', 'Toko Shopee belum terhubung.')
  }
  const fresh =
    account.tokenExpiresAt && account.tokenExpiresAt.getTime() - Date.now() > TOKEN_MARGIN_MS
  if (fresh && !force) return decrypt(account.accessTokenEnc)
  try {
    const tokens = await shopee.refreshAccessToken(
      decrypt(account.refreshTokenEnc),
      account.externalShopId
    )
    await channelRepository.updateAccount(account.id, {
      accessTokenEnc: encrypt(tokens.accessToken),
      refreshTokenEnc: encrypt(tokens.refreshToken),
      tokenExpiresAt: new Date(Date.now() + tokens.expiresInSeconds * 1000),
      status: 'connected',
      syncError: null,
    })
    return tokens.accessToken
  } catch (error) {
    await channelRepository.updateAccount(account.id, {
      status: 'expired',
      syncError: String(error),
    })
    throw error
  }
}

export async function importShopeeListings(accountId: string) {
  const account = await channelRepository.findAccount(accountId)
  if (!account || account.channel !== 'shopee')
    throw new AppError('notFound', 'Akun Shopee tidak ditemukan.')
  const token = await shopeeToken(account)
  const listings = await shopee.listListings(token, account.externalShopId)
  const variants = await channelRepository.variantsBySku(
    listings.map((l) => l.sku.toUpperCase()).filter(Boolean)
  )
  const bySku = new Map(variants.map((variant) => [variant.sku, variant.id]))
  let matched = 0
  for (const listing of listings) {
    const variantId = bySku.get(listing.sku.toUpperCase())
    if (!variantId) continue
    await channelRepository.upsertListing({
      channelAccountId: account.id,
      variantId,
      externalItemId: listing.itemId,
      externalModelId: listing.modelId,
    })
    matched++
  }
  await channelRepository.updateAccount(account.id, { lastSyncedAt: new Date() })
  return {
    total: listings.length,
    matched,
    unmatched: listings
      .filter((l) => !bySku.has(l.sku.toUpperCase()))
      .map((l) => `${l.name} (${l.sku || 'tanpa SKU'})`),
  }
}

export async function pushStockToChannels(variantIds: string[]) {
  const listings = await channelRepository.listingsForVariants(variantIds)
  const byAccount = Map.groupBy(listings, (listing) => listing.channelAccountId)
  for (const [accountId, accountListings] of byAccount) {
    const account = await channelRepository.findAccount(accountId)
    if (!account || account.status === 'disconnected') continue
    const stockById = new Map(accountListings.map((listing) => [listing.id, listing.stockQty]))
    for (const [itemId, itemListings] of Map.groupBy(
      accountListings,
      (listing) => listing.externalItemId
    )) {
      const ids = itemListings.map((listing) => listing.id)
      try {
        if (account.channel !== 'shopee')
          throw new AppError('notConfigured', 'Kanal belum didukung.')
        const token = await shopeeToken(account)
        await shopee.updateStock(
          token,
          account.externalShopId,
          itemId,
          itemListings.map((listing) => ({
            modelId: listing.externalModelId,
            stock: listing.stockQty,
          }))
        )
        await channelRepository.markPushed(ids, stockById, null)
      } catch (error) {
        logger.error({ err: error, account_id: accountId, item_id: itemId }, 'stock push failed')
        await channelRepository.markPushed(ids, stockById, String(error).slice(0, 500))
      }
    }
  }
}

function amounts(order: shopee.ShopeeOrder) {
  const subtotal = (order.item_list ?? []).reduce(
    (sum, item) => sum + Math.round(item.model_discounted_price) * item.model_quantity_purchased,
    0
  )
  const total = Math.round(order.total_amount)
  return {
    subtotal,
    total,
    shippingCost: Math.max(0, total - subtotal),
    discount: Math.max(0, subtotal - total),
  }
}

async function applyShopeeOrder(
  account: ChannelAccount,
  order: shopee.ShopeeOrder
): Promise<string[]> {
  const status = SHOPEE_STATUS[order.order_status]
  if (!status) return []
  const existing = await orderRepository.findByExternal('shopee', order.order_sn)

  return db.transaction(async (tx) => {
    const touched: string[] = []
    if (!existing) {
      const items = await Promise.all(
        (order.item_list ?? []).map(async (item) => ({
          item,
          variantId: await channelRepository.variantByListing(
            account.id,
            String(item.item_id),
            item.model_id ? String(item.model_id) : ''
          ),
        }))
      )
      const created = await orderRepository.insert(
        tx,
        {
          code: `SHP-${order.order_sn}`,
          channel: 'shopee',
          channelAccountId: account.id,
          externalOrderId: order.order_sn,
          status,
          customerName: order.buyer_username ?? 'Pembeli Shopee',
          ...amounts(order),
          paidAt: status === 'pending_payment' || status === 'cancelled' ? null : new Date(),
          cancelledAt: status === 'cancelled' ? new Date() : null,
          createdAt: new Date(order.create_time * 1000),
        },
        items.map(({ item, variantId }) => ({
          variantId,
          productName: item.item_name,
          variantName: item.model_name || '-',
          sku: item.model_sku || item.item_sku || '-',
          unitPrice: Math.round(item.model_discounted_price),
          qty: item.model_quantity_purchased,
        }))
      )
      const deduct =
        STOCK_HOLDING.includes(status) && order.create_time * 1000 > account.createdAt.getTime()
      if (deduct) {
        for (const { item, variantId } of items) {
          if (!variantId) continue
          const result = await inventoryRepository
            .move(tx, {
              variantId,
              qtyChange: -item.model_quantity_purchased,
              reason: 'marketplace',
              channel: 'shopee',
              reference: created.code,
            })
            .catch((error: unknown) => {
              if (error instanceof AppError && error.code === 'SDK-4092') {
                return inventoryRepository.move(tx, {
                  variantId,
                  setTo: 0,
                  reason: 'marketplace',
                  channel: 'shopee',
                  reference: created.code,
                  note: 'Stok web lebih kecil dari pesanan Shopee',
                })
              }
              throw error
            })
          if (result.changed) touched.push(variantId)
        }
      }
      return touched
    }

    const locked = await orderRepository.lockById(tx, existing.id)
    if (!locked || locked.status === status) return touched
    await orderRepository.update(tx, locked.id, {
      status,
      ...(status === 'cancelled' ? { cancelledAt: new Date() } : {}),
      ...(status === 'shipped' && !locked.shippedAt ? { shippedAt: new Date() } : {}),
    })
    if (status === 'cancelled' && locked.status !== 'cancelled') {
      touched.push(...(await inventoryRepository.releaseReference(tx, locked.code, 'shopee')))
    }
    return touched
  })
}

export async function syncShopeeOrders(
  account: ChannelAccount,
  orderSns: string[],
  accessToken?: string
) {
  if (orderSns.length === 0) return 0
  const token = accessToken ?? (await shopeeToken(account))
  const orders = await shopee.orderDetails(token, account.externalShopId, orderSns)
  const touched = new Set<string>()
  for (const order of orders)
    for (const id of await applyShopeeOrder(account, order)) touched.add(id)
  if (touched.size > 0) await pushStockToChannels([...touched])
  return orders.length
}

export async function reconcileShopee(hours = 48) {
  const results: { account: string; orders: number; error?: string }[] = []
  for (const account of await channelRepository.listAccounts()) {
    if (account.channel !== 'shopee' || account.status === 'disconnected') continue
    try {
      const token = await shopeeToken(account, true)
      const to = Math.floor(Date.now() / 1000)
      const sns = await shopee.listOrderSns(token, account.externalShopId, to - hours * 3600, to)
      const count = await syncShopeeOrders(account, sns, token)
      await channelRepository.updateAccount(account.id, {
        lastSyncedAt: new Date(),
        syncError: null,
      })
      results.push({ account: account.shopName, orders: count })
    } catch (error) {
      logger.error({ err: error, account_id: account.id }, 'shopee reconcile failed')
      results.push({ account: account.shopName, orders: 0, error: String(error) })
    }
  }
  return results
}

export async function receiveShopeePush(rawBody: string, authorization: string) {
  const { partnerKey } = shopee.shopeeConfig()
  if (!verifyPush(partnerKey, `${env.APP_URL}${SHOPEE_PUSH_PATH}`, rawBody, authorization)) {
    throw new AppError('unauthorized', 'Invalid signature')
  }
  const payload = JSON.parse(rawBody) as {
    code?: number
    shop_id?: number
    timestamp?: number
    data?: { ordersn?: string; status?: string; update_time?: number }
  }
  const eventId = await channelRepository.recordEvent({
    channel: 'shopee',
    eventKey: `${payload.shop_id}:${payload.code}:${payload.data?.ordersn ?? ''}:${payload.data?.status ?? ''}:${payload.data?.update_time ?? payload.timestamp}`,
    eventType: String(payload.code ?? 'unknown'),
    payload,
  })
  if (eventId) await processShopeeEvent(eventId, payload)
}

async function processShopeeEvent(
  eventId: string,
  payload: { code?: number; shop_id?: number; data?: { ordersn?: string } }
) {
  try {
    if (payload.code === 3 && payload.data?.ordersn && payload.shop_id) {
      const account = await channelRepository.findAccountByShop('shopee', String(payload.shop_id))
      if (account) await syncShopeeOrders(account, [payload.data.ordersn])
    }
    await channelRepository.finishEvent(eventId, null)
  } catch (error) {
    logger.error({ err: error, event_id: eventId }, 'shopee event failed')
    await channelRepository.finishEvent(eventId, String(error).slice(0, 500))
  }
}

export async function retryPendingEvents() {
  const events = await channelRepository.pendingEvents()
  for (const event of events) {
    if (event.channel === 'shopee') await processShopeeEvent(event.id, event.payload as never)
  }
  return events.length
}

export const listChannelAccounts = () => channelRepository.listAccounts()
export const listAccountListings = (id: string) => channelRepository.listingsForAccount(id)
export const disconnectChannel = (id: string) => channelRepository.disconnect(id)
export const isShopeeReady = shopee.isShopeeConfigured
