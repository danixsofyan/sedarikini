import { readFileSync } from 'node:fs'
import postgres from 'postgres'

export function requireDatabaseUrl(usage, argsPresent = true) {
  if (process.env.DATABASE_URL && argsPresent) return
  process.stderr.write(`${usage}\n`)
  process.exit(1)
}

export const connect = (url = process.env.DATABASE_URL) =>
  postgres(url, { prepare: false, max: 1, max_pipeline: 1 })

export const connectFromFile = (file) => connect(readFileSync(file, 'utf8').trim())
