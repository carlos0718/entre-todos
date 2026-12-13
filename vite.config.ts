import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// WhatsApp necesita la dirección completa de la imagen. Se carga como variable de entorno en Amplify.
const siteUrl = (process.env.SITE_URL ?? '').replace(/\/+$/, '')

export default defineConfig({
  plugins: [react(), tailwindcss(), { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl) }],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  // Se carga recién al subir un video: sin esto, en desarrollo la primera vez se recarga la página y se pierde la subida
  optimizeDeps: { include: ['mediabunny'] },
  server: { port: 5173, strictPort: true },
  test: { include: ['src/**/*.test.{ts,tsx}'], environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] },
})
