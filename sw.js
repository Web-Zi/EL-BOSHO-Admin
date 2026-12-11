const CACHE_NAME = 'elbosho-admin-shell-v1';
const shellUrl = new URL('./admin.html', self.registration.scope).toString();

const coreFiles = [
  shellUrl,
  new URL('./manifest.webmanifest', self.registration.scope).toString(),
  new URL('./icons/icon-192.png', self.registration.scope).toString(),
  new URL('./icons/icon-512.png', self.registration.scope).toString(),
  new URL('./icons/icon-180.png', self.registration.scope).toString()
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(coreFiles))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();

    await Promise.all(
      names
        .filter(name =>
          name.startsWith('elbosho-admin-shell-') &&
          name !== CACHE_NAME
        )
        .map(name => caches.delete(name))
    );

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);

        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(shellUrl, response.clone());
        }

        return response;
      } catch (error) {
        return (
          (await caches.match(request)) ||
          (await caches.match(shellUrl)) ||
          Response.error()
        );
      }
    })());

    return;
  }

  if (coreFiles.includes(url.href)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;

      const response = await fetch(request);

      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }

      return response;
    })());
  }
});
