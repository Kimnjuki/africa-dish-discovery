import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";
import { listSeoPillarPaths } from "./src/lib/seoPillars.mjs";

// https://vitejs.dev/config/
export default defineConfig({
  define: {
    // The router only needs the paths; importing the module would put all pillar copy
    // (about 68 KB) into the main bundle of every page.
    __SEO_PILLAR_PATHS__: JSON.stringify(listSeoPillarPaths()),
  },
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Register from main.tsx via virtual:pwa-register so we can force reload
      // when a new SW takes control (Cloudflare was holding old sw.js for hours).
      injectRegister: false,
      includeAssets: ['favicon.ico', 'robots.txt', 'images/**/*'],
      manifest: {
        name: 'LadhaQuest - African Recipes',
        short_name: 'LadhaQuest',
        description: 'Discover authentic African recipes with smart pantry matching. Cook with ingredients you already have.',
        theme_color: '#D97706',
        background_color: '#1a1a1a',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        categories: ['food', 'lifestyle', 'education'],
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        // The plugin only sets these when it injects the registration itself. Without them a
        // new version waits until every tab is closed, so returning visitors keep the old site.
        skipWaiting: true,
        clientsClaim: true,
        // App shell only. Never glob HTML: public/ holds 4,000+ prerendered pages, and
        // precaching them made every first visit download about 22 MB in the background.
        globPatterns: ['index.html', '**/*.{js,css,ico,svg,webp}'],
        maximumFileSizeToCacheInBytes: 2 * 1024 * 1024, // 2 MB — skip huge JPGs
        navigateFallback: '/index.html',
        // Recipe pages carry their own data, so they are handled by the first rule below.
        navigateFallbackDenylist: [/^\/api/, /^\/auth/, /^\/recipe\//],
        runtimeCaching: [
          {
            // Real recipe page first; saved copy, then the app shell, when offline or very slow.
            urlPattern: ({ request, url }) =>
              request.mode === 'navigate' && url.pathname.startsWith('/recipe/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'recipe-pages-v1',
              networkTimeoutSeconds: 5,
              precacheFallback: { fallbackURL: '/index.html' },
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 7 // 7 days
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },
          {
            // Recipe REST (capped). App-level offlineStore holds pantry/plan snapshots —
            // do not precache the full catalog.
            urlPattern: /^https:\/\/.*\.supabase\.co\/rest\/v1\/recipes.*/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'recipes-detail-v3',
              networkTimeoutSeconds: 8,
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 // 1 day
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/images\.unsplash\.com\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'image-cache-v3',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 7 // 7 days
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },
          {
            // Public object URLs only — /render/image is not enabled (403).
            urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/v1\/object\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'supabase-media-v3',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 14
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          }
        ]
      }
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Avoid injecting vite/modulepreload-polyfill into index.html — Rollup
    // 4.67+ rejects that virtual import as an invalid "source phase" import
    // when vite-plugin-pwa wraps the build (breaks local + some CI builds).
    // Native <link rel="modulepreload"> is enough for our supported browsers.
    modulePreload: { polyfill: false },
    rollupOptions: {
      output: {
        // Do NOT force recharts into a named vendor chunk: Rollup can pull
        // shared utils (e.g. clsx via cn()) into that chunk and modulepreload
        // ~400KB of charts on every page. Let recharts stay with lazy routes.
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-supabase": ["@supabase/supabase-js"],
          "vendor-query": ["@tanstack/react-query"],
          // One file for icons instead of a tiny file (and round trip) per icon.
          "vendor-icons": ["lucide-react"],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
});
