import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileTypeFromBuffer } from 'file-type'
import postgres from 'postgres'
import { objectSize, putVerified } from './storage.mjs'

const [assetsDir] = process.argv.slice(2)
if (!process.env.DATABASE_URL || !assetsDir) {
  process.stderr.write(
    'Usage: DATABASE_URL=... STORAGE_...=... node scripts/upload-site-assets.mjs <assets-dir>\n'
  )
  process.exit(1)
}

const HERO_ALT = 'Pembalut kain reusable Sedarikini dalam enam warna'
const PARTNERS = [
  ['astra', 'Astra'],
  ['erha-age-corrector', 'ERHA Age Corrector'],
  ['histoire-naturelle', 'Histoire Naturelle'],
  ['kinli', 'Kinli'],
  ['loreal', "L'Oréal Paris"],
  ['numa-skin', 'Numa Skin'],
  ['sociolla', 'Sociolla'],
  ['sukin', 'Sukin'],
  ['wardah', 'Wardah'],
  ['erha-skinsitive', 'ERHA Skinsitive'],
]

const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 })
const summary = { uploaded: 0, reused: 0 }

async function upload(file, alt) {
  const data = readFileSync(file)
  const detected = await fileTypeFromBuffer(data)
  if (detected?.mime !== 'image/png') throw new Error(`${file} is not a PNG`)
  const width = data.readUInt32BE(16)
  const height = data.readUInt32BE(20)
  const [existing] = await sql`
    select storage_key from core.media
    where alt = ${alt} and deleted_at is null and storage_key like '%.png'
    order by created_at limit 1`
  if (existing) {
    if ((await objectSize(existing.storage_key)) === null)
      await putVerified(existing.storage_key, data, detected.mime)
    summary.reused++
    return existing.storage_key
  }
  const storageKey = `${randomUUID()}.png`
  await putVerified(storageKey, data, detected.mime)
  await sql`
    insert into core.media ${sql({
      storage_key: storageKey,
      mime_type: detected.mime,
      size_bytes: data.length,
      width,
      height,
      alt,
    })}`
  summary.uploaded++
  return storageKey
}

try {
  const heroMediaKey = await upload(join(assetsDir, 'hero.png'), HERO_ALT)
  const partners = []
  for (const [file, name] of PARTNERS)
    partners.push({
      name,
      mediaKey: await upload(join(assetsDir, 'partners', `${file}.png`), name),
    })
  const value = { heroMediaKey, partners }
  await sql`
    insert into core.settings (key, value) values ('home', ${sql.json(value)})
    on conflict (key) do update set value = excluded.value, updated_at = now()`
  process.stdout.write(`${JSON.stringify({ ...summary, partners: partners.length }, null, 2)}\n`)
} finally {
  await sql.end()
}
