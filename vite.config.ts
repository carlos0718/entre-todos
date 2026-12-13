import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { localFiles } from './scripts/local-files.mjs'

// WhatsApp necesita la dirección completa de la imagen. Se carga como variable de entorno en Amplify.
const siteUrl = (process.env.SITE_URL ?? '').replace(/\/+$/, '')

// Los únicos datos de la base que llegan al navegador. Los dos son públicos: lo que protege son los permisos de la base.
const unused = process.env.VITEST ? 'http://localhost:1' : '' // Las pruebas unitarias no llaman a la base
const { AMPLIFY_BACKEND_URL = unused, AMPLIFY_BACKEND_PUBLISHABLE_KEY = unused } = process.env

export default defineConfig({
  define: {
    'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(AMPLIFY_BACKEND_URL),
    'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(AMPLIFY_BACKEND_PUBLISHABLE_KEY),
  },
  plugins: [react(), tailwindcss(), { name: 'local-files', configureServer: (server) => { server.middlewares.use(localFiles({ AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY })) } }, { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl) }],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  // Se carga recién al subir un video: sin esto, en desarrollo la primera vez se recarga la página y se pierde la subida
  optimizeDeps: { include: ['mediabunny'] },
  server: { port: Number(process.env.PORT ?? 5173), strictPort: true },
  test: { include: ['src/**/*.test.{ts,tsx}'], environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] },
})
