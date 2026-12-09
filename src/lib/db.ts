import 'server-only'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '@/core/schema'
import { env } from './env'

const client = postgres(env.DATABASE_URL, { prepare: false, max: 5 })

export const db = drizzle(client, { schema, casing: 'snake_case' })
