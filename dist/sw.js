/* LoadNest service worker.
 *
 * What it does:   makes the app installable, loads the shell fast, and shows a friendly page when the phone is offline.
 * What it never does: cache API responses. Orders, tokens and VOUCHER CODES only ever come from the network, so a
 * code can never be left behind in a cache or shown to the wrong person. Only same-origin static files and Google Fonts
 * are cached. Everything else (the API on another domain, POST/PATCH/DELETE) goes straight to the network untouched.
 *
 * To release a change to this file's caching rules, bump VERSION.
 */
const VERSION = 'v2';
const SHELL_CACHE = `loadnest-shell-${VERSION}`;
const ASSET_CACHE = `loadnest-assets-${VERSION}`;
const FONT_CACHE = `loadnest-fonts-${VERSION}`;
const KEEP = [SHELL_CACHE, ASSET_CACHE, FONT_CACHE];
const SHELL = [
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/apple-touch-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
];
const MAX_ASSETS = 80;
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];


self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL)));
  // No skipWaiting here: an update waits until the customer taps "Refresh", so a page is never swapped mid-checkout.
});


self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith('loadnest-') && !KEEP.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});


self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});


async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i += 1) await cache.delete(keys[i]); // oldest first
}


// Hashed build files never change, so the cached copy is always right.
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) { cache.put(request, res.clone()); trim(cacheName, MAX_ASSETS); }
  return res;
}


// Fonts: show the cached copy now, refresh it in the background.
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const refresh = fetch(request)
    .then((res) => { if (res.ok || res.type === 'opaque') cache.put(request, res.clone()); return res; })
    .catch(() => hit || Response.error());
  return hit || refresh;
}


self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return; // checkout, payments and every other write: network only
  const url = new URL(request.url);


  if (FONT_HOSTS.includes(url.hostname)) { event.respondWith(staleWhileRevalidate(request, FONT_CACHE)); return; }
  if (url.origin !== self.location.origin) return; // the API lives on another domain: never touched


  if (request.mode === 'navigate') {
    // Pages are always fetched fresh. Offline, show a clear message instead of a half-working shop.
    event.respondWith(
      fetch(request).catch(() => caches.match('/offline.html').then((r) => r || Response.error())),
    );
    return;
  }
  if (url.pathname.startsWith('/assets/')) { event.respondWith(cacheFirst(request, ASSET_CACHE)); return; }
  if (SHELL.includes(url.pathname)) { event.respondWith(caches.match(request).then((hit) => hit || fetch(request))); }
});