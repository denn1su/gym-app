// Minuten pro Satz und berechnete Trainingsdauer. Braucht einen Server für docs/: python3 -m http.server 8098 -d docs
const { chromium } = require('./pw'); const B = 'http://localhost:8098/';
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FEHLER', n); if (!c) process.exitCode = 1 };
(async () => {
  const br = await chromium.launch(), errs = [];
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', timezoneId: 'Europe/Berlin', locale: 'de-DE' }), p = await c.newPage();
  p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date('2026-12-23T12:00:00+01:00') });
  const S = () => p.evaluate(() => JSON.parse(window.__eisenExport()));
  const shot = async n => { if (process.env.SHOTS) { await p.clock.runFor(3000); await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }) } };
  // Alter Stand ohne die Einstellung: 10 Sätze, 90 s Pause, früher 25 Minuten, als Termin 30
  await p.route(B, r => r.fulfill({ contentType: 'text/html', body: '' }), { times: 1 }); await p.goto(B);
  await p.evaluate(() => {
    const it = (id, sets) => ({ id, exId: 'bank', sets, repMin: 6, repMax: 8, rest: 90, weight: null }), T = Date.now(), t = { name: 'Brust', planId: 'p', dayId: 'd', mit: [], c: 0 };
    localStorage.setItem('eisen.v1', JSON.stringify({ v: 1, updatedAt: 1, settings: { name: 'Test', rest: 90 }, exercises: [], workouts: [{ id: 'w', start: T - 864e5, end: T - 86e6, name: 'Brust', entries: [{ exId: 'bank', sets: [{ w: 60, r: 8, type: 'N', done: true }] }] }],
      current: { id: 'c', start: T - 6e5, name: 'Läuft', planId: 'p', dayId: 'd', entries: [{ id: 'e', exId: 'bank', repMin: 6, repMax: 8, rest: 90, note: '', sets: [{ w: 60, r: 8, type: 'N', done: true }, { w: 60, r: 8, type: 'N', done: false }] }] },
      plans: [{ id: 'p', name: 'Plan', days: [{ id: 'd', name: 'Brust', items: [it('a', 5), it('b', 5)] }] }], activePlanId: 'p',
      planned: [{ ...t, id: 'auto', t: T + 36e5, min: 30 }, { ...t, id: 'kal', t: T + 2 * 864e5, min: 30, kal: 1 }, { ...t, id: 'eigen', t: T + 3 * 864e5, min: 75 }, { ...t, id: 'vorbei', t: T - 864e5, min: 30 }] }));
  });
  await p.goto(B);
  const pl = async id => (await S()).planned.find(x => x.id === id);
  let s = await S();
  ok('Standard 5 Minuten, andere Einstellungen bleiben', s.settings.setMin === 5 && s.settings.name === 'Test' && s.settings.rest === 90);
  ok('Trainings und laufendes Training bleiben', s.workouts.length === 1 && s.current && s.current.entries[0].sets[0].done === true && s.current.entries[0].rest === 90);
  ok('berechneter Termin: 60 Minuten', (await pl('auto')).min === 60);
  ok('Termin im Kalender als geändert markiert', (await pl('kal')).min === 60 && (await pl('kal')).neu === true);
  ok('eigene und vergangene Dauer bleiben', (await pl('eigen')).min === 75 && (await pl('vorbei')).min === 30);
  await p.evaluate(() => { const E = JSON.parse(window.__eisenExport()); E.current = null; E.updatedAt = Date.now() + 1e6; localStorage.setItem('eisen.v1', JSON.stringify(E)); Storage.prototype.setItem = () => {}; }); await p.reload();
  ok('Start: 10 Sätze sind 50 Minuten', /etwa 50 Minuten/.test(await p.textContent('.hero'))); await shot('start');
  await p.click('.tabs .mitte');await p.click('#bd [data-v=tools]'); await p.click('[data-a=sub][data-v=settings]'); await shot('einstellungen');
  ok('Feld zeigt 5', await p.inputValue('input[aria-label="Minuten pro Satz"]') === '5');
  for (let i = 0; i < 4; i++) await p.click('[data-k=setMin] >> nth=0');
  ok('auf 3 gestellt', (await S()).settings.setMin === 3 && (await pl('auto')).min === 30 && (await pl('eigen')).min === 75);
  await p.click('[data-k=setMin] >> nth=1'); ok('halbe Minuten', await p.inputValue('input[aria-label="Minuten pro Satz"]') === '3,5');
  await p.reload(); ok('bleibt gespeichert', (await S()).settings.setMin === 3.5);
  await p.click('[data-a=tab][data-v=plans]'); await p.click('[data-a=editPlan]'); ok('Plan: ca. 35 Min.', /ca\. 35 Min\./.test(await p.textContent('main'))); await shot('plan');
  await p.click('[data-a=tab][data-v=history]'); await p.click('[data-a=tpDay][aria-label^="30."]'); ok('neuer Termin: 45 Minuten', await p.inputValue('#tpM') === '45');
  await p.selectOption('#tpM', '105'); await p.click('#tpOk'); await p.click('.sh-h .ib');
  const n = (await S()).planned.pop(); ok('selbst gewählt gilt', n.min === 105 && !n.minAuto);
  await p.setViewportSize({ width: 320, height: 640 }); await p.click('.tabs .mitte');await p.click('#bd [data-v=tools]'); await p.click('[data-a=sub][data-v=settings]'); ok('320 px ohne Überlauf', await p.evaluate(() => document.documentElement.scrollWidth <= 320));
  ok('keine Fehler ' + errs.join(), !errs.length); await br.close();
})();
