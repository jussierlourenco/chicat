const SHELL_CACHE = 'lea-shell-v5';
const SHELL_URLS = [
  '/',
  '/play/',
  '/adventure/',
  '/poc-visual/',
  '/collection/',
  '/parents/',
  '/parents/settings/',
  '/parents/backup/',
  '/manifest.webmanifest',
  '/art/home-hero.png',
  '/art/poc-w01a-shell.jpg',
  '/art/poc-sprites/kitten-idle.png',
  '/art/poc-sprites/kitten-sleep.png',
  '/art/poc-sprites/explorer-girl.png',
  '/art/rooms/shell-s01.jpg',
  '/art/rooms/shell-s02.jpg',
  '/art/rooms/shell-s03.jpg',
  '/art/rooms/shell-s04.jpg',
  '/art/rooms/shell-s05.jpg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await cache.addAll(SHELL_URLS);
      // Static export references route-specific scripts and styles in its HTML.
      const pages = ['/', '/play/', '/adventure/', '/collection/', '/parents/', '/parents/settings/', '/parents/backup/'];
      const assets = new Set();
      for (const page of pages) {
        const response = await cache.match(page);
        if (!response) throw new Error('Shell ausente');
        const html = await response.text();
        for (const match of html.matchAll(/(?:src|href)="(\/_next\/[^"]+)"/g)) {
          assets.add(match[1].replaceAll('&amp;', '&'));
        }
      }
      await cache.addAll([...assets]);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('lea-shell-') && key !== SHELL_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/packs/')) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request))
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('/')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (
          response &&
          response.ok &&
          (url.pathname.startsWith('/_next/') ||
            url.pathname.startsWith('/icons/') ||
            url.pathname.startsWith('/art/'))
        ) {
          const copy = response.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
