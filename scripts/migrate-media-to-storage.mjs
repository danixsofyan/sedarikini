import postgres from 'postgres'
import { putVerified } from './storage.mjs'

if (!process.env.DATABASE_URL) {
  process.stderr.write(
    'Usage: DATABASE_URL=... STORAGE_...=... node scripts/migrate-media-to-storage.mjs\n'
  )
  process.exit(1)
}

const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 })
const summary = { moved: 0, bytes: 0, failures: [] }

try {
  const rows =
    await sql`select id, storage_key from core.media where data is not null order by created_at`
  for (const { id, storage_key: storageKey } of rows) {
    try {
      const [row] = await sql`
        select data, mime_type from core.media where id = ${id} and data is not null`
      if (!row) continue
      await putVerified(storageKey, row.data, row.mime_type)
      await sql`update core.media set data = null, updated_at = now() where id = ${id}`
      summary.moved++
      summary.bytes += row.data.length
    } catch (error) {
      summary.failures.push({ storageKey, reason: error.message })
    }
  }
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
  if (summary.failures.length) process.exitCode = 1
} finally {
  await sql.end()
}
