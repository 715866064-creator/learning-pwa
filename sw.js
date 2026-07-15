// ============================================================
//  每日学习 PWA — Service Worker
//  部署版本：2026-07-15
//  每次部署到 Cloudflare Pages 时更新下方版本号
// ============================================================
const CACHE_VERSION = '2';
const CACHE_NAME = `learning-pwa-v${CACHE_VERSION}`;
const ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Skip Cloudflare Pages preview requests
  if (event.request.url.includes('cloudflareinsights.com')) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      // Network-first for index.html (always try to get latest)
      if (event.request.url.endsWith('/') || event.request.url.endsWith('index.html')) {
        return fetch(event.request)
          .then((response) => {
            if (response && response.status === 200) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
            }
            return response;
          })
          .catch(() => cached || new Response('Offline', { status: 503 }));
      }
      // Cache-first for static assets (manifest, icons)
      const fetchPromise = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
