import 'server-only'
import { attachDatabasePool } from '@vercel/functions'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '@/core/schema'
import { env } from './env'

// Fluid compute freezes idle instances. A pooled socket that the pooler drops while frozen makes
// the next query wait forever, so idle connections close after 5 s and attachDatabasePool keeps
// the function alive until they have closed.
const client = postgres(env.DATABASE_URL, {
  prepare: false,
  max: 5,
  idle_timeout: 5,
  connect_timeout: 10,
})
attachDatabasePool(client)

export const db = drizzle(client, { schema, casing: 'snake_case' })
