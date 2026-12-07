/* Hugin PWA service worker (served over http/https; file:// does not register). */
const CACHE = 'hugin-v9.561';

// Security: same-origin only; API calls to other origins pass through untouched.
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: http:; connect-src 'self' https: http:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'";
const ASSETS = ['./Hugin.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./Hugin.html', copy)); const h = new Headers(res.headers); h.set('Content-Security-Policy', CSP); return new Response(res.body, { status: res.status, headers: h }); }).catch(() => caches.match('./Hugin.html').then((hit) => { if (!hit) return hit; const h = new Headers(hit.headers); h.set('Content-Security-Policy', CSP); return new Response(hit.body, { status: hit.status, headers: h }); })));
    return;
  }
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
});
