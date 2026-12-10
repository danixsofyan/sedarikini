import { readFileSync } from 'node:fs'
import postgres from 'postgres'

const [sourceUrlFile, projectId, ...flags] = process.argv.slice(2)
const dryRun = flags.includes('--dry-run')
if (!process.env.DATABASE_URL || !sourceUrlFile || !projectId) {
  process.stderr.write(
    'Usage: DATABASE_URL=... node scripts/import-pebisnice-orders.mjs <source-url-file> <project-id> [--dry-run]\n'
  )
  process.exit(1)
}

const skuMapFile = new URL('./data/pebisnice-sku-map.csv', import.meta.url)
const proposedSku = new Map(
  readFileSync(skuMapFile, 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(','))
    .map(([variantId, , sku]) => [variantId, sku])
)

const source = postgres(readFileSync(sourceUrlFile, 'utf8').trim(), { prepare: false, max: 1 })
const target = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 })

const STATUSES = new Set(['processing', 'shipped', 'completed', 'cancelled'])
const FEE_TYPES = new Set(['commission', 'service_fee', 'ams', 'voucher'])
const rupiah = (value) => Math.round(Number(value ?? 0))
const fromUnix = (seconds) => (seconds ? new Date(seconds * 1000) : null)

async function ensureAccount(tx, store) {
  const [existing] = await tx`
    select id from store.channel_accounts
    where channel = 'shopee' and external_shop_id = ${store.platform_store_id} and deleted_at is null`
  if (existing) return existing.id
  const [created] = await tx`
    insert into store.channel_accounts (channel, external_shop_id, shop_name, status)
    values ('shopee', ${store.platform_store_id}, ${store.store_name}, 'disconnected')
    returning id`
  return created.id
}

async function loadVariants(tx) {
  const rows =
    await tx`select id, upper(sku) as sku from store.product_variants where deleted_at is null`
  return new Map(rows.map((row) => [row.sku, row.id]))
}

function orderValues(row, accountId) {
  const order = row.raw_data?.order ?? {}
  const subtotal = rupiah(row.gross_amount)
  const discount = rupiah(row.discount_amount)
  const isCancelled = row.status === 'cancelled'
  const isShipped = row.status === 'shipped' || row.status === 'completed'
  return {
    code: `SHP-${row.order_id}`,
    channel: 'shopee',
    channel_account_id: accountId,
    external_order_id: row.order_id,
    status: row.status,
    customer_name: order.buyer_username || 'Pembeli Shopee',
    subtotal,
    shipping_cost: 0,
    discount,
    total: subtotal - discount,
    marketplace_payload: row.raw_data,
    paid_at: isCancelled ? null : (fromUnix(order.pay_time) ?? row.order_date),
    shipped_at: isShipped ? fromUnix(order.pickup_done_time) : null,
    cancelled_at: isCancelled ? (fromUnix(order.update_time) ?? row.order_date) : null,
    created_at: row.order_date,
  }
}

async function upsertOrder(tx, values) {
  const [saved] = await tx`
    insert into store.orders ${tx(values)}
    on conflict (channel, external_order_id) where external_order_id is not null
    do update set
      status = excluded.status,
      customer_name = excluded.customer_name,
      subtotal = excluded.subtotal,
      discount = excluded.discount,
      total = excluded.total,
      marketplace_payload = excluded.marketplace_payload,
      paid_at = excluded.paid_at,
      shipped_at = excluded.shipped_at,
      cancelled_at = excluded.cancelled_at,
      updated_at = now()
    where store.orders.marketplace_payload is not null
      and not exists (
        select 1 from store.inventory_movements m where m.reference = store.orders.code
      )
    returning id, (xmax = 0) as inserted`
  return saved
}

function orderLine(orderId, item, row, variants) {
  return {
    order_id: orderId,
    variant_id:
      variants.get(proposedSku.get(item.product_variant_id) ?? '') ??
      variants.get(String(item.sku ?? '').toUpperCase()) ??
      null,
    product_name: item.product_name,
    variant_name: item.variant_name || '-',
    sku: item.sku || '-',
    unit_price: rupiah(item.unit_price),
    unit_cost: Number(item.hpp_at_time) > 0 ? rupiah(item.hpp_at_time) : null,
    qty: item.qty,
    created_at: row.order_date,
  }
}

function orderFee(orderId, fee) {
  return {
    order_id: orderId,
    fee_type: FEE_TYPES.has(fee.fee_type) ? fee.fee_type : 'other',
    label: fee.label || fee.fee_type,
    amount: rupiah(fee.amount),
    created_at: fee.created_at,
  }
}

async function replaceLines(tx, orderId, row, context) {
  await tx`delete from store.order_items where order_id = ${orderId}`
  await tx`delete from store.order_fees where order_id = ${orderId}`
  const lines = (context.itemsByTransaction.get(row.id) ?? []).map((item) =>
    orderLine(orderId, item, row, context.variants)
  )
  if (lines.length) await tx`insert into store.order_items ${tx(lines)}`
  const fees = (context.feesByTransaction.get(row.id) ?? []).map((fee) => orderFee(orderId, fee))
  if (fees.length) await tx`insert into store.order_fees ${tx(fees)}`
}

async function countImported(tx, accountId) {
  const [check] = await tx`
    select count(*)::int as orders,
      (select count(*)::int from store.order_items i join store.orders o on o.id = i.order_id where o.channel_account_id = ${accountId}) as items,
      (select count(*)::int from store.order_fees f join store.orders o on o.id = f.order_id where o.channel_account_id = ${accountId}) as fees,
      coalesce(sum(subtotal), 0)::bigint as gross
    from store.orders where channel_account_id = ${accountId}`
  return check
}

try {
  await source`set default_transaction_read_only = on`
  const [store] = await source`
    select platform_store_id, store_name from stores
    where project_id = ${projectId} and platform = 'shopee' and deleted_at is null`
  if (!store) throw new Error('No Shopee store in the source project')

  const transactions = await source`
    select id, order_id, order_date, status, gross_amount, discount_amount, raw_data
    from transactions
    where project_id = ${projectId} and channel = 'marketplace' and deleted_at is null
    order by order_date`
  const items = await source`
    select transaction_id, product_variant_id, product_name, variant_name, sku, qty, unit_price, hpp_at_time
    from transaction_items where project_id = ${projectId}`
  const fees = await source`
    select transaction_id, fee_type, label, amount, created_at
    from transaction_fees where project_id = ${projectId}`

  const group = (rows) => {
    const map = new Map()
    for (const row of rows)
      map.set(row.transaction_id, [...(map.get(row.transaction_id) ?? []), row])
    return map
  }
  const itemsByTransaction = group(items)
  const feesByTransaction = group(fees)

  const unknownStatus = transactions.filter((row) => !STATUSES.has(row.status))
  if (unknownStatus.length) throw new Error(`Unmapped status: ${unknownStatus[0].status}`)

  const summary = await target
    .begin(async (tx) => {
      const accountId = await ensureAccount(tx, store)
      const context = {
        accountId,
        variants: await loadVariants(tx),
        itemsByTransaction,
        feesByTransaction,
      }
      const counts = { created: 0, updated: 0, skipped: 0 }
      for (const row of transactions) {
        const saved = await upsertOrder(tx, orderValues(row, accountId))
        if (!saved) {
          counts.skipped++
          continue
        }
        counts[saved.inserted ? 'created' : 'updated']++
        await replaceLines(tx, saved.id, row, context)
      }
      const result = { ...counts, ...(await countImported(tx, accountId)) }
      if (dryRun) throw Object.assign(new Error('dry run'), { summary: result })
      return result
    })
    .catch((error) => {
      if (error.summary) return { ...error.summary, rolledBack: true }
      throw error
    })

  process.stdout.write(
    `${JSON.stringify({ source: { transactions: transactions.length, items: items.length, fees: fees.length }, target: summary })}\n`
  )
} finally {
  await source.end()
  await target.end()
}
