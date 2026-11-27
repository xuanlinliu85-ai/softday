const CACHE_NAME = 'softday-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './styles/tokens.css',
  './styles/base.css',
  './styles/components.css',
  './js/icons.js',
  './js/utils.js',
  './js/storage.js',
  './js/nlp.js',
  './js/ics.js',
  './js/seed.js',
  './js/store.js',
  './js/ui/today.js',
  './js/ui/calendar.js',
  './js/ui/notes.js',
  './js/ui/composer.js',
  './js/ui/detail.js',
  './js/ui/evening.js',
  './js/ui/settings.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        return response;
      });
    })
  );
});
