// One-off: copy Shopee stock into the web catalog. Pebisnice keeps each variant's Shopee stock in
// `product_variants.platform_stock`, synced from the Shopee API; this reads it (read-only) and sets
// the matching web variant, found by the SKU in the map, through an `inventory_movements` row.
import { readFileSync } from 'node:fs'
import postgres from 'postgres'

const [sourceUrlFile, projectId, mapFile, ...flags] = process.argv.slice(2)
if (!process.env.DATABASE_URL || !sourceUrlFile || !projectId || !mapFile) {
  process.stderr.write(
    'Usage: DATABASE_URL=... node scripts/import-shopee-stock.mjs <source-url-file> <project-id> <sku-map.csv> [--dry-run]\n'
  )
  process.exit(1)
}
const dryRun = flags.includes('--dry-run')

const skuByVariant = new Map(
  readFileSync(mapFile, 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => {
      const [variantId, , sku] = line.split(',')
      return [variantId, sku]
    })
)

const source = postgres(readFileSync(sourceUrlFile, 'utf8').trim(), { prepare: false, max: 1 })
const target = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 })

try {
  // Pebisnice scopes rows to a project through row-level security on app.current_project_id.
  const rows = await source.begin('read only', async (tx) => {
    await tx`select set_config('app.current_project_id', ${projectId}, true)`
    return tx`
      select id, platform_stock from product_variants
      where id = any(${[...skuByVariant.keys()]}) and platform_stock is not null`
  })

  const summary = await target
    .begin(async (tx) => {
      const result = { read: rows.length, changed: 0, unchanged: 0, missingSku: [] }
      for (const row of rows) {
        const sku = skuByVariant.get(row.id)
        const [variant] = await tx`
          select id, stock_qty from store.product_variants
          where sku = ${sku} and deleted_at is null for update`
        if (!variant) {
          result.missingSku.push(sku)
          continue
        }
        const after = Math.max(0, Number(row.platform_stock))
        const change = after - variant.stock_qty
        if (change === 0) {
          result.unchanged++
          continue
        }
        await tx`update store.product_variants set stock_qty = ${after} where id = ${variant.id}`
        await tx`
          insert into store.inventory_movements ${tx({
            variant_id: variant.id,
            qty_change: change,
            qty_after: after,
            reason: 'marketplace',
            channel: 'shopee',
            note: 'Stok awal disalin dari Shopee (lewat Pebisnice)',
          })}`
        result.changed++
      }
      if (dryRun) throw Object.assign(new Error('dry run'), { summary: result })
      return result
    })
    .catch((error) => {
      if (error.summary) return { ...error.summary, rolledBack: true }
      throw error
    })

  process.stdout.write(`${JSON.stringify(summary)}\n`)
} finally {
  await source.end()
  await target.end()
}
