import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// The app is served at /app/ (tudoo.ro/app/); the homepage in site/ is built next to it by
// vite.site.config.ts. Every path stays relative, so the build also works under any sub-folder.
export default defineConfig({
  base: './',
  build: { outDir: 'dist/app' },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Tudoo!',
        short_name: 'Tudoo!',
        description: 'Engleză pentru Tudor, cu prietenii lui',
        lang: 'ro',
        theme_color: '#cfeeff',
        background_color: '#ffc21a',
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            // Voice clips: thousands of small files, cached the first time each one plays.
            urlPattern: /\/audio\/.+\.mp3(\?v=\d+)?$/i,
            handler: 'CacheFirst',
            options: { cacheName: 'voices-2', expiration: { maxEntries: 6000, maxAgeSeconds: 31536000 } },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 20, maxAgeSeconds: 31536000 } },
          },
        ],
      },
    }),
  ],
})
