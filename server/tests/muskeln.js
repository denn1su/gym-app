// Kilos Muskeln: Stufen aus Sätzen und Level, Seite, Bild aus Teilen, nach dem Training, ohne Netz, „Bewegung reduzieren“. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS, D = 864e5, MI = new Date('2026-12-23T18:00:00+01:00').getTime();
let nr = 0;
const satz = (n, type = 'N', done = true) => Array.from({ length: n }, () => ({ w: 40, r: 8, type, rpe: null, done }));
const wo = (tage, ...e) => ({ id: 'w' + ++nr, planId: null, dayId: null, name: 'Training', planName: '', start: MI - tage * D, end: MI - tage * D + 36e5, prs: [], entries: e.map(([exId, sets], i) => ({ id: 'e' + nr + i, exId, repMin: 8, repMax: 12, rest: 90, note: '', sets })) });
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const width of [390, 320]) for (const ruhig of width === 390 ? [false, true] : [false]) {
    const c = await b.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin', reducedMotion: ruhig ? 'reduce' : 'no-preference' });
    await c.addInitScript(() => { const s = sessionStorage.getItem('stand'); if (s) { localStorage.setItem('eisen.v1', s); sessionStorage.removeItem('stand'); } });
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(MI);
    await p.goto(URL); const leer = await p.evaluate(() => JSON.parse(window.__eisenExport()));
    const setz = async l => { await p.evaluate(s => sessionStorage.setItem('stand', JSON.stringify(s)), { ...leer, workouts: l, updatedAt: MI + 1e9 }); await p.reload(); await p.waitForSelector('.tabs'); };
    const st = async l => { await setz(l); return p.evaluate(() => { const m = window.EISEN.muskeln(); return [m.st.join(''), window.EISEN.muskelZiel(m)]; }); };
    const ID = { Brust: 'bank', Quads: 'squat', Bizeps: 'curl_kh', Trizeps: 'tri_kabel' };
    const da = k => p.waitForFunction(k => { const c = document.querySelector('canvas.mu'); return c && (c.dataset.da || '').startsWith(k); }, k);
    const shot = async (n, full) => { A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zu breit: ' + n); if (SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${SHOTS}/muskeln-${n}-${width}${ruhig ? '-ruhig' : ''}.png`, fullPage: !!full }); } };
    // Regeln: nur fertige Arbeitssätze, Arme und Beine zusammengezählt, das Level begrenzt
    A.deepEqual(await st([]), ['000000', 'Trainier los, dann wächst er mit.']);
    A.deepEqual(await st([wo(0, [ID.Brust, satz(9)], [ID.Quads, satz(3)])]), ['000000', 'Als Nächstes Brust: noch 1 Satz']);
    A.equal((await st([wo(0, [ID.Brust, [...satz(9), ...satz(5, 'W'), ...satz(5, 'N', false)]])]))[0], '000000');
    A.equal((await st([wo(0, [ID.Bizeps, satz(5)], [ID.Trizeps, satz(5)], [ID.Brust, satz(10)])]))[0], '100100');
    A.deepEqual(await st([wo(0, [ID.Brust, satz(300)])]).then(x => x[0]), '100000', 'ohne Level nicht mehr als eine Stufe voraus');
    A.match((await st([wo(0, ...Object.values(ID).map(i => [i, satz(300)]))]))[1], /Als Nächstes Rücken: noch 10 Sätze/);
    const viel = n => Array.from({ length: n }, (_, i) => wo(i * 2 + 1, [ID.Brust, satz(8)], [ID.Quads, satz(5)], [ID.Bizeps, satz(3)])).reverse();
    const s = (await st(viel(30)))[0]; A(s[0] >= s[5] && s[5] > '0' && s[1] === '0', s);
    // Auch wer nur eine Gruppe trainiert, bleibt mit hohem Level nicht dünn
    const hoch = await st(viel(330)); A.equal(hoch[0][0], '5'); A(+hoch[0][1] >= 1, hoch[0]);
    // Seite: erreichbar mit zwei Tipps, Bild fertig, Balken passen zu den Stufen
    const mein = (await st(viel(30)))[0];
    await p.click('.tabs [data-a=alles]'); await p.locator('#bd [data-a=alGo]').filter({ hasText: 'Dein Kilo' }).click(); await da(mein);
    A(await p.evaluate(() => { const r = document.querySelector('#meinKilo').getBoundingClientRect(); return r.top >= 0 && r.top < 200; }), 'Dein Kilo steht nicht oben');
    A.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.muk .mbar')].map(x => x.querySelectorAll('.on').length).join('')), mein);
    A(await p.evaluate(() => { const c = document.querySelector('canvas.mu'), d = c.getContext('2d').getImageData(0, 0, 480, 480).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 200; return n / 480 / 480; }) > .3, 'Bild leer'); await shot('seite');
    // Jede Mischung ist innen deckend: keine Löcher und keine dunklen Ränder, wo Gruppen aneinanderstoßen
    const loch = await p.evaluate(async () => { const zu = []; for (const k of ['000000', '555555', '505050', '050505', '500005', '005500', '123450']) { const f = await window.EISEN.muFigur(k + '||'); for (const i of [0, 7]) { const d = f(i).getContext('2d').getImageData(0, 0, 480, 480).data; for (let y = 240; y < 430; y += 4) { const a = d[(y * 480 + 240) * 4 + 3]; if (a < 235) zu.push([k, i, y, a].join()); } } } return zu; });
    A.deepEqual(loch, []);
    if (SHOTS && width === 390 && !ruhig) { await p.evaluate(async () => { const d = document.createElement('div'); d.id = 'alle'; d.style.cssText = 'position:absolute;inset:0;z-index:99;background:#17191D;width:1200px;display:flex;flex-wrap:wrap'; for (const k of ['000000', '111111', '222222', '333333', '444444', '555555', '500000', '050000', '005000', '000500', '000050', '000005', '421310', '304120', '141403', '550500', '005050', '312445']) { const c = document.createElement('canvas'); c.width = c.height = 480; c.style.width = '200px'; c.getContext('2d').drawImage((await window.EISEN.muFigur(k + '||'))(5), 0, 0); d.append(c); } document.body.append(d); scrollTo(0, 0); }); await p.setViewportSize({ width: 1200, height: 620 }); await p.screenshot({ path: SHOTS + '/muskeln-alle.png' }); await p.setViewportSize({ width, height: 844 }); await p.evaluate(() => document.querySelector('#alle').remove()); }
    // Nach dem Training: erst der Stand davor, dann der neue, mit einem Satz dazu
    const trainiere = async () => {
      await p.evaluate(() => { window.EISEN.tplPlan(0); const s = JSON.parse(window.__eisenExport()); window.EISEN.A.startDay({ p: s.plans[0].id, d: s.plans[0].days[0].id }); });
      await p.fill('.win', '40'); await p.fill('.rin', '8'); await p.click('.fertig'); await p.click('.wtop [data-a=finish]'); await p.click('#bd .btn:not(.ghost)'); await p.waitForSelector('.hero.ende');
    };
    await setz([wo(3, [ID.Brust, satz(9)])]); await trainiere(); await da('100000'); A.match(await p.textContent('.ende'), /Kilo hat zugelegt: Brust/); await shot('ende', true);
    await p.click('[data-a=kiloSeh]'); await p.waitForFunction(() => window.EISEN.UI.r === 'level');
    // Wer noch keine Muskeln hat, bekommt den Jubel
    await setz([]); await trainiere(); A.equal(await p.locator('.ende canvas').count(), 0); A.equal(await p.locator('.ek img.kilo').count(), 1);
    // Fehlen die Bilder, kommt der normale Kilo
    await c.route('**/kilo/figur/**', r => r.abort()); await setz(viel(30)); await p.evaluate(() => window.EISEN.A.kiloSeh()); await p.waitForSelector('.muk img.kilo'); A.equal(await p.locator('canvas').count(), 0);
    await c.close(); console.log(`ok   ${width} px${ruhig ? ', ohne Bewegung' : ''}`);
  }
  A.deepEqual(errs, []); await b.close(); console.log('OK');
})().catch(e => { console.error(process.env.SPUR ? e.stack : e.message); process.exit(1); });
