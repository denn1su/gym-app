// Der Filter für anstößige Texte, auch für Mitteilungen. Ohne ihn läuft alles andere weiter.
try { importScripts('filter.js?1'); } catch (err) {}
// Startet sofort aus dem Cache (auch offline) und lädt neue Versionen im Hintergrund.
// Die App fragt mit cache: 'no-store' nach der neuesten Version und zeigt dann das Update-Fenster.
const CACHE = 'eisen-v61';
// Ferrito in 3D: große Dateien, die sich nur mit der Nummer hinter ? ändern. Sie liegen extra, damit ein Update der App sie nicht neu lädt.
const DREI = 'eisen3d-4';
// Die bewegten Bilder und Sticker von Ferrito stehen nicht hier, damit Updates klein bleiben: Sie kommen beim ersten Anzeigen in den Cache.
const FILES = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/badge.png', 'data/lebensmittel.json', 'data/produkte.json', 'ton/eisen.mp3', 'filter.js?1', 'kilo3d.js?13', 'uebung.js?6',
  ...['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'loch', 'muenze'].map(f => `img/level/${f}.webp`),
  ...['liegend.webp', 'start/liegend.webp', 'start/langhantel.webp', 'start/kugel.webp', 'start/scheiben.webp', 'start/stapel.webp', 'start-stapel.webp', 'knopf.webp', 'kurzhantel.webp', '3d/fuehrung.webp', '3d/griff.webp', '3d/griffsz.webp', '3d/huelse.webp', '3d/kette.webp', '3d/pfosten.webp', '3d/platte.webp', '3d/s10.webp', '3d/s15.webp', '3d/s1_25.webp', '3d/s20.webp', '3d/s25.webp', '3d/s2_5.webp', '3d/s5.webp', '3d/stift.webp', 'kilo/hi-still.webp', 'kilo/curl-still.webp', 'kilo/jubel-still.webp', 'kilo/ruhe-still.webp', 'kilo/shake-still.webp', 'kilo/heben-still.webp', 'kilo/stark-still.webp', 'kilo/klatsch-still.webp', 'kilo/dabei-still.webp', 'kilo/warte-still.webp', 'kilo/kettle-still.webp', 'kilo/platt-still.webp'].map(f => 'img/' + f)];

// Dateien je Sprache. Sie kommen nur auf Geräte, die diese Sprache nutzen. Die Nummer ist DATEI oben in index.html.
const SPRACHE = { en: ['sprache/en.js?24', 'data/lebensmittel.en.json'] };
// Welche Sprache eingestellt ist, legt die App hier ab. Ohne Eintrag gilt Deutsch.
const sprache = async () => { try { const r = await (await caches.open('eisensprache')).match('s'), s = r ? await r.text() : 'de'; return Object.hasOwn(SPRACHE, s) ? s : 'de'; } catch (err) { return 'de'; } };

self.addEventListener('install', e => {
  e.waitUntil(Promise.all([caches.open(CACHE), sprache()])
    .then(([c, s]) => c.addAll([...FILES, ...(SPRACHE[s] || [])].map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Nur eigene alte Caches löschen: andere Seiten unter derselben Domain teilen sich den Speicher.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => (k.startsWith('eisen-') && k !== CACHE) || (k.startsWith('eisen3d-') && k !== DREI)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.url.includes('/img/kilo/3d/')) return e.respondWith(caches.open(DREI).then(async c => {
    const hit = await c.match(r); if (hit) return hit;
    const res = await fetch(r); if (res.ok) e.waitUntil(c.put(r, res.clone()).catch(() => {}));
    return res;
  }));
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

// Erinnerungen. Die Nachricht vom Server ist leer: Text und Bild hat die App vorher hier auf dem Gerät abgelegt.
// Jede Nachricht muss etwas anzeigen, sonst entzieht das iPhone die Erlaubnis.
// Meldungen vom Mail-Skript: Freundschaften, Konto, Anmeldungen, Updates. Das Gerät hat sie vorher selbst verschlüsselt,
// darin steht nur ein Kennwort. Der Cache-Eintrag „arten“ sagt, wofür es steht.
const ART = {
  a: ['Neues im Admin-Bereich', 'Eine Anmeldung oder eine Meldung wartet auf dich.', 'admin'],
  f: ['Neue Freundschaftsanfrage', 'Schau nach, wer es ist.', 'freunde'],
  g: ['Anfrage angenommen', 'Du hast einen neuen Freund bei Eisento.', 'freunde'],
  r: ['Deine Rechte haben sich geändert', 'Im Profil siehst du, ob du Admin bist.', 'konto'],
  p: ['Neues Passwort angefordert', 'Warst du das nicht? Dann ändere sofort das Passwort deines E-Mail-Kontos.', 'konto'],
  u: ['Neu in EISENTO', 'Eine neue Version ist da.', 'glocke']
};
const TEXT = {
  en: {
    a: ['News in the admin area', 'A sign-up or a report is waiting for you.'],
    f: ['New friend request', 'Take a look who it is.'],
    g: ['Request accepted', 'You have a new friend on Eisento.'],
    r: ['Your permissions have changed', 'Your profile shows whether you’re an admin.'],
    p: ['New password requested', 'Wasn’t you? Then change the password of your email account right away.'],
    u: ['New in EISENTO', 'A new version is here.'],
    neu: 'New message', plan: ['Your plan has changed', 'Open Eisento briefly so your reminders are right again.']
  }
};
async function art(k) {
  const s = await sprache(), T = TEXT[s];
  let [title, body, go] = ART[k]; if (T) [title, body] = T[k];
  if (k === 'u') try {
    const r = await fetch('neu.json?t=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(5000) }), d = await r.json();
    const t = s !== 'de' && typeof d[s] === 'string' && d[s] || d.text;
    if (typeof t === 'string' && t) body = t.slice(0, 200);
  } catch (err) {}
  await self.registration.showNotification(title, { body, tag: 'art-' + k, renotify: true, icon: 'icons/icon-192.png', badge: 'icons/badge.png', vibrate: [90, 60, 90], lang: s, data: { go } });
  // Wichtig genug, um auch in der App noch in der Glocke zu stehen, wenn die Mitteilung weggewischt ist.
  if (k === 'p') try {
    const c = await caches.open('push-eisen'), lies = async n => { const r = await c.match(n); return r ? r.json() : null; }, w = await lies('konto');
    if (w && w.u) await c.put('glocke', new Response(JSON.stringify([...(await lies('glocke') || []), { k, u: w.u, t: Date.now() }].slice(-10))));
  } catch (err) {}
  if ('fg'.includes(k)) (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(w => w.url.startsWith(self.registration.scope)).forEach(w => w.postMessage({ chat: '' }));
}
// Spielt die offene App den Eisento-Ton, bleibt die Mitteilung still. Ohne Antwort klingt sie wie immer.
const klingt = (w, v) => new Promise(ok => {
  const k = new MessageChannel(); k.port1.onmessage = e => ok(e.data === true); setTimeout(ok, 500, false);
  w.postMessage({ ton: v }, [k.port2]);
});
// Chat-Nachrichten bringen ihren Text verschlüsselt mit. Wer schreibt, steht nur auf diesem Gerät: "s" ist ein Kennwort,
// das genau ein Freund bekommen hat. So kann sich niemand mit fremdem Namen melden.
async function chat(e) {
  let d = null, wer = {}; try { d = e.data.json(); } catch (err) {}
  const c = await caches.open('push-eisen'), a = await c.match('arten'), arten = a ? await a.json() : {};
  if (d && typeof d.s === 'string' && Object.prototype.hasOwnProperty.call(arten, d.s) && ART[arten[d.s]]) return art(arten[d.s]);
  const r = await c.match('chat'); if (r) wer = await r.json();
  const f = d && typeof d.s === 'string' && Object.prototype.hasOwnProperty.call(wer, d.s) ? wer[d.s] : null;
  const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const auf = l.find(w => w.url.startsWith(self.registration.scope) && w.visibilityState === 'visible'), leise = !!auf && await klingt(auf, f ? f.v : ''), s = await sprache();
  await self.registration.showNotification(f ? f.n : 'EISENTO', { body: f && !(self.EISENFILTER && self.EISENFILTER(String(d.b))) ? String(d.b).slice(0, 200) : TEXT[s] ? TEXT[s].neu : 'Neue Nachricht', tag: 'chat-' + (f ? f.v : ''), renotify: true,
    icon: 'icons/icon-192.png', badge: 'icons/badge.png', ...(leise ? { silent: true } : { vibrate: [90, 60, 90] }), lang: s, data: { go: f ? 'chat:' + f.v : 'freunde' } });
  // Eine offene App holt die Nachricht sofort und räumt die Mitteilung weg, wenn der Chat gerade zu sehen ist.
  l.filter(w => w.url.startsWith(self.registration.scope)).forEach(w => w.postMessage({ chat: f ? f.v : '' }));
}
self.addEventListener('push', e => e.waitUntil((async () => {
  if (e.data) return chat(e);
  const c = await caches.open('push-eisen'), lies = async k => { const r = await c.match(k); return r ? r.json() : []; };
  const s = await sprache(), T = TEXT[s], jetzt = Date.now(), da = await lies('gezeigt'), key = x => x.tag + x.at;
  // Der Server sendet bis zu 3 Minuten zu früh, und offline kommt die Nachricht bis zu 2 Stunden später.
  let l = (await lies('test')).concat(await lies('liste')).filter(x => x.at < jetzt + 4 * 6e4 && x.at > jetzt - 125 * 6e4 && !da.includes(key(x)));
  if (l.length) {
    await c.put('gezeigt', new Response(JSON.stringify(da.concat(l.map(key)).slice(-40))));
    await c.delete('test');
  } else l = [{ tag: 'eisen', title: T ? T.plan[0] : 'Dein Plan hat sich geändert', body: T ? T.plan[1] : 'Öffne Eisento kurz, damit deine Erinnerungen wieder stimmen.', go: 'home' }];
  // War das Handy länger aus, steht von derselben Erinnerung (zum Beispiel Wasser) nur die neueste da.
  l = l.filter(x => !l.some(y => y.tag === x.tag && y.at > x.at));
  await Promise.all(l.map(x => self.registration.showNotification(x.title, {
    body: x.body, tag: x.tag, renotify: true, icon: 'icons/icon-192.png', badge: 'icons/badge.png', ...(x.image ? { image: x.image } : {}),
    vibrate: [90, 60, 90], lang: s, data: { go: x.go }, ...(x.knopf ? { actions: [{ action: 'go', title: x.knopf }] } : {})
  })));
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || 'home';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const w = l.find(x => x.url.startsWith(self.registration.scope));
    if (!w) return self.clients.openWindow('./?z=' + encodeURIComponent(go));
    w.postMessage({ go }); return w.focus();
  }));
});
