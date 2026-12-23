// Startet sofort aus dem Cache (auch offline) und lädt neue Versionen im Hintergrund.
// Die App fragt mit cache: 'no-store' nach der neuesten Version und zeigt dann das Update-Fenster.
const CACHE = 'eisen-v6';
const FILES = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  ...['liegend.webp', 'start-langhantel.webp', 'start-kugel.webp', 'start-scheiben.webp', 'start-stapel.webp', 'scheibe.webp', 'knopf.webp', 'kurzhantel.webp', '3d/fuehrung.webp', '3d/griff.webp', '3d/griffsz.webp', '3d/huelse.webp', '3d/kette.webp', '3d/pfosten.webp', '3d/platte.webp', '3d/s10.webp', '3d/s15.webp', '3d/s1_25.webp', '3d/s20.webp', '3d/s25.webp', '3d/s2_5.webp', '3d/s5.webp', '3d/stift.webp'].map(f => 'img/' + f)];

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
  if (r.mode !== 'navigate' && r.cache === 'no-store') return e.respondWith(update);
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || update));
});
