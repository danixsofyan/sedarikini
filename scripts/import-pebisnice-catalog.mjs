import { readFileSync } from 'node:fs'
import postgres from 'postgres'

const [sourceUrlFile, projectId, mapFile, ...flags] = process.argv.slice(2)
const dryRun = flags.includes('--dry-run')
if (!process.env.DATABASE_URL || !sourceUrlFile || !projectId || !mapFile) {
  process.stderr.write(
    'Usage: DATABASE_URL=... node scripts/import-pebisnice-catalog.mjs <source-url-file> <project-id> <sku-map.csv> [--dry-run]\n'
  )
  process.exit(1)
}

const DEFAULT_WEIGHT_GRAMS = 100
const skuMap = new Map(
  readFileSync(mapFile, 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => {
      const [variantId, , sku, isArchived] = line.split(',')
      return [variantId, { sku, isArchived: isArchived === 'true' }]
    })
)
const skus = [...skuMap.values()].map((entry) => entry.sku)
if (new Set(skus).size !== skus.length) throw new Error('Duplicate SKU in the map')

const rupiah = (value) => (value == null ? null : Math.round(Number(value)))
const escapeHtml = (text) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)
const toHtml = (text) =>
  text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`)
    .join('\n')
const slugify = (text) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')

const source = postgres(readFileSync(sourceUrlFile, 'utf8').trim(), { prepare: false, max: 1 })
const target = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 })

try {
  await source`set default_transaction_read_only = on`
  const products = await source`
    select id, name, category, coalesce(description, '') as description
    from products where project_id = ${projectId} and deleted_at is null order by name`
  const variants = await source`
    select v.id, v.product_id, v.variant_name, v.price, v.storefront_price, v.compare_at_price,
      v.storefront_compare_at_price, v.hpp
    from product_variants v
    where v.project_id = ${projectId} and v.deleted_at is null
    order by v.created_at, v.id`
  const missing = variants.filter((variant) => !skuMap.has(variant.id))
  if (missing.length) throw new Error(`${missing.length} variants have no SKU in the map`)

  const summary = await target
    .begin(async (tx) => {
      const usedSlugs = new Set()
      let productCount = 0
      let variantCount = 0
      for (const product of products) {
        const own = variants.filter((variant) => variant.product_id === product.id)
        if (!own.length) continue
        let slug = slugify(product.name) || 'produk'
        for (let n = 2; usedSlugs.has(slug); n++) slug = `${slugify(product.name)}-${n}`
        usedSlugs.add(slug)
        const allArchived = own.every((variant) => skuMap.get(variant.id).isArchived)
        const [saved] = await tx`
          insert into store.products ${tx({
            slug,
            name: product.name.trim(),
            category: product.category,
            description_markdown: product.description,
            description_html: toHtml(product.description),
            status: allArchived ? 'archived' : 'draft',
          })}
          on conflict (slug) where deleted_at is null do update set
            name = excluded.name,
            category = excluded.category,
            description_markdown = excluded.description_markdown,
            description_html = excluded.description_html,
            updated_at = now()
          returning id`
        productCount++
        for (const [index, variant] of own.entries()) {
          const { sku, isArchived } = skuMap.get(variant.id)
          const price = rupiah(variant.storefront_price ?? variant.price) ?? 0
          const compareAt = rupiah(variant.storefront_compare_at_price ?? variant.compare_at_price)
          await tx`
            insert into store.product_variants ${tx({
              product_id: saved.id,
              sku,
              name: variant.variant_name?.trim() || 'Standar',
              price,
              compare_at_price: compareAt && compareAt > price ? compareAt : null,
              unit_cost: Number(variant.hpp) > 0 ? rupiah(variant.hpp) : null,
              weight_grams: DEFAULT_WEIGHT_GRAMS,
              sort_order: index,
              is_active: !isArchived,
            })}
            on conflict (sku) where deleted_at is null do update set
              product_id = excluded.product_id,
              name = excluded.name,
              price = excluded.price,
              compare_at_price = excluded.compare_at_price,
              unit_cost = excluded.unit_cost,
              is_active = excluded.is_active,
              updated_at = now()`
          variantCount++
        }
      }
      const result = { products: productCount, variants: variantCount }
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
