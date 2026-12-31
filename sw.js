/* Hugin PWA service worker (served over http/https; file:// does not register). */
const CACHE = 'hugin-v9.734-3';
const NAV_KEY = './__hugin_last_navigation__';

// Security: same-origin only; API calls to other origins pass through untouched.
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: http:; connect-src 'self' https: http:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'";
const ASSETS = ['./manifest.webmanifest', './icon-192.png', './icon-512.png'];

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
    event.respondWith(fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        const last = res.clone();
        caches.open(CACHE).then((c) => {
          c.put(req, copy);
          c.put(NAV_KEY, last);
        });
      }
      const h = new Headers(res.headers);
      h.set('Content-Security-Policy', CSP);
      return new Response(res.body, { status: res.status, headers: h });
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match(NAV_KEY)).then((hit) => {
      if (!hit) return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      const h = new Headers(hit.headers);
      h.set('Content-Security-Policy', CSP);
      return new Response(hit.body, { status: hit.status, headers: h });
    })));
    return;
  }
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
});

/* ===== Node trigger background scheduler (best-effort PWA periodic/background sync) ===== */
function openSchedulerDB() {
  return new Promise((resolve, reject) => {
    if (!self.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
    const req = indexedDB.open('hugin_nodes_scheduler', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('state')) db.createObjectStore('state');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

async function readSchedule() {
  try {
    const db = await openSchedulerDB();
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction('state', 'readonly');
        const rq = tx.objectStore('state').get('schedule');
        rq.onsuccess = () => { try { db.close(); } catch (e) {} resolve(rq.result || null); };
        rq.onerror = () => { try { db.close(); } catch (e) {} resolve(null); };
      } catch (e) { try { db.close(); } catch (e2) {} resolve(null); }
    });
  } catch (e) { return null; }
}

async function writeSchedule(summary) {
  try {
    const db = await openSchedulerDB();
    await new Promise((resolve) => {
      try {
        const tx = db.transaction('state', 'readwrite');
        tx.objectStore('state').put(summary, 'schedule');
        tx.oncomplete = () => { try { db.close(); } catch (e) {} resolve(); };
        tx.onerror = () => { try { db.close(); } catch (e) {} resolve(); };
      } catch (e) { try { db.close(); } catch (e2) {} resolve(); }
    });
  } catch (e) {}
}

async function checkDueTriggers(source) {
  const sched = await readSchedule();
  if (!sched || !sched.armed || !sched.triggers || !sched.triggers.length) return;
  const now = Date.now();
  const due = sched.triggers.filter((t) => Number(t.nextAt || 0) > 0 && Number(t.nextAt) <= now);
  if (!due.length) return;
  const names = due.slice(0, 4).map((t) => t.title || t.nodeId).join(', ');
  const title = 'Hugin: ' + due.length + ' trigger' + (due.length === 1 ? '' : 's') + ' due';
  const body = (due.length === 1 ? 'A scheduled node is ready to run: ' : 'Scheduled nodes are ready to run: ') + names + (due.length > 4 ? '…' : '') + '. Open Hugin to run them.';
  try {
    if (self.registration && self.registration.showNotification) {
      await self.registration.showNotification(title, {
        body,
        tag: 'hugin-node-triggers',
        renotify: true,
        data: { url: sched.url || './Hugin_Nodes.html#triggers', source: source || 'background' }
      });
    }
  } catch (e) {}
  try {
    const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    clientsList.forEach((c) => c.postMessage({ type: 'hugin-triggers-due', count: due.length, source: source || 'background' }));
  } catch (e2) {}
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'hugin-trigger-check') event.waitUntil(checkDueTriggers('periodicsync'));
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'hugin-trigger-sync') event.waitUntil(checkDueTriggers('sync'));
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'hugin-schedule' && data.summary) {
    event.waitUntil(writeSchedule(data.summary).then(() => checkDueTriggers('message')));
  } else if (data.type === 'hugin-check-now') {
    event.waitUntil(checkDueTriggers('message'));
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || './Hugin_Nodes.html#triggers';
  event.waitUntil((async () => {
    try {
      const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const c of clientsList) {
        if (c.url && c.url.indexOf('Hugin_Nodes.html') >= 0) {
          try { await c.focus(); } catch (e) {}
          try { c.postMessage({ type: 'hugin-triggers-due', source: 'notification' }); } catch (e2) {}
          return;
        }
      }
      await self.clients.openWindow(target);
    } catch (e3) {}
  })());
});
