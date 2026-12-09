import { bigint, timestamp, uuid } from 'drizzle-orm/pg-core'

export const tz = (name: string) => timestamp(name, { withTimezone: true })

export const rupiah = (name: string) => bigint(name, { mode: 'number' })

export const id = { id: uuid('id').primaryKey().defaultRandom() }

export const timestamps = {
  createdAt: tz('created_at').notNull().defaultNow(),
  updatedAt: tz('updated_at').notNull().defaultNow(),
}

export const lifecycle = {
  ...timestamps,
  deletedAt: tz('deleted_at'),
}

export const inList = (values: readonly string[]) => values.map((value) => `'${value}'`).join(', ')
