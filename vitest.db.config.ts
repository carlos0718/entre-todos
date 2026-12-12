import { defineConfig } from 'vitest/config'

// Pruebas contra el Supabase local (npm run db:start). Van aparte de las unitarias porque necesitan Docker.
export default defineConfig({
  test: { include: ['tests/db/**/*.test.ts'], environment: 'node', testTimeout: 30_000, hookTimeout: 60_000 },
})
