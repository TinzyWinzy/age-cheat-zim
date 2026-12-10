/**
 * Service worker registration.
 *
 * `vite-plugin-pwa` is configured with `injectRegister: null`, so the worker is
 * registered here instead of by an injected script. That keeps one entry point
 * into the app shell, and lets the registration be a no-op in development and
 * in tests (where `virtual:pwa-register` has no worker to talk to).
 *
 * The worker itself is `src/sw.js`, compiled to `/sw.js` at build time.
 */

export const registerSW = () => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;

  // When a new worker takes control mid-session (skipWaiting plus
  // clientsClaim in sw.js), reload the page once so the running shell
  // matches the worker precache. Without this the tab keeps executing
  // the previous deployment's bundle against the new worker's caches.
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    if (sessionStorage.getItem('agetrust-sw-reloaded') === '1') return;
    reloading = true;
    sessionStorage.setItem('agetrust-sw-reloaded', '1');
    window.location.reload();
  });

  import('virtual:pwa-register')
    .then(({ registerSW: register }) => {
      register({
        immediate: true,
        onRegisteredSW(_url, registration) {
          // Refresh the worker once an hour so a rule change or fraud advisory
          // propagates without waiting for a cold start.
          if (registration) {
            setInterval(() => registration.update(), 60 * 60 * 1000);
          }
        },
        onRegisterError(error) {
          // A failed registration must never break the app; it only costs
          // offline support.
          console.warn('Service worker registration failed:', error);
        },
      });
    })
    .catch(() => {
      // Virtual module absent (development build): nothing to register.
    });
};

export default registerSW;
