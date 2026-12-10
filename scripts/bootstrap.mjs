import { randomBytes, randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { hash } from '@node-rs/argon2'
import { connect, requireDatabaseUrl } from './db.mjs'

const [email, name = 'Owner', passwordFile] = process.argv.slice(2)
requireDatabaseUrl(
  'Usage: DATABASE_URL=... node scripts/bootstrap.mjs <email> <name> <password-file>',
  email && passwordFile
)

const sql = connect()

try {
  const [{ count }] = await sql`select count(*)::int as count from core.users where role = 'owner'`
  if (count === 0) {
    const password = randomBytes(18).toString('base64url')
    const passwordHash = await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 })
    await sql`insert into core.users (id, name, email, role, password_hash)
      values (${randomUUID()}, ${name}, ${email.toLowerCase()}, 'owner', ${passwordHash})`
    writeFileSync(passwordFile, `email: ${email.toLowerCase()}\npassword: ${password}\n`, {
      mode: 0o600,
    })
    process.stdout.write(`Owner created. Credentials written to ${passwordFile}\n`)
  } else {
    process.stdout.write('Owner already exists, skipped.\n')
  }
} finally {
  await sql.end()
}
