import 'server-only'
import { db } from '@/lib/db'
import { AppError } from '@/lib/errors'
import type * as shopee from '../integrations/shopee/client'
import { channelRepository, type ChannelAccount } from '../repositories/channel.repository'
import { inventoryRepository, type Executor } from '../repositories/inventory.repository'
import { orderRepository } from '../repositories/order.repository'

type OrderStatus = 'pending_payment' | 'paid' | 'processing' | 'shipped' | 'completed' | 'cancelled'
type ShopeeItem = NonNullable<shopee.ShopeeOrder['item_list']>[number]
type ResolvedItem = { item: ShopeeItem; variantId: string | null }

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

function resolveItems(account: ChannelAccount, order: shopee.ShopeeOrder) {
  return Promise.all(
    (order.item_list ?? []).map(async (item) => ({
      item,
      variantId: await channelRepository.variantByListing(
        account.id,
        String(item.item_id),
        item.model_id ? String(item.model_id) : ''
      ),
    }))
  )
}

function deductOne(tx: Executor, variantId: string, qty: number, reference: string) {
  const base = { variantId, reason: 'marketplace' as const, channel: 'shopee' as const, reference }
  return inventoryRepository.move(tx, { ...base, qtyChange: -qty }).catch((error: unknown) => {
    if (!(error instanceof AppError && error.code === 'SDK-4092')) throw error
    return inventoryRepository.move(tx, {
      ...base,
      setTo: 0,
      note: 'Stok web lebih kecil dari pesanan Shopee',
    })
  })
}

async function deductStock(tx: Executor, items: ResolvedItem[], reference: string) {
  const touched: string[] = []
  for (const { item, variantId } of items) {
    if (!variantId) continue
    const result = await deductOne(tx, variantId, item.model_quantity_purchased, reference)
    if (result.changed) touched.push(variantId)
  }
  return touched
}

async function insertShopeeOrder(
  tx: Executor,
  account: ChannelAccount,
  order: shopee.ShopeeOrder,
  status: OrderStatus
) {
  const items = await resolveItems(account, order)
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
  return deduct ? deductStock(tx, items, created.code) : []
}

async function updateShopeeOrder(tx: Executor, orderId: string, status: OrderStatus) {
  const locked = await orderRepository.lockById(tx, orderId)
  if (!locked || locked.status === status) return []
  await orderRepository.update(tx, locked.id, {
    status,
    ...(status === 'cancelled' ? { cancelledAt: new Date() } : {}),
    ...(status === 'shipped' && !locked.shippedAt ? { shippedAt: new Date() } : {}),
  })
  if (status !== 'cancelled') return []
  return inventoryRepository.releaseReference(tx, locked.code, 'shopee')
}

export async function applyShopeeOrder(
  account: ChannelAccount,
  order: shopee.ShopeeOrder
): Promise<string[]> {
  const status = SHOPEE_STATUS[order.order_status]
  if (!status) return []
  const existing = await orderRepository.findByExternal('shopee', order.order_sn)
  return db.transaction((tx) =>
    existing
      ? updateShopeeOrder(tx, existing.id, status)
      : insertShopeeOrder(tx, account, order, status)
  )
}
