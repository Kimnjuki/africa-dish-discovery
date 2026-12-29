import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App, { preloadEntryPage } from './App.tsx'
import './index.css'

// Drop runtime caches from pre-fix SW builds (render/image 403s, bad selects).
if (typeof caches !== 'undefined') {
  void caches.keys().then((keys) => {
    for (const key of keys) {
      if (
        key === 'recipes-detail-cache' ||
        key === 'image-cache' ||
        key === 'supabase-media-cache'
      ) {
        void caches.delete(key)
      }
    }
  })
}

// Auto-update: when a new service worker activates, reload once so clients
// leave stale precached shells (nav/search deploys were invisible behind SW).
registerSW({
  immediate: true,
  onNeedRefresh() {
    // autoUpdate + skipWaiting: force a hard navigation so hashed assets refresh.
    window.location.reload()
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return
    // Poll often — Cloudflare + navigateFallback otherwise keep old index.html.
    const fiveMin = 5 * 60 * 1000
    window.setInterval(() => {
      void registration.update()
    }, fiveMin)
    // Check once on focus / visibility so returning Google visitors pick up deploys.
    const check = () => {
      void registration.update()
    }
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check()
    })
  },
})

// Keep the prerendered HTML on screen until the page that replaces it is ready.
void preloadEntryPage(window.location.pathname).then(() => {
  createRoot(document.getElementById("root")!).render(<App />);
});
