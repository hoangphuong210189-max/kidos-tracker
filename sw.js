const CACHE_VERSION = 'v4.1';
const APP_CACHE = `kidos-app-${CACHE_VERSION}`;
const CDN_CACHE = `kidos-cdn-${CACHE_VERSION}`;
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './js/data.js',
  './js/utils.js',
  './js/tvCamMode.js',
  './js/kidMode.js',
  './js/parentMode.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== APP_CACHE && key !== CDN_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = request.url;
  // Never cache Gemini API calls or large MediaPipe task models in app cache
  if (
    url.includes('generativelanguage.googleapis.com') ||
    url.includes('storage.googleapis.com/mediapipe-models')
  ) {
    return;
  }

  const isSameOrigin = url.startsWith(self.location.origin);

  if (isSameOrigin) {
    // Network-First for HTML/JS so updates propagate immediately to installed PWAs
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(APP_CACHE).then((cache) => cache.put(request, clone));
          }
          return res;
        })
        .catch(() =>
          caches.match(request).then(
            (cached) => cached || caches.match('./index.html') || new Response('Offline', { status: 503 })
          )
        )
    );
  } else {
    // Stale-While-Revalidate in separate CDN cache (supports opaque CORS responses)
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetchPromise = fetch(request)
          .then((res) => {
            if (res && (res.status === 200 || res.type === 'opaque')) {
              const clone = res.clone();
              caches.open(CDN_CACHE).then((cache) => cache.put(request, clone));
            }
            return res;
          })
          .catch(() => cached || new Response('', { status: 504 }));
        return cached || fetchPromise;
      })
    );
  }
});
