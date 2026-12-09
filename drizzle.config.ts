import type { Config } from 'drizzle-kit'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set')

export default {
  schema: './src/core/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['core', 'blog', 'store'],
  dbCredentials: { url },
} satisfies Config
