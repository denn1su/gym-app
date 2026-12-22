// Startet sofort aus dem Cache (auch offline) und lädt neue Versionen im Hintergrund.
// Eine neue Version erscheint beim nächsten Öffnen nach dem Laden der App.
const CACHE = 'eisen-v2';
const FILES = ['./', 'account-config.js', 'account.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Nur eigene alte Caches löschen: andere Seiten unter derselben Domain teilen sich den Speicher.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('eisen-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const key = r.mode === 'navigate' ? './' : r;
  const update = caches.open(CACHE).then(async c => {
    const res = await fetch(r.mode === 'navigate' ? './' : r.url, { cache: 'no-cache' });
    if (res.ok) await c.put(key, res.clone());
    return res;
  });
  e.waitUntil(update.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || update));
});
