// Tour: öffnet sich einmal von selbst, lässt sich durchwischen, unterbrechen, fortsetzen und einzeln öffnen, passt auf jedes Handy. Aufruf wie kalender.js, Anleitung in der README.
const { chromium, devices } = require('playwright'), { sperre } = require('./pw');
const A = require('assert'), fs = require('fs'), path = require('path');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch(), errs = [];
  const neu = async (o, davor) => { const c = await b.newContext({ serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin', ...o }); await sperre(c); await c.route('**/kilo3d.js*', r => r.abort()); if (davor) await c.addInitScript(davor); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL); return p; };
  const r = p => p.evaluate(() => window.EISEN.UI.r), stand = p => p.evaluate(() => JSON.parse(localStorage.getItem('eisen.tour'))), h1 = p => p.textContent('.top h1');
  const ruhe = p => p.waitForTimeout(250);

  // Von selbst beim ersten Öffnen, bis zum Ende, danach nie wieder
  const p = await neu({ viewport: { width: 390, height: 844 } }); await p.waitForSelector('main.to');
  const T = await p.evaluate(() => window.EISEN.TOUR.map(x => ({ id: x.id, t: x.t, x: x.x, k: !!x.k, geh: !!x.geh })));
  A(T.length > 5); A.equal(new Set(T.map(x => x.id)).size, T.length, 'doppelte Kennung');
  for (const x of T) { A.match(x.id, /^[a-z0-9-]{1,24}$/); A(x.t && x.x.length >= 1 && x.x.length <= 3, x.id); A(x.x.every(s => s.length <= 110), 'Satz zu lang: ' + x.id); A.equal(x.k, x.geh, x.id); }
  A.equal(await p.evaluate(() => window.EISEN.tourDran()), true); A.equal(await p.locator('.tabs').count(), 0);
  for (const x of T.slice(1)) { await p.click('[data-a=toNext]'); A.equal(await h1(p), x.t); }
  await p.click('[data-a=toBack]'); A.equal(await h1(p), T[T.length - 2].t);
  // Nach dem Schließen der App geht es an derselben Stelle weiter
  await p.reload(); await p.waitForSelector('main.to'); A.equal(await h1(p), T[T.length - 2].t);
  await p.evaluate(() => { window.EISEN.nachTour = () => { window.__nach = window.EISEN.UI.r; }; });
  await p.click('[data-a=toNext]'); await p.click('main [data-a=toEnd]'); A.equal(await r(p), 'home'); A.equal(await p.evaluate(() => window.__nach), 'home'); A.deepEqual(await stand(p), { ok: 1 }); A.equal(await p.evaluate(() => window.EISEN.tourDran()), false);
  await p.reload(); await ruhe(p); A.equal(await r(p), 'home');
  // Noch einmal aus den Einstellungen, zurück geht es dorthin
  await p.click('.pb'); await p.click('main [data-a=sub][data-v=settings]'); await p.click('main [data-a=tour]'); A.equal(await h1(p), T[0].t); await p.click('.top [data-a=toEnd]'); A.equal(await r(p), 'settings');
  // Einzelne Seite, zum Beispiel aus der Glocke. Unbekannte Kennungen öffnen nichts.
  for (const id of ['gibtsnicht', '__proto__', '', null, '<b>']) A.equal(await p.evaluate(i => window.EISEN.tourAuf(i), id), false);
  A.equal(await r(p), 'settings'); A.equal(await p.evaluate(() => window.EISEN.tourAuf('essen')), true); A.equal(await h1(p), 'Kalorien'); A.equal(await p.locator('.fort').count(), 0);
  await p.click('main [data-a=toEnd]'); A.equal(await r(p), 'settings'); A.deepEqual(await stand(p), { ok: 1 });
  // Jeder Knopf zum Ausprobieren führt weg von der Tour, ohne und mit Plan
  for (const plan of [0, 1]) { if (plan) await p.evaluate(() => window.EISEN.tplPlan(0)); for (const x of T.filter(x => x.geh)) { await p.evaluate(i => window.EISEN.tourAuf(i), x.id); await p.click('[data-a=toGeh]'); A.notEqual(await r(p), 'tour', x.id); await p.evaluate(() => window.EISEN.closeSheet(true)); } }

  // Ausprobieren macht Pause, auf der Startseite geht es weiter
  const q = await neu({ viewport: { width: 390, height: 844 } }); await q.waitForSelector('main.to'); await q.click('[data-a=toGeh]');
  // „Später“ auf der Begrüßung führt zur Startseite, dort geht es auf der zweiten Seite weiter
  A.equal(await r(q), 'home'); await q.click('[data-a=toWeiter]'); A.equal(await h1(q), T[1].t); for (const x of [2, 3]) { await q.click('[data-a=toNext]'); A.equal(await h1(q), T[x].t); } await q.click('[data-a=toGeh]'); A.equal(await r(q), 'plans');
  // Beim Ausprobieren warten andere Fragen, beim nächsten Öffnen nicht mehr
  A.equal(await q.evaluate(() => window.EISEN.tourDran()), true); await q.reload(); A.equal(await q.evaluate(() => window.EISEN.tourDran()), false); await q.evaluate(() => window.EISEN.go('plans'));
  await q.reload(); await ruhe(q); A.equal(await r(q), 'home'); A.match(await q.textContent('.toz'), new RegExp(T[4].t));
  await q.click('[data-a=toWeiter]'); A.equal(await h1(q), T[4].t); await q.click('[data-a=toGeh]'); await q.evaluate(() => { window.EISEN.closeSheet(true); window.EISEN.go('home'); }); await q.click('[data-a=toWeg]'); A.equal(await q.locator('.toz').count(), 0); A.deepEqual(await stand(q), { ok: 1 });

  // Wartet auf ein laufendes Training, ein Fenster und die Einrichtung
  const w = await neu({ viewport: { width: 390, height: 844 } }, () => { if (!localStorage.getItem('x')) { localStorage.setItem('x', 1); localStorage.setItem('eisen.tour', '{"ok":1}'); } });
  await w.evaluate(() => { window.EISEN.A.startFree(); localStorage.removeItem('eisen.tour'); }); await w.reload(); await ruhe(w); A.equal(await r(w), 'workout'); await w.click('.wtop [data-a=home]'); await ruhe(w); A.equal(await r(w), 'home');
  // Verfälschter Stand schadet nicht
  for (const s of ['kaputt', '[]', 'null', '{"i":99}', '{"i":"<b>","p":0}', '{"i":-1}']) { const k = await neu({ viewport: { width: 390, height: 844 } }, `localStorage.setItem('eisen.tour',${JSON.stringify(s)})`); await k.waitForSelector('main.to'); A.equal(await h1(k), T[0].t, s); await k.context().close(); }

  // Wischen und die Zurück-Geste von Android
  const { defaultBrowserType, ...dev } = devices['Pixel 7'], m = await neu(dev); await m.waitForSelector('main.to'); const cdp = await m.context().newCDPSession(m);
  const wisch = async (x0, x1) => { const t = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 400 }] }); await t('touchStart', x0); for (let i = 1; i <= 10; i++) { await t('touchMove', x0 + (x1 - x0) * i / 10); await m.waitForTimeout(12); } await m.waitForTimeout(100); await t('touchEnd'); await m.waitForTimeout(500); };
  await wisch(330, 110); A.equal(await h1(m), T[1].t); await wisch(330, 110); A.equal(await h1(m), T[2].t); await wisch(110, 330); A.equal(await h1(m), T[1].t);
  await m.goBack(); await ruhe(m); A.equal(await h1(m), T[0].t); await m.goBack(); await ruhe(m); A.equal(await r(m), 'home');

  // Alles ohne Scrollen, auch auf kleinen Handys und mit den Rändern des iPhones
  for (const [wd, ht, st, sb] of [[320, 568, 20, 0], [360, 640, 0, 0], [375, 667, 20, 0], [375, 812, 44, 34], [390, 844, 47, 34], [430, 932, 59, 34], [820, 1180, 0, 0]]) {
    const k = await neu({ viewport: { width: wd, height: ht } }, `document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=':root{--st:${st}px!important;--sb:${sb}px!important}';document.head.append(s);document.documentElement.classList.toggle('weich',${st > 40})})`);
    await k.waitForSelector('main.to');
    for (let i = 0; i < T.length; i++) {
      const l = await k.evaluate(() => { const t = document.querySelector('.tb'), u = t.getBoundingClientRect(), n = document.querySelector('.kn .pri').getBoundingClientRect(); return { knopf: innerHeight - n.bottom, quer: document.documentElement.scrollWidth - innerWidth, bild: t.scrollWidth - t.clientWidth, text: document.querySelector('.to ul').getBoundingClientRect().top - Math.max(...[...t.children].map(c => c.getBoundingClientRect().bottom)) }; });
      A(l.knopf >= 0 && l.quer <= 0 && l.bild <= 0 && l.text >= 0, `${T[i].id} auf ${wd}x${ht}: ${JSON.stringify(l)}`);
      if (process.env.SHOTS) await k.screenshot({ path: `${process.env.SHOTS}/${wd}-${i}.png` });
      if (i < T.length - 1) await k.click('[data-a=toNext]');
    }
    await k.context().close();
  }
  // Was neu gemeldet wird, hat eine Seite in der Tour
  const n = JSON.parse(fs.readFileSync(path.join(__dirname, '../../docs/neu.json'), 'utf8')); if (n.tour !== undefined) A(T.some(x => x.id === n.tour), 'neu.json nennt eine unbekannte Tour-Seite');
  A.deepEqual(errs, []); await b.close(); console.log('Tour: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
