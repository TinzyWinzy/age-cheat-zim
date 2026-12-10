// Service Worker for AgeTrust PWA
// Uses Workbox for offline caching

const CACHE_NAME = 'agetrust-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
];

const CACHE_STRATEGIES = {
  // Network first for API calls, with offline fallback
  api: {
    pattern: /^https?.*\/api\//,
    strategy: 'networkFirst',
    options: {
      cacheName: 'api-cache',
      networkTimeoutSeconds: 5,
      expiration: {
        maxEntries: 100,
        maxAgeSeconds: 24 * 60 * 60, // 24 hours
      },
      plugins: [
        {
          fetchDidFail: async ({ request }) => {
            // Return cached response for verify endpoints
            if (request.url.includes('/verify/')) {
              const cache = await caches.open('api-cache');
              const cached = await cache.match(request);
              if (cached) {
                const response = cached.clone();
                response.headers.set('X-AgeTrust-Stale', 'true');
                response.headers.set('X-AgeTrust-Offline', 'true');
                return response;
              }
            }
            return new Response(JSON.stringify({ error: 'Offline' }), {
              status: 503,
              headers: { 'Content-Type': 'application/json' },
            });
          },
        },
      ],
    },
  },
  
  // Cache first for static assets
  static: {
    pattern: /\.(js|css|wasm|png|jpg|jpeg|svg|gif|ico|woff|woff2)$/,
    strategy: 'cacheFirst',
    options: {
      cacheName: 'static-assets',
      expiration: {
        maxEntries: 200,
        maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
      },
    },
  },
  
  // Stale while revalidate for HTML pages
  pages: {
    pattern: /\.html?$/,
    strategy: 'staleWhileRevalidate',
    options: {
      cacheName: 'pages',
      expiration: {
        maxEntries: 50,
        maxAgeSeconds: 24 * 60 * 60, // 24 hours
      },
    },
  },
};

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME && !name.startsWith('api-cache') && !name.startsWith('static-assets') && !name.startsWith('pages'))
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch event - apply caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Skip chrome-extension and other non-http(s) schemes
  if (!url.protocol.startsWith('http')) {
    return;
  }
  
  // Apply caching strategies
  for (const [key, config] of Object.entries(CACHE_STRATEGIES)) {
    if (config.pattern.test(request.url)) {
      event.respondWith(handleRequest(request, config));
      return;
    }
  }
  
  // Default: network first for same-origin, no cache for cross-origin
  if (url.origin === location.origin) {
    event.respondWith(networkFirst(request));
  }
});

async function handleRequest(request, config) {
  const { strategy, options } = config;
  const cacheName = options.cacheName;
  const cache = await caches.open(cacheName);
  
  switch (strategy) {
    case 'networkFirst':
      return networkFirst(request, cache, options);
    case 'cacheFirst':
      return cacheFirst(request, cache, options);
    case 'staleWhileRevalidate':
      return staleWhileRevalidate(request, cache, options);
    default:
      return networkFirst(request, cache, options);
  }
}

async function networkFirst(request, cache, options) {
  try {
    const networkResponse = await fetch(request);
    
    // Cache successful responses
    if (networkResponse.ok) {
      const responseToCache = networkResponse.clone();
      await cache.put(request, responseToCache);
    }
    
    return networkResponse;
  } catch (error) {
    // Network failed, try cache
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      const response = cachedResponse.clone();
      response.headers.set('X-AgeTrust-Stale', 'true');
      response.headers.set('X-AgeTrust-Offline', 'true');
      return response;
    }
    
    // No cache, return offline response for API
    if (request.url.includes('/api/')) {
      return new Response(JSON.stringify({ 
        error: 'Offline', 
        message: 'No cached data available' 
      }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    throw error;
  }
}

async function cacheFirst(request, cache, options) {
  const cachedResponse = await cache.match(request);
  
  if (cachedResponse) {
    // Return cached, update in background
    const networkFetch = fetch(request).then((networkResponse) => {
      if (networkResponse.ok) {
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    }).catch(() => {});
    
    // Don't await network fetch
    return cachedResponse;
  }
  
  // Not in cache, fetch from network
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    return new Response('Offline', { status: 503 });
  }
}

async function staleWhileRevalidate(request, cache, options) {
  const cachedResponse = await cache.match(request);
  
  const networkFetch = fetch(request).then((networkResponse) => {
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  }).catch(() => cachedResponse);
  
  if (cachedResponse) {
    return cachedResponse;
  }
  
  return networkFetch;
}

// Message handling for cache management
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((cacheNames) => {
        return Promise.all(cacheNames.map((name) => caches.delete(name)));
      })
    );
  }
});

// Periodic sync for background updates
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'sync-verifications') {
    event.waitUntil(syncVerifications());
  }
});

async function syncVerifications() {
  // Sync any pending verifications when back online
  console.log('Syncing verifications...');
}

// Notify clients of updates
self.addEventListener('controllerchange', () => {
  self.clients.matchAll().then((clients) => {
    clients.forEach((client) => {
      client.postMessage({ type: 'SW_UPDATED' });
    });
  });
});