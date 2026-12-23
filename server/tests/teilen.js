// Einen einzelnen Trainingstag per Code teilen. Braucht einen Server für docs/: python3 -m http.server 8098 -d docs
const { chromium } = require('playwright'); const B = 'http://localhost:8098/';
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FEHLER', n); if (!c) process.exitCode = 1 };
(async () => {
  const br = await chromium.launch(), errs = [];
  const neu = async plans => {
    const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'de-DE' }), p = await c.newPage();
    p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    await p.route(B, r => r.fulfill({ contentType: 'text/html', body: '' }), { times: 1 }); await p.goto(B);
    await p.evaluate(plans => localStorage.setItem('eisen.v1', JSON.stringify({ v: 1, updatedAt: 1, settings: { name: 'Test', rest: 90 }, exercises: [{ id: 'c_1', name: 'Mein Rudern', muscle: 'Rücken', custom: true }], workouts: [], current: null, plans, activePlanId: plans[0] ? plans[0].id : null })), plans);
    await p.goto(B); return p;
  };
  const S = p => p.evaluate(() => JSON.parse(window.__eisenExport()));
  const shot = async (p, n) => { if (process.env.SHOTS) { await p.waitForTimeout(2500); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }) } };
  const it = (id, exId, weight) => ({ id, exId, sets: 4, repMin: 6, repMax: 10, rest: 120, weight });
  const a = await neu([{ id: 'p', name: 'Mein Plan', days: [
    { id: 'd1', name: 'Brust', items: [it('i1', 'bank', 80)] },
    { id: 'd2', name: 'Rücken', items: [it('i2', 'kh_rudern', 32.5), it('i3', 'c_1', 50)] },
    { id: 'd3', name: 'Tag 3', items: [it('i4', 'bank', 60)] },
    { id: 'd4', name: 'Leer', items: [] }] }]);
  const vorher = JSON.stringify((await S(a)).plans);
  await a.click('[data-a=tab][data-v=plans]'); await a.click('[data-a=editPlan]');
  const code = async i => { await a.click(`[data-a=dayTab][data-v="${i}"]`); await a.click('[data-a=shareDay]'); await shot(a, 'teilen' + i); await a.click('.menu [data-a=sharePlan]'); const c = await a.inputValue('#shc'); await shot(a, 'code' + i); await a.click('.sh-h .ib'); return c };
  await a.click('[data-a=dayTab][data-v="1"]'); await shot(a, 'tag');
  const c1 = await code(1), c2 = await code(2);
  await a.click('[data-a=dayTab][data-v="3"]'); ok('leerer Tag lässt sich nicht teilen', await a.locator('[data-a=shareDay]').count() === 0);
  ok('eigener Plan bleibt gleich', JSON.stringify((await S(a)).plans) === vorher);

  const b = await neu([]);
  const rein = async c => { await b.click('[data-a=tab][data-v=plans]'); await b.click('[data-a=importPlan]'); await b.fill('#imc', c); await b.click('#imok'); await b.waitForSelector('[data-a=dayTab]') };
  await rein(`Mein Training „Rücken“ für EISEN:\n\n${c1}`); await shot(b, 'empfangen');
  let s = await S(b), q = s.plans[0];
  ok('nur ein Plan mit nur diesem Tag', s.plans.length === 1 && q.name === 'Rücken' && q.days.length === 1 && q.days[0].name === 'Rücken');
  ok('Sätze, Wiederholungen, Pause und Gewicht stimmen', q.days[0].items.length === 2 && q.days[0].items[0].exId === 'kh_rudern' && q.days[0].items.every(i => i.sets === 4 && i.repMin === 6 && i.repMax === 10 && i.rest === 120) && q.days[0].items[0].weight === 32.5);
  ok('eigene Übung kommt mit', s.exercises.some(e => e.id === q.days[0].items[1].exId && e.name === 'Mein Rudern'));
  await b.click('[data-a=back]'); await b.click('[data-a=addMenu]').catch(() => {});
  await b.click('.menu [data-a=importPlan]'); await b.fill('#imc', c2); await b.click('#imok'); await b.waitForTimeout(500);
  s = await S(b); ok('„Tag 3“ heißt nach dem Muskel', s.plans.length === 2 && /Brust/.test(s.plans[1].name));
  await a.setViewportSize({ width: 320, height: 640 }); await a.click('[data-a=dayTab][data-v="1"]'); ok('320 px ohne Überlauf', await a.evaluate(() => document.documentElement.scrollWidth <= 320));
  ok('keine Skriptfehler', !errs.length); if (errs.length) console.log(errs);
  await br.close();
})();
