import { connect, requireDatabaseUrl } from './db.mjs'

const ALLOWED = new Set([
  'tagline',
  'whatsappNumber',
  'freeShippingMinimum',
  'freeShippingMaximum',
  'shippingOriginCode',
])
const AMOUNTS = new Set(['freeShippingMinimum', 'freeShippingMaximum'])

const dryRun = process.argv.includes('--dry-run')
const patch = JSON.parse(process.env.SETTINGS_PATCH ?? '{}')
for (const key of Object.keys(patch)) {
  if (!ALLOWED.has(key)) throw new Error(`Setting not allowed here: ${key}`)
  if (patch[key] === '' || patch[key] === undefined) delete patch[key]
  else if (AMOUNTS.has(key)) {
    patch[key] = Number(patch[key])
    if (!Number.isInteger(patch[key]) || patch[key] < 0 || patch[key] > 100_000_000) {
      throw new Error(`${key} must be a whole number of rupiah, 0 or more`)
    }
  }
}
if (patch.shippingOriginCode && !/^[A-Z]{3}\d{5}$/.test(patch.shippingOriginCode)) {
  throw new Error('shippingOriginCode must be a JNE origin code, e.g. BDO10000')
}
if (patch.whatsappNumber && !/^62\d{8,13}$/.test(patch.whatsappNumber)) {
  throw new Error('whatsappNumber must start with 62, e.g. 6281234567890')
}
requireDatabaseUrl(
  'Usage: DATABASE_URL=... SETTINGS_PATCH=<json> node scripts/patch-settings.mjs [--dry-run]'
)
if (Object.keys(patch).length === 0) {
  process.stdout.write('Nothing to change\n')
  process.exit(0)
}

const sql = connect()
const ROLLBACK = new Error('rollback')
try {
  await sql.begin(async (tx) => {
    const [row] = await tx`
      insert into core.settings (key, value) values ('store', ${tx.json(patch)})
      on conflict (key) do update
        set value = core.settings.value || excluded.value, updated_at = now()
      returning value`
    process.stdout.write(
      `Settings now: ${JSON.stringify(Object.fromEntries(Object.keys(patch).map((k) => [k, row.value[k]])))}\n`
    )
    if (dryRun) throw ROLLBACK
  })
} catch (error) {
  if (error !== ROLLBACK) throw error
  process.stdout.write('Dry run (rolled back)\n')
} finally {
  await sql.end()
}
