import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const basePath =
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.VITE_BASE_PATH || './';

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.png',
        'fonts.css',
        'icons/*.png',
        'fonts/*.ttf',
        'backgrounds/*',
        'data/offline-bible.json',
      ],
      manifest: {
        name: 'Inclusive Bible',
        short_name: 'Inclusive Bible',
        description:
          'Accessible Bible Reader & Verse Card Generator with Alt-Text, High-Contrast Modes, Vision Simulation, and Offline Reading.',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#284B8C',
        background_color: '#F7F9FC',
        categories: ['books', 'lifestyle', 'utilities'],
        icons: [
          {
            src: './icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: './icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: './icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        globPatterns: [
          '**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,ttf,woff2,json}',
        ],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/bolls\.life\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'bolls-bible-api',
              expiration: {
                maxEntries: 1500,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/api\.getbible\.net\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'getbible-api',
              expiration: {
                maxEntries: 1500,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/onnxruntime-web\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'onnx-wasm-cdn',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 180,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/npm\/@diffusionstudio\/piper-wasm.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'piper-phonemize-cdn',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 180,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
});
