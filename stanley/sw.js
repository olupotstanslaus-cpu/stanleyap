
const CACHE_NAME = 'stanleys-cafe-cache-v2';
const urlsToCache = [
  '/',
  '/index.html',
  // Vite will hash assets, so we can't pre-cache them by name.
  // The fetch handler will cache them dynamically.
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

self.addEventListener('fetch', event => {
  // We only want to cache GET requests.
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(cache => {
      return cache.match(event.request).then(response => {
        const fetchPromise = fetch(event.request).then(networkResponse => {
          // If we got a valid response, clone it and put it in the cache.
          if (networkResponse && networkResponse.status === 200) {
            // Ensure we don't cache API calls from genai
            if (!event.request.url.includes('generativelanguage')) {
               cache.put(event.request, networkResponse.clone());
            }
          }
          return networkResponse;
        });

        // Return the cached response if it exists, otherwise wait for the network.
        return response || fetchPromise;
      }).catch(() => {
        // If both cache and network fail, this will be triggered.
        // You could return a fallback offline page here.
      });
    })
  );
});
