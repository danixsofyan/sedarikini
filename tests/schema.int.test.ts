import postgres from 'postgres'
import { afterAll, describe, expect, it } from 'vitest'

const url = process.env.TEST_DATABASE_URL
const sql = url ? postgres(url, { max: 1, onnotice: () => {} }) : null

async function rollback(run: (tx: postgres.TransactionSql) => Promise<unknown>) {
  if (!sql) throw new Error('TEST_DATABASE_URL is not set')
  await sql
    .begin(async (tx) => {
      await run(tx)
      throw new Error('rollback')
    })
    .catch((error: Error) => {
      if (error.message !== 'rollback') throw error
    })
}

async function seedVariant(tx: postgres.TransactionSql) {
  const [product] =
    await tx`insert into store.products (slug, name) values ('kapas', 'Kapas') returning id`
  const [variant] = await tx`
    insert into store.product_variants (product_id, sku, name, price, weight_grams)
    values (${product!.id}, 'KPS-1', 'Isi 10', 45000, 100) returning id, updated_at`
  return variant!
}

describe.skipIf(!sql)('database integrity', () => {
  afterAll(() => sql?.end())

  it('rejects negative stock', () =>
    rollback(async (tx) => {
      const variant = await seedVariant(tx)
      await expect(
        tx`update store.product_variants set stock_qty = -1 where id = ${variant.id}`
      ).rejects.toThrow(/chk_product_variants_stock_qty/)
    }))

  it('keeps inventory movements append-only', () =>
    rollback(async (tx) => {
      const variant = await seedVariant(tx)
      const [movement] = await tx`
        insert into store.inventory_movements (variant_id, qty_change, qty_after, reason)
        values (${variant.id}, 5, 5, 'restock') returning id`
      await expect(
        tx`update store.inventory_movements set note = 'x' where id = ${movement!.id}`
      ).rejects.toThrow(/append-only/)
    }))

  it('names every foreign key fk_{table}_{column}', async () => {
    const rows = await sql!`
      select conname from pg_constraint
      where contype = 'f' and connamespace::regnamespace::text in ('core', 'blog', 'store')
        and conname not like 'fk\\_%'`
    expect(rows.map((row) => row.conname)).toEqual([])
  })

  it('rejects an order fee type outside the list', () =>
    rollback(async (tx) => {
      const [order] = await tx`
        insert into store.orders (code, customer_name, subtotal, total)
        values ('SDK-FEE', 'Ani', 45000, 45000) returning id`
      await expect(tx`
        insert into store.order_fees (order_id, fee_type, label, amount)
        values (${order!.id}, 'tax', 'Pajak', 1000)`).rejects.toThrow(/chk_order_fees_fee_type/)
    }))

  it('rejects an order whose total does not add up', () =>
    rollback(async (tx) => {
      await expect(tx`
        insert into store.orders (code, customer_name, subtotal, shipping_cost, total)
        values ('SDK-1', 'Ani', 45000, 10000, 50000)`).rejects.toThrow(/chk_orders_total/)
    }))

  it('requires a shop reference on marketplace orders', () =>
    rollback(async (tx) => {
      await expect(tx`
        insert into store.orders (code, channel, customer_name, subtotal, total)
        values ('SDK-2', 'shopee', 'Ani', 45000, 45000)`).rejects.toThrow(
        /chk_orders_marketplace_ref/
      )
    }))
})
