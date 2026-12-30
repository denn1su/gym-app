// Körperfett aus Bauch, Hals (und Hüfte) schätzen, Überschriften in Fenstern. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch(), T = (m, d) => new Date(2026, m - 1, d, 12).getTime();
  for (const width of [320, 390]) {
    const c = await b.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' }), p = await c.newPage(), errs = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(T(12, 24));
    const lade = async x => { await p.route(URL, r => r.fulfill({ contentType: 'text/html', body: '' }), { times: 1 }); await p.goto(URL); await p.evaluate(x => localStorage.setItem('eisen.v1', JSON.stringify({ v: 1, updatedAt: 1, workouts: [], body: [{ t: 1, w: 80 }], ...x })), x); await p.goto(URL); await p.click('.pb'); await p.click('main [data-a=sub][data-v=settings]'); await p.click('[data-a=sub][data-v=me]'); };
    const S = () => p.evaluate(() => JSON.parse(window.__eisenExport())), text = async s => (await p.textContent(s)).replace(/\s+/g, ' '), auf = () => p.click('[data-a=msOpen]'), zu = async () => { await p.evaluate(() => EISEN.closeSheet()); if (await p.locator('#askOk').count()) await p.click('#askOk'); A.equal(await p.locator('#bd').count(), 0); };
    const bild = async n => { A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf ' + n); if (process.env.SHOTS) { await p.waitForTimeout(2300); await p.screenshot({ path: `${process.env.SHOTS}/${n}-${width}.png` }); } };
    const me = { bday: '1996-01-01', sex: 'm', h: 171, aim: '' }, alt = [{ t: T(12, 1), fat: 18, waist: 87, chest: 110 }];

    // Mann: rechnet beim Tippen mit dem letzten Bauchumfang, der eigene Wert bleibt
    await lade({ me, meas: alt }); A.doesNotMatch(await text('main'), /geschätzt/); await auf();
    A.equal(await p.locator('#ms_hip').count(), 0); A.match(await text('#msFett'), /fehlt noch: Hals\.$/);
    for (const [n, v] of [['41', '16,8'], ['42', '16'], ['38', '19,2']]) { await p.fill('#ms_neck', n); A.match(await text('#msFett'), new RegExp(`geschätzt: ${v} %`)); }
    await bild('eintragen'); await p.click('[data-a=msSave]');
    let s = await S(); A.equal(s.meas.length, 2); A.equal(s.meas[1].neck, 38); A.equal(s.meas[1].fat, undefined); A.equal(s.meas[0].fat, 18);
    A.match(await text('main'), /Körperfett1\. Dezember18 %.*Körperfett, geschätzt.*19,2 %/); await p.locator('#meFett').scrollIntoViewIfNeeded(); await bild('daten');
    // Unsinniges wird nicht gespeichert
    await auf(); for (const n of ['5', '90', 'abc']) { await p.fill('#ms_neck', n); A.match(await text('#msFett'), /fehlt noch: Hals/); await p.click('[data-a=msSave]'); }
    await p.fill('#ms_neck', '60'); await p.fill('#ms_waist', '55'); A.match(await text('#msFett'), /passen nicht zusammen/); await p.click('[data-a=msSave]'); A.match(await text('.toast'), /Hals und Bauch/);
    A.deepEqual((await S()).meas, s.meas); await zu();
    // Geschlecht wechseln: Schätzung zieht sofort nach
    await p.click('[data-a=mePick][data-v=w]'); A.match(await text('#meFett'), /braucht die App noch: Hüfte/);

    // Frau mit Hüfte, Divers als Spanne
    await lade({ me: { ...me, sex: 'w', h: 165 }, meas: [] }); await auf(); await p.fill('#ms_waist', '72'); await p.fill('#ms_neck', '32'); await p.fill('#ms_hip', '98'); A.match(await text('#msFett'), /geschätzt: 27,4 %/); await zu();
    await p.click('[data-a=mePick][data-v=d]'); await auf(); await p.fill('#ms_waist', '72'); await p.fill('#ms_neck', '32'); await p.fill('#ms_hip', '98'); A.match(await text('#msFett'), /geschätzt: [\d,]+ bis 27,4 %/); await zu();

    // Angaben fehlen, unter 18
    await lade({ me: { ...me, sex: '', h: null }, meas: alt }); await auf(); await p.fill('#ms_neck', '38'); A.match(await text('#msFett'), /fehlt noch: Geschlecht und Größe\. Geschlecht und Größe trägst du/); await zu();
    await lade({ me: { ...me, bday: '2010-01-01' }, meas: [{ t: T(12, 1), waist: 80, neck: 36 }] }); A.doesNotMatch(await text('main'), /geschätzt/); await auf(); A.match(await text('#msFett'), /erst ab 18/); await zu();

    // Verlauf: Einordnung und Monatsvergleich. Freunde bekommen nichts davon.
    await lade({ me, meas: [{ t: T(11, 5), waist: 90, neck: 38 }, { t: T(12, 5), waist: 87, neck: 38 }], body: [{ t: T(11, 5), w: 81 }, { t: T(12, 5), w: 80 }] });
    await p.evaluate(() => { EISEN.UI.statTab = 'body'; EISEN.go('stats'); }); const t = await text('main'); A.match(t, /Körperfett, geschätzt−2,\d Punkte/); A.match(t, /Körperfett, geschätztAus Bauch, Hals und Größe.*19,2 %/); await bild('verlauf');
    A.doesNotMatch(await p.evaluate(() => JSON.stringify(EISEN.shareInfo())), /neck|hip|waist|fett|38|19[.,]2/i);

    // Überschriften: kein Wort wird getrennt, nur Überlanges ohne Leerzeichen
    for (const x of ['Messwerte eintragen', 'Eigenes Lebensmittel', 'Trainings zurückholen', 'Gemeinsam geplant', 'Benachrichtigungen']) {
      const r = await p.evaluate(x => { EISEN.sheet(x, ''); const h = document.querySelector('.sheet h3'), n = h.firstChild; let o = 0; return x.split(' ').map(w => { const g = document.createRange(); g.setStart(n, o); g.setEnd(n, o + w.length); o += w.length + 1; return g.getClientRects().length; }).concat(h.scrollWidth <= h.clientWidth); }, x);
      A(r.pop() === true && r.every(n => n === 1), `${x} bricht um bei ${width}: ${r}`);
    }
    await p.evaluate(() => EISEN.sheet('W'.repeat(60), '')); await bild('lang');
    A.deepEqual(errs, []); await c.close();
  }
  console.log('Körperfett: alles in Ordnung'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
