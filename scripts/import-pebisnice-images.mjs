import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileTypeFromBuffer } from 'file-type'
import postgres from 'postgres'
import { putVerified } from './storage.mjs'

const [sourceUrlFile, projectId, ...flags] = process.argv.slice(2)
const dryRun = flags.includes('--dry-run')
if (!process.env.DATABASE_URL || !sourceUrlFile || !projectId) {
  process.stderr.write(
    'Usage: DATABASE_URL=... STORAGE_...=... node scripts/import-pebisnice-images.mjs <source-url-file> <project-id> [--dry-run]\n'
  )
  process.exit(1)
}

const MAP_FILE = new URL('./data/pebisnice-sku-map.csv', import.meta.url)
const MAX_IMAGES = 6
const MAX_BYTES = 5 * 1024 * 1024
const TIMEOUT_MS = 20_000
const ATTEMPTS = 3
const ALLOWED = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
])

const skusByProduct = new Map()
for (const line of readFileSync(MAP_FILE, 'utf8').trim().split('\n').slice(1)) {
  const [, productId, sku] = line.split(',')
  skusByProduct.set(productId, [...(skusByProduct.get(productId) ?? []), sku])
}

const fullSize = (url) => url.trim().replace(/_tn$/, '')
const firstSentence = (text) => {
  const sentence = text
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .flatMap((line) => line.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [])
    .map((part) => part.trim())
    .find((part) => part.length >= 30 && /[a-z]/.test(part))
  if (!sentence) return null
  return sentence.length > 160 ? `${sentence.slice(0, 159).trimEnd()}…` : sentence
}

async function download(url) {
  let lastError
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = Buffer.from(await response.arrayBuffer())
      if (data.length === 0) throw new Error('empty body')
      if (data.length > MAX_BYTES) return { error: 'larger than 5 MB' }
      const detected = await fileTypeFromBuffer(data)
      const extension = detected ? ALLOWED.get(detected.mime) : undefined
      if (!extension) return { error: `unsupported type ${detected?.mime ?? 'unknown'}` }
      return { data, mime: detected.mime, extension }
    } catch (error) {
      lastError = error
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
    }
  }
  return { error: lastError?.message ?? 'download failed' }
}

const source = postgres(readFileSync(sourceUrlFile, 'utf8').trim(), { prepare: false, max: 1 })
const target = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 })

try {
  await source`set default_transaction_read_only = on`
  const sourceProducts = await source`
    select id, name, platform_image_url, platform_image_urls
    from products where project_id = ${projectId} and deleted_at is null order by name`

  const summary = {
    productsWithImages: 0,
    imagesStored: 0,
    bytes: 0,
    activated: 0,
    summariesSet: 0,
    skipped: 0,
    failures: [],
    dryRun,
  }
  const touched = new Set()

  for (const sourceProduct of sourceProducts) {
    const skus = skusByProduct.get(sourceProduct.id)
    if (!skus) continue
    const [product] = await target`
      select p.id, p.name, (select count(*)::int from store.product_images i where i.product_id = p.id) as images
      from store.products p
      join store.product_variants v on v.product_id = p.id and v.deleted_at is null
      where v.sku in ${target(skus)} and p.deleted_at is null
      limit 1`
    if (!product) {
      summary.failures.push({
        product: sourceProduct.name,
        reason: 'no Sedarikini product for SKUs',
      })
      continue
    }
    touched.add(product.id)
    if (product.images > 0) {
      summary.skipped++
      continue
    }

    const listed = Array.isArray(sourceProduct.platform_image_urls)
      ? sourceProduct.platform_image_urls.filter((url) => typeof url === 'string' && url.trim())
      : []
    const fallback = sourceProduct.platform_image_url ? [sourceProduct.platform_image_url] : []
    const urls = [...new Set((listed.length ? listed : fallback).map(fullSize))].slice(
      0,
      MAX_IMAGES
    )
    if (!urls.length) {
      summary.failures.push({ product: product.name, reason: 'no image URL in Pebisnice' })
      continue
    }

    const images = []
    for (const url of urls) {
      const result = await download(url)
      if (result.error)
        summary.failures.push({ product: product.name, reason: `${result.error}: ${url}` })
      else images.push(result)
    }
    if (!images.length) continue

    if (!dryRun) {
      for (const image of images) {
        image.storageKey = `${randomUUID()}.${image.extension}`
        await putVerified(image.storageKey, image.data, image.mime)
      }
      await target.begin(async (tx) => {
        for (const [index, image] of images.entries()) {
          const [media] = await tx`
            insert into core.media ${tx({
              storage_key: image.storageKey,
              mime_type: image.mime,
              size_bytes: image.data.length,
              alt: product.name,
            })}
            returning id`
          await tx`
            insert into store.product_images ${tx({
              product_id: product.id,
              media_id: media.id,
              alt: product.name,
              sort_order: index,
            })}`
        }
      })
    }
    summary.productsWithImages++
    summary.imagesStored += images.length
    summary.bytes += images.reduce((total, image) => total + image.data.length, 0)
  }

  if (!dryRun && touched.size) {
    const ids = [...touched]
    const activated = await target`
      update store.products p set status = 'active', updated_at = now()
      where p.id in ${target(ids)} and p.status = 'draft' and p.deleted_at is null
        and exists (select 1 from store.product_images i where i.product_id = p.id)
        and exists (
          select 1 from store.product_variants v
          where v.product_id = p.id and v.is_active and v.deleted_at is null)
      returning p.id`
    summary.activated = activated.length
    const withoutSummary = await target`
      select id, description_markdown from store.products
      where id in ${target(ids)} and summary is null and description_markdown <> ''`
    for (const row of withoutSummary) {
      const text = firstSentence(row.description_markdown)
      if (!text) continue
      await target`update store.products set summary = ${text}, updated_at = now() where id = ${row.id}`
      summary.summariesSet++
    }
  }

  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
} finally {
  await source.end()
  await target.end()
}
