// Loads JNE's origin and destination lists into store.jne_origins and store.jne_areas.
// Source: JNE list_origin.xls and list_dest.xlsx, converted to scripts/data/jne/*.tsv(.gz).
// Replaces both tables in one transaction, so a rerun with newer lists is safe.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { connect, requireDatabaseUrl } from './db.mjs'

const DIR = new URL('./data/jne/', import.meta.url)
const BATCH = 2000

requireDatabaseUrl('Usage: DATABASE_URL=... node scripts/import-jne-areas.mjs [--dry-run]')
const dryRun = process.argv.includes('--dry-run')

function readTsv(buffer) {
  const [header, ...lines] = buffer.toString('utf8').trim().split('\n')
  const keys = header.split('\t')
  return lines.map((line) => Object.fromEntries(line.split('\t').map((v, i) => [keys[i], v])))
}

const origins = readTsv(readFileSync(new URL('origins.tsv', DIR)))
const areas = readTsv(gunzipSync(readFileSync(new URL('destinations.tsv.gz', DIR))))

if (dryRun) {
  console.log(`Would load ${origins.length} origins and ${areas.length} areas`)
  process.exit(0)
}

const sql = connect()
try {
  await sql.begin(async (tx) => {
    await tx`delete from store.jne_origins`
    await tx`delete from store.jne_areas`
    await tx`insert into store.jne_origins ${tx(origins, 'code', 'name')}`
    for (let i = 0; i < areas.length; i += BATCH) {
      const rows = areas.slice(i, i + BATCH)
      await tx`insert into store.jne_areas ${tx(
        rows,
        'province',
        'city',
        'district',
        'subdistrict',
        'zip_code',
        'tariff_code'
      )}`
    }
  })
  console.log(`Loaded ${origins.length} origins and ${areas.length} areas`)
} finally {
  await sql.end()
}
