// Bump CACHE_NAME whenever a cached asset's content changes so offline
// clients pick up the update instead of serving a stale version forever.
const CACHE_NAME = 'notenschluss-cache-v8';
const CORE_ASSETS = [
  '/app.html',
  '/index.html',
  '/dist/app.js',
  '/vendor/react.production.min.js',
  '/vendor/react-dom.production.min.js',
  '/vendor/xlsx.full.min.js',
  '/vendor/crypto-js.min.js',
  '/manifest.json',
  '/icon.svg',
  '/tokens.css',
  '/app.css',
  '/site.css',
  '/fonts/gelasio-latin-600-normal.woff2',
  '/img/app-tabelle.png',
  '/img/app-schmal.png',
  '/support.html',
  '/notenmanager-fuer-lehrer.html',
  '/datenschutz.html',
  '/impressum.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached || Response.error());

      return cached || networkFetch;
    })
  );
});
