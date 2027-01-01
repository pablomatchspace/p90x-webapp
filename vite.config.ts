import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Served from https://pablomatchspace.github.io/p90x-webapp/
export default defineConfig({
  base: '/p90x-webapp/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // 'prompt': the UpdateToast asks before applying a new version so an
      // in-progress workout log is never interrupted (US-005 AC).
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'PowerTracker',
        short_name: 'PowerTracker',
        description:
          'Workout tracker for home programs — offline-first, all data stays on your device.',
        theme_color: '#dc2626',
        background_color: '#09090b',
        display: 'standalone',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json,woff2}'],
        navigateFallback: '/p90x-webapp/index.html',
      },
    }),
  ],
  // Surface the package version to the Help/About page (US-074). npm sets
  // npm_package_version for `npm run *`; fall back for a bare `vite` invocation.
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0'),
  },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
