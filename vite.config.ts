import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { COVER_CACHE } from './src/lib/coverCache.ts'

// GitHub Pages serves the site under /<repo-name>/. The deploy workflow sets
// BASE_PATH from the repo name, so renaming the repo needs no code change.
// Local dev runs at the root.
const base = process.env.BASE_PATH ?? '/'

const year = 60 * 60 * 24 * 365

export default defineConfig({
  base,
  // Shown in the menu, so it is easy to tell which version a phone is running.
  define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString()) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // New deploys download in the background; the library header then shows a Refresh button (useAppUpdate).
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Book Library',
        short_name: 'Books',
        description: 'Personal book library tracker',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0f766e',
        background_color: '#ffffff',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App shell: every built file, so the app opens with no connection.
        // Includes the barcode reader's .wasm (~1 MB) so scanning to check the library works offline.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Covers in Supabase Storage. File names change whenever a cover changes, so cache-first is safe.
            urlPattern: ({ url }) =>
              url.hostname.endsWith('.supabase.co') && url.pathname.startsWith('/storage/v1/object/public/covers/'),
            handler: 'CacheFirst',
            options: {
              cacheName: COVER_CACHE,
              expiration: { maxEntries: 2000, maxAgeSeconds: year },
              // 200 only, never opaque (status 0): an opaque copy can't be shown by the
              // CORS <img> requests the app makes, so caching one would hide that cover.
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            // Covers linked by URL (Open Library, Google Books) when a download was blocked.
            urlPattern: ({ url }) =>
              ['covers.openlibrary.org', 'books.google.com', 'books.googleusercontent.com'].includes(url.hostname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'external-covers',
              expiration: { maxEntries: 500, maxAgeSeconds: year },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
})
