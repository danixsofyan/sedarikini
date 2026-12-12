import 'server-only'
import { attachDatabasePool } from '@vercel/functions'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '@/core/schema'
import { env } from './env'

// Supabase's transaction pooler (Supavisor) hangs when postgres.js pipelines several queries on
// one connection: with more parallel queries than connections the page never finished. One query
// per connection at a time (max_pipeline: 1) avoids it. Fluid compute freezes idle instances, so
// idle connections close after 5 s and attachDatabasePool keeps the function alive until they do.
const client = postgres(env.DATABASE_URL, {
  prepare: false,
  max: 5,
  max_pipeline: 1,
  idle_timeout: 5,
  connect_timeout: 10,
})
attachDatabasePool(client)

export const db = drizzle(client, { schema, casing: 'snake_case' })
