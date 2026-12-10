import { readFileSync } from 'node:fs'
import { connect, connectFromFile, requireDatabaseUrl } from './db.mjs'

const [sourceUrlFile, projectId, mapFile, ...flags] = process.argv.slice(2)
requireDatabaseUrl(
  'Usage: DATABASE_URL=... node scripts/import-shopee-stock.mjs <source-url-file> <project-id> <sku-map.csv> [--dry-run]',
  sourceUrlFile && projectId && mapFile
)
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

const source = connectFromFile(sourceUrlFile)
const target = connect()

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
