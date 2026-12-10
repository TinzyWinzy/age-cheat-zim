import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * AgeTrust Zimbabwe — Vite + PWA build.
 *
 *   Cached (network-first, last good response kept):
 *     GET /api/verify/:did   verification must survive a dead signal (audit R6)
 *     GET /api/athletes      roster for offline pre-flight
 *     GET /api/schools       needed by the registration form
 *
 *   Never cached:
 *     POST /api/register-athlete   enrolment is a native-app, high-assurance
 *                                  flow; it must never run from a cache
 *     POST /api/flag-athlete/:did  revocation must always hit the server
 *     GET  /api/revoked-athletes   a stale revocation list is dangerous
 *     GET  /api/activity-log, /api/logs/*, /api/dashboard-stats
 *
 * Navigations are NetworkFirst so a deploy is picked up immediately while the
 * app shell stays available offline.
 *
 * The routing rules themselves live in `src/sw.js` (injectManifest strategy).
 */
export default defineConfig({
  plugins: [
    // This codebase keeps JSX in `.js` files (inherited from CRA, which allowed
    // it). Vite only treats `.jsx`/`.tsx` as JSX by default, so `.js` must be
    // opted in explicitly or the transform is skipped and the build fails.
    react({ include: '**/*.{js,jsx}' }),
    VitePWA({
      // Inject our own worker (src/sw.js) using Workbox modules, rather than
      // the plugin's generated one: the routing rules below are product
      // behaviour and must be readable in source.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: null, // registered from src/pwa.js so tests can stub it
      // Keep the web manifest as a real, reviewable JSON file in public/ and
      // copy it to the build root. `manifest: false` is deliberate: the manifest
      // is not generated from this config, so there is one source of truth.
      manifest: false,
      includeAssets: ['favicon.svg', 'pwa-icon.svg'],
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // The service-worker sub-build does not inherit the app's esbuild JSX
        // config, so building it as an ES module pulls in `src/index.js` and
        // fails on JSX. `iife` compiles `sw.js` standalone, which is what a
        // classic worker script needs anyway.
        rollupFormat: 'iife',
      },
      devOptions: {
        // The worker only matters in production; enabling it in dev makes
        // stale-cache bugs on a workstation look like server bugs.
        enabled: false,
      },
    }),
  ],
  // `workbox-window` needs ES2020 syntax; keep the bundle target modern.
  build: {
    // Vercel's static build is configured for `frontend/build` (vercel.json);
    // keep that contract rather than the Vite default of `dist`.
    outDir: 'build',
    emptyOutDir: true,
    target: 'es2020',
    sourcemap: false,
  },
  esbuild: {
    loader: 'jsx',
    include: /src\/.*\.js$/,
    exclude: [],
  },
  // Vite 8 transforms with Oxc, whose default is `exclude: /\.js$/` for JSX
  // (line up with `esbuild.include` above). Without this, `.js` files holding
  // JSX are parsed as plain JavaScript and the build fails.
  oxc: {
    jsx: { runtime: 'automatic' },
    include: /src\/.*\.[jt]sx?$/,
    exclude: [],
  },
  server: {
    port: 3000,
    // Same-origin `/api` in development, as Vercel/render do in production.
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
    css: false,
  },
});
