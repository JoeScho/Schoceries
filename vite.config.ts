import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Schoceries',
        short_name: 'Schoceries',
        description: 'Recipes and a shared shopping list',
        theme_color: '#ff5a5f',
        background_color: '#fff8ef',
        display: 'standalone',
        start_url: '/',
        // Puts the app in Android's share menu once it's installed; see src/lib/share.ts.
        share_target: {
          action: '/share',
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/__/],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts', 'functions/src/**/*.test.ts'],
  },
})
