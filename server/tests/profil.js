// Profil-Seite: Woche, Rekord, letztes Training, stärkste Übungen, Gewicht. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('playwright');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch(), D = 864e5, MI = new Date('2026-12-23T21:00:00+01:00').getTime();
  const wo = (tage, kg, prs = [], exId = 'bank') => ({ id: 'w' + tage, planId: 'p', dayId: 'd', name: 'Push', planName: 'P', start: MI - tage * D, end: MI - tage * D + 36e5, prs, entries: [{ id: 'e' + tage, exId, repMin: 8, repMax: 12, rest: 90, note: '', sets: [{ w: kg, r: 10, type: 'N', rpe: null, done: true }] }] });
  for (const width of [320, 390]) {
    const c = await b.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    const p = await c.newPage(), errs = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(MI);
    await p.goto(URL); const leer = await p.evaluate(() => JSON.parse(window.__eisenExport()));
    const zeige = async (x, t = MI) => {
      await p.clock.setFixedTime(t);
      await p.evaluate(s => { localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, { ...leer, ...x, updatedAt: MI + 1e9 });
      await p.reload(); await p.click('[data-a=tab][data-v=tools]');
      A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf');
      return (await p.textContent('main')).replace(/\s+/g, ' ');
    };
    A.match(await zeige({}), /Nach deinem ersten Training/); A.equal(await p.locator('.wochen').count(), 0);
    // Verglichen wird mit demselben Stand der Vorwoche: Das Training vom letzten Freitag (vor 5 Tagen) zählt noch nicht.
    const ws = [wo(40, 80), wo(8, 90), wo(5, 95), wo(1, 100, [{ exId: 'bank', kind: 'Gewicht', v: 100, txt: '100 kg' }])], body = [{ t: MI - 30 * D, w: 84 }, { t: MI - D, w: 82.5 }];
    let t = await zeige({ workouts: ws, body });
    A.match(t, /Diese Woche1\.000 kg100 kg mehr als letzte Woche um diese Zeit/); A.match(t, /1Training1Rekord/);
    A.match(t, /Neuester RekordGestern/); A.match(t, /Letztes Mal950 kgBewegt1\.000 kg/); A.match(t, /1 stärker/);
    A.match(t, /80 kg × 10 → 100 kg × 10\+25 %/); A.match(t, /82,5 kg−1,5 kg/);
    // Die blaue Fläche reicht bis zur Leiste unten
    A(await p.evaluate(() => Math.abs(document.querySelector('.hero').getBoundingClientRect().bottom - document.querySelector('.tabs').getBoundingClientRect().top) < 2));
    for (const v of ['me', 'account', 'plates', 'orm', 'timer', 'settings', 'backup']) A(await p.locator(`main [data-a=sub][data-v=${v}]`).count(), v);
    await p.click('.rek'); A.equal(await p.inputValue('#stSel'), 'bank');
    // Montag ohne Training: die letzte Woche steht vorn
    t = await zeige({ workouts: ws, body }, MI + 5 * D); A.match(t, /Letzte Woche1\.000 kg850 kg weniger als in der Woche davor/);
    // Nur Körpergewicht: Sätze statt Kilo
    t = await zeige({ workouts: [wo(8, 0, [], 'klimmzug'), wo(1, 0, [], 'klimmzug')], body: [] }); A.match(t, /Diese Woche1 SatzGenauso viel wie letzte Woche/);
    A.deepEqual(errs, []); await c.close();
  }
  console.log('OK'); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
