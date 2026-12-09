import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
      'server-only': new URL('./tests/support/empty.ts', import.meta.url).pathname,
    },
  },
  test: {
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    passWithNoTests: true,
    env: {
      APP_URL: 'http://localhost:3000',
      ENCRYPTION_KEY: 'unit-test-encryption-key',
      MIDTRANS_SERVER_KEY: 'unit-test-server-key',
      LOG_LEVEL: 'silent',
    },
  },
})
