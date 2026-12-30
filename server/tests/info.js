// Webseite unter docs/info/: passt auf jede Breite, zeigt je Gerät den richtigen Weg zum Installieren, lädt nichts von fremden Servern und bleibt neben der installierten App erreichbar. Aufruf wie kalender.js, Anleitung in der README.
const { chromium, devices } = require('./pw');
const A = require('assert');
const APP = process.env.APP || 'http://localhost:8098/', URL = APP + 'info/', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), errs = [], { defaultBrowserType, ...pixel } = devices['Pixel 7'], { defaultBrowserType: _, ...iphone } = devices['iPhone 13'];
  const neu = async (o = {}, davor) => {
    const c = await b.newContext({ locale: 'de-DE', serviceWorkers: 'block', ...o }); if (davor) await c.addInitScript(davor); const p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && p.url().startsWith(URL)) errs.push(m.text()); }); p.on('request', r => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(APP)) errs.push('fremd: ' + r.url()); });
    await p.goto(URL); return p;
  };
  const bild = async (p, n) => { if (!SHOTS) return; await p.evaluate(async () => { document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); }); await p.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true }); };
  const da = (p, s) => p.locator(s).isVisible(), ua = (g, f) => ({ ...g, userAgent: f(g.userAgent) });

  await Promise.all([320, 390, 768, 1000, 1440].map(async width => {
    const p = await neu({ viewport: { width, height: width < 700 ? 780 : 900 } });
    A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf ' + width);
    A(await p.evaluate(async () => { const l = [...document.images]; l.forEach(i => { i.loading = 'eager'; }); await Promise.all(l.map(i => i.decode())); return l.every(i => i.naturalWidth && i.hasAttribute('alt')); }), 'Bilder');
    A(await p.evaluate(() => [...document.querySelectorAll('a.knopf,button,summary')].filter(x => x.offsetHeight).every(x => x.offsetHeight >= 44)), 'Tippfläche');
    A.equal(await p.locator('.laden:visible').count(), 0, 'keine Store-Knöpfe ohne Adresse'); A.equal(await da(p, '#rechner'), width >= 1000);
    await bild(p, 'info-' + width); await p.context().close();
  }));
  // Android: ein Tipp, wenn Chrome es anbietet. Nach „Nein“ steht die Anleitung wieder da.
  const p = await neu(pixel); A(!await da(p, '#iphone')); A(!await da(p, '#meldung')); A.equal(await p.locator('#android li').count(), 3); await bild(p, 'info-android');
  const angebot = o => p.evaluate(o => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.__n = (window.__n || 0) + 1; }; e.userChoice = Promise.resolve({ outcome: o }); dispatchEvent(e); return e.defaultPrevented; }, o);
  A.equal(await angebot('dismissed'), true); A(await da(p, '#instJa')); A(!await da(p, '#android ol')); await p.click('.held [data-inst]'); A.equal(await p.evaluate(() => window.__n), 1); A(await da(p, '#android ol'));
  await angebot('accepted'); await p.click('#instJa'); await p.evaluate(() => dispatchEvent(new Event('appinstalled'))); A.match(await p.innerText('#meldung'), /neue Symbol/); A(!await da(p, '#instJa'));
  await p.click('#andere'); A(await da(p, '#iphone'));
  // iPhone in Safari, in Chrome und in Instagram
  const i = await neu(iphone); A(!await da(i, '#android')); A.equal(await i.locator('#iphone li').count(), 3); A(!await da(i, '#link')); await bild(i, 'info-iphone');
  const cr = await neu(ua(iphone, u => u.replace(/Version\/[\d.]+/, 'CriOS/131.0'))); A.match(await cr.innerText('#meldung'), /Safari/); A(await da(cr, '#kopier'));
  for (const g of [iphone, pixel]) { const q = await neu({ ...ua(g, u => u + ' Instagram 350.0'), permissions: ['clipboard-write', 'clipboard-read'] }); A.match(await q.innerText('#meldung'), g === pixel ? /Chrome/ : /Safari/); await q.click('#kopier'); await q.waitForFunction(() => document.querySelector('#kopier').textContent === 'Link kopiert'); A.match(await q.evaluate(() => navigator.clipboard.readText()), /\/gym-app\/info\/$/); if (g === iphone) await bild(q, 'info-instagram'); }
  const ff = await neu(ua(pixel, u => u.replace(/Chrome\/[\d.]+/, 'Firefox/133.0'))); A.match(await ff.innerText('#meldung'), /Verknüpfung/);
  // Vom Home-Bildschirm geöffnet führt die Seite in die App
  const h = await neu(iphone, () => { if (location.pathname.endsWith('/info/')) Object.defineProperty(navigator, 'standalone', { value: true }); }); await h.waitForURL(APP);
  // Kontakt kommt aus der App
  await i.click('#kontakt'); await i.waitForSelector('#mail a'); A.match(await i.getAttribute('#mail a', 'href'), /^mailto:[\w.+-]+@[\w.-]+$/);
  // Von hier installiert Chrome die App, nicht die Webseite
  const cdp = await p.context().newCDPSession(p), m = await cdp.send('Page.getAppManifest'); A.deepEqual(m.errors, []); A.equal(m.manifest.startUrl, APP);
  A.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter(x => x.errorId !== 'in-incognito'), []);
  // Mit laufendem Service Worker der App kommt hier trotzdem die Webseite, und die App bleibt die App
  const s = await b.newContext({ locale: 'de-DE' }), t = await s.newPage(); await t.goto(APP); await t.evaluate(() => navigator.serviceWorker.ready); await t.waitForFunction(() => navigator.serviceWorker.controller);
  await t.goto(URL); A.equal(await t.locator('.held h1').count(), 1); A.equal(await t.evaluate(async () => { for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) if (r.url.includes('/info')) return r.url; return ''; }), '');
  await t.goto(APP); await t.waitForSelector('.tabs');
  // Ein Tipp auf eine Mitteilung öffnet die App, auch wenn nur die Webseite offen ist
  const tipp = async urls => { const h = {}, tat = [], self = { registration: { scope: APP }, addEventListener: (n, f) => { h[n] = f; }, clients: { matchAll: async () => urls.map(url => ({ url, postMessage: () => tat.push('gemeldet ' + url), focus: () => 0 })), openWindow: async u => { tat.push('neu ' + u); } } };
    new Function('self', 'caches', 'location', require('fs').readFileSync(require('path').join(__dirname, '../../docs/sw.js'), 'utf8'))(self, {}, { origin: '' }); let w; h.notificationclick({ notification: { close() {}, data: { go: 'home' } }, waitUntil: x => { w = x; } }); await w; return tat.join(); };
  A.equal(await tipp([URL]), 'neu ./?z=home'); A.equal(await tipp([URL, APP]), 'gemeldet ' + APP);
  A.deepEqual(errs, []); await b.close(); console.log('Webseite: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
