/* eslint-disable no-restricted-globals, no-unused-expressions */
/*
 * AgeTrust service worker.
 *
 * Built by react-scripts' bundled Workbox InjectManifest (it resolves
 * src/service-worker.js automatically in production builds) — see
 * docs/PWA-AND-INSTITUTIONAL-FRAUD-ARCHITECTURE.md §6.2 for the policy below.
 *
 * `no-restricted-globals`: `self` is the correct global in a worker context.
 * `no-unused-expressions`: `self.__WB_MANIFEST;` is the Workbox injection
 * point — it must be a bare expression for the plugin to find and replace it.
 *
 *   - Safe to cache (network-first, fall back to last good response):
 *       GET  /api/verify/:did        verification must survive a dead signal
 *       GET  /api/athletes           roster for offline pre-flight
 *       GET  /api/schools            needed by the registration form
 *
 *   - Never cached:
 *       POST /api/register-athlete   enrolment is a native-app, high-assurance
 *                                    flow. It must never run from a cache.
 *       POST /api/flag-athlete/:did  revocation must always hit the server.
 *       GET  /api/revoked-athletes   a stale revocation list is dangerous.
 *       GET  /api/activity-log, /api/logs/*, /api/dashboard-stats
 *
 * Navigations use NetworkFirst so a deploy is picked up immediately and the
 * app shell is still available offline.
 */

self.__WB_MANIFEST;

const VERSION = 'v1';
const SHELL_CACHE = `agetrust-shell-${VERSION}`;
const DATA_CACHE = `agetrust-data-${VERSION}`;
const NAV_TIMEOUT_MS = 4000;
const API_TIMEOUT_MS = 5000;

const CACHEABLE_API = [/\/api\/verify\/[^/]+$/, /\/api\/athletes$/, /\/api\/schools$/];

const isCacheableApi = (url) => CACHEABLE_API.some((pattern) => pattern.test(url.pathname));

const withTimeout = (request, ms) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
};

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, DATA_CACHE]);
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => name.startsWith('agetrust-') && !keep.has(name)).map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // SPA navigations: fresh when online, shell when not.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await withTimeout(request, NAV_TIMEOUT_MS);
          const cache = await caches.open(SHELL_CACHE);
          cache.put(request, response.clone());
          return response;
        } catch (err) {
          return (await caches.match(request)) || (await caches.match('/index.html'));
        }
      })()
    );
    return;
  }

  if (sameOrigin && isCacheableApi(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(DATA_CACHE);
        try {
          const response = await withTimeout(request, API_TIMEOUT_MS);
          if (response && response.ok) {
            cache.put(request, response.clone());
          }
          return response;
        } catch (err) {
          const cached = await cache.match(request);
          if (cached) return cached;
          return new Response(
            JSON.stringify({
              error: {
                code: 'OFFLINE',
                message: 'No network and no cached response for this record.',
              },
            }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
          );
        }
      })()
    );
  }
});

// An official's queued offline verifications are synced by the app itself
// (IndexedDB + device signature, §6.2). Background Sync is intentionally left
// unwired until device keys exist — syncing unsigned events would be worse
// than not syncing.
