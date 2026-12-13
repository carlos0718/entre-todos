import { defineConfig } from 'vitest/config'

// Pruebas contra el la base local de Amplify (npm run dev:all). Van aparte de las unitarias porque necesitan Docker.
export default defineConfig({
  test: { include: ['tests/db/**/*.test.ts'], environment: 'node', testTimeout: 30_000, hookTimeout: 60_000 },
})
