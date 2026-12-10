/* eslint-env serviceworker */
/* eslint-disable no-restricted-globals -- `self` is the correct global in a worker */
/**
 * AgeTrust service worker (Workbox `injectManifest` source).
 *
 * Compiled by `vite-plugin-pwa` — `self.__WB_MANIFEST` below is replaced with
 * the precache list of hashed build assets. See
 * docs/PWA-AND-INSTITUTIONAL-FRAUD-ARCHITECTURE.md §7.3 for the policy.
 *
 *   Cached (NetworkFirst, last good response kept for the offline window):
 *       GET  /api/verify/:did        verification must survive a dead signal
 *       GET  /api/athletes           roster for offline pre-flight
 *       GET  /api/schools            needed by the registration form
 *
 *   Never cached (falls through to the network, or fails):
 *       POST /api/register-athlete   enrolment is a native-app, high-assurance
 *                                    flow. It must never run from a cache.
 *       POST /api/flag-athlete/:did  revocation must always hit the server.
 *       GET  /api/revoked-athletes   a stale revocation list is dangerous.
 *       GET  /api/activity-log, /api/logs/*, /api/dashboard-stats
 *
 * Navigations are NetworkFirst so a deploy is picked up immediately and the
 * app shell is still available offline.
 */

import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { clientsClaim } from 'workbox-core';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { NetworkFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

// Activate a new worker as soon as it installs and take control of open
// pages. Without skipWaiting the previous worker keeps serving its
// precached shell after a deployment, and that shell references hashed
// assets that no longer exist on the server, which presents as a blank
// or imageless app until every tab is closed.
self.skipWaiting();
clientsClaim();

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

const API_TIMEOUT_MS = 5000;

const SHELL_URL = '/index.html';
const DATA_CACHE = 'agetrust-data-v1';

// SPA navigations: the network shell when online so a deploy is picked
// up on the very next load, falling back to the precached shell offline
// so a deep link still works at a venue with no signal.
const PAGE_CACHE = 'agetrust-pages-v1';
registerRoute(
  new NavigationRoute(
    async ({ event }) => {
      try {
        const response = await fetch(event.request);
        const cache = await caches.open(PAGE_CACHE);
        cache.put(SHELL_URL, response.clone());
        return response;
      } catch {
        const cached = (await caches.match(SHELL_URL, { cacheName: PAGE_CACHE })) || (await caches.match(SHELL_URL));
        return cached || Response.error();
      }
    },
    {
      // Never answer an API request with the app shell.
      denylist: [/^\/api\//],
    }
  )
);

const cacheableApi = (pathname) =>
  [
    /^\/api\/verify\/[^/]+\/?$/,
    /^\/api\/athletes\/?$/,
    /^\/api\/schools\/?$/,
  ].some((pattern) => pattern.test(pathname));

registerRoute(
  ({ url, request }) =>
    request.method === 'GET' && url.origin === self.location.origin && cacheableApi(url.pathname),
  new NetworkFirst({
    cacheName: DATA_CACHE,
    networkTimeoutSeconds: API_TIMEOUT_MS / 1000,
    plugins: [
      new ExpirationPlugin({
        // A field official needs today's fixture, not last season's.
        maxEntries: 500,
        maxAgeSeconds: 24 * 60 * 60,
      }),
    ],
  })
);
