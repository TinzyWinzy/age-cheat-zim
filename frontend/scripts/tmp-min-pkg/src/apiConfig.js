/**
 * API base URL.
 *
 * Defaults to the same-origin `/api` path — in production the frontend and the
 * backend are served from the same domain (see `vercel.json`), and in
 * development Vite proxies `/api` to the backend (see `vite.config.js`). This
 * also keeps API calls same-origin from the service worker's point of view,
 * which is what makes the offline verification cache work.
 *
 * Override with `VITE_API_URL` only to point a build at a different host.
 */
const API_URL = import.meta.env.VITE_API_URL || '/api';

export default API_URL;
