// Hinweis zur Gesundheit und Rechenwege: Wege dorthin, eigene Zahlen, Quellen, unter 18, Englisch.
// Braucht einen Server für docs/: python3 -m http.server 8098 -d docs
const { chromium } = require('./pw'), B = 'http://localhost:8098/';
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FEHLER', n); if (!c) process.exitCode = 1 };
(async () => {
  const br = await chromium.launch(), errs = [];
  const mk = async (me, w, sprache = 'de', breit = 390) => {
    const c = await br.newContext({ viewport: { width: breit, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', timezoneId: 'Europe/Berlin', locale: 'de-DE' }), p = await c.newPage();
    p.setDefaultTimeout(8000); p.on('pageerror', x => errs.push(x.message)); await p.clock.setFixedTime(new Date('2026-06-15T12:00:00+02:00')); await p.goto(B);
    await p.evaluate(([me, w, l]) => {
      const s = JSON.parse(window.__eisenExport()), t = Date.now(); Object.assign(s.me, me); s.body = [{ t, w }]; s.meas = [{ t, waist: 85, neck: 38 }]; s.diet = { on: true, kcal: 2000, ew: 100, alltag: 'sitz' };
      s.eaten = [{ id: 'a', d: '2026-06-15', m: 1, name: 'Brot', g: 100, kcal: 1900, ew: 100, kh: 200, fe: 50, ml: 0, por: 1 }]; s.updatedAt = t + 1e6;
      localStorage.setItem('eisen.sprache', l); localStorage.setItem('eisen.v1', JSON.stringify(s)); const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k !== 'eisen.v1') f.call(this, k, v) };
    }, [me, w, sprache]); await p.reload(); return p;
  };
  const M = { bday: '1996-01-01', sex: 'm', h: 180, aim: 'down' }, zu = p => p.evaluate(() => window.EISEN.A.rechnung()), blatt = p => p.innerText('#bd'), alles = p => p.evaluate(() => { document.querySelectorAll('#bd details').forEach(d => d.open = true); return document.querySelector('#bd').innerText });
  const p = await mk(M, 80);
  for (const [n, los] of [['Einstellungen', () => window.EISEN.go('settings')], ['Tagesziel', () => window.EISEN.go('diet')], ['Auswertung', () => window.EISEN.go('ftag')], ['Körper', () => { window.EISEN.UI.statTab = 'body'; window.EISEN.go('stats') }]]) {
    await p.evaluate(los); if (n === 'Tagesziel') await p.fill('#fK', '2345'); await p.locator('main [data-a=rechnung]').first().click(); ok('Weg über ' + n, /ersetzt keinen Arzt/.test(await blatt(p)));
    if (n === 'Tagesziel') { await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#bd [data-a=close]') && document.querySelector('#bd [data-a=close]').click()); await p.waitForTimeout(500); ok('Getipptes Ziel bleibt stehen', await p.inputValue('#fK') === '2345'); await p.fill('#fK', '2000') }
    await p.reload();
  }
  await p.click('.tabs [data-a=alles]'); await p.click('[data-a=alGo][data-n=Gesundheit]'); await p.waitForTimeout(500); ok('Weg über „Mehr“ mit zwei Tipps', /ersetzt keinen Arzt/.test(await blatt(p)));
  // 10 × 80 + 6,25 × 180 − 5 × 30 + 5 = 1.780, × 1,4 = 2.492, − 15 % = 2.118, auf 50 gerundet 2.100
  { const t = await blatt(p); ok('eigener Rechenweg stimmt', /1\.780 kcal/.test(t) && /1\.780 × 1,4\b/.test(t) && /2\.492 kcal/.test(t) && /2\.100 kcal/.test(t)); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/gesundheit.png' }) }
  { const t = await alles(p); ok('Formeln und Hinweise vollständig', ['kein Medizinprodukt', '0,19077', '0,35004', '1.200 kcal', '1,6 g je kg', '75 bis 105', 'Epley', '1,56-mal'].every(x => t.includes(x))); if (process.env.SHOTS) { await p.locator('#bd details').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.SHOTS + '/gesundheit-auf.png' }) } }
  const a = await p.$$eval('#bd a', l => l.map(x => [x.protocol, x.rel, x.target].join())); ok('Quellen sicher verlinkt', a.length === 15 && a.every(x => x === 'https:,noopener noreferrer,_blank'));
  const f = await mk({ ...M, sex: 'w', h: 150, bday: '1956-01-01' }, 45); await zu(f); ok('untere Grenze wird genannt', /untere Grenze/.test(await blatt(f)) && /1\.200 kcal/.test(await blatt(f)));
  const j = await mk({ ...M, bday: '2010-01-01' }, 60); await zu(j); ok('unter 18: Hinweis ohne eigene Rechnung', /ersetzt keinen Arzt/.test(await blatt(j)) && !/Dein Rechenweg/i.test(await blatt(j)));
  const l = await mk({ sex: '', bday: '' }, 80); await zu(l); ok('ohne Körperdaten: keine eigene Rechnung', !/Dein Rechenweg/i.test(await blatt(l)));
  const e = await mk(M, 80, 'en', 320); await zu(e); const t = await alles(e); ok('Englisch vollständig', /not a medical device/.test(t) && /1,780 × 1\.4\b/.test(t) && !/[äöüß]|\bund\b|\bkein/i.test(t)); ok('320 px ohne Überlauf', await e.evaluate(() => { const b = document.querySelector('#bd .sheet') || document.querySelector('#bd'); return b.scrollWidth <= 320 && [...b.querySelectorAll('p,.li,summary')].every(x => x.scrollWidth <= x.clientWidth + 1) }));
  if (process.env.SHOTS) await e.screenshot({ path: process.env.SHOTS + '/gesundheit-en.png' });
  ok('keine Fehler ' + errs.join(), !errs.length); await br.close();
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1) });
