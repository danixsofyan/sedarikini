import postgres from 'postgres'

// Merges a JSON patch into the store settings row (core.settings, key "store"). Keys left out keep
// their value; the app fills anything missing from DEFAULT_SETTINGS. Only these keys are accepted.
const ALLOWED = new Set(['tagline', 'whatsappNumber'])

const dryRun = process.argv.includes('--dry-run')
const patch = JSON.parse(process.env.SETTINGS_PATCH ?? '{}')
for (const key of Object.keys(patch)) {
  if (!ALLOWED.has(key)) throw new Error(`Setting not allowed here: ${key}`)
  if (patch[key] === '') delete patch[key]
}
if (patch.whatsappNumber && !/^62\d{8,13}$/.test(patch.whatsappNumber)) {
  throw new Error('whatsappNumber must start with 62, e.g. 6281234567890')
}
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')
if (Object.keys(patch).length === 0) {
  process.stdout.write('Nothing to change\n')
  process.exit(0)
}

const sql = postgres(process.env.DATABASE_URL, { max: 1 })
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
