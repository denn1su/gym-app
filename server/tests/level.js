// Level: Punkte und Obergrenzen, Aufstieg nach dem Training, Startseite, Profil, Freigabe, manipulierte Angaben. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), D = 864e5, MI = new Date('2026-12-23T18:00:00+01:00').getTime();
  let nr = 0;
  const wo = (tage, saetze, prs = 0, art = 'N') => ({ id: 'w' + ++nr, planId: null, dayId: null, name: 'Push', planName: '', start: MI - tage * D, end: MI - tage * D + 36e5, prs: Array.from({ length: prs }, () => ({ exId: 'bank', kind: 'Gewicht', v: 60, txt: '60 kg' })), entries: [{ id: 'e' + nr, exId: 'bank', repMin: 8, repMax: 12, rest: 90, note: '', sets: Array.from({ length: saetze }, () => ({ w: 60, r: 10, type: art, rpe: null, done: true })) }] });
  for (const width of [390, 320]) {
    const c = await b.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    await c.addInitScript(() => { const s = sessionStorage.getItem('stand'); if (s) { localStorage.setItem('eisen.v1', s); sessionStorage.removeItem('stand'); } });
    const p = await c.newPage(), errs = []; p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(MI);
    await p.goto(URL); const leer = await p.evaluate(() => JSON.parse(window.__eisenExport()));
    const setz = async x => { await p.evaluate(s => sessionStorage.setItem('stand', JSON.stringify(s)), { ...leer, ...x, updatedAt: MI + 1e9 }); await p.reload(); await p.waitForSelector('.tabs'); };
    const text = async () => (await p.textContent('main')).replace(/\s+/g, ' ');
    const passt = async n => { A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zu breit: ' + n); if (SHOTS) { await p.waitForTimeout(1400); await p.screenshot({ path: `${SHOTS}/level-${n}-${width}.png`, fullPage: true }); } };
    const stand = async l => { await setz({ workouts: l }); await p.evaluate(() => window.EISEN.A.level()); return (await text()).match(/Level (\d+)\D.*?Noch (\d+) Punkte? bis Level (\d+)/).slice(1).map(Number); };
    // Ohne Plan und Training stört nichts
    A.equal(await p.locator('.lvz').count(), 0);
    A.deepEqual(await stand([]), [1, 100, 2]);
    A.deepEqual(await stand([wo(0, 4)]), [2, 130, 3]);                                  // 100 + 20 = 120
    A.deepEqual(await stand([wo(0, 4, 1)]), [2, 105, 3]);                               // und ein Rekord
    A.deepEqual(await stand([wo(0, 5, 0, 'W')]), [1, 100, 2], 'nur Aufwärmen zählt nicht');
    A.deepEqual(await stand([wo(0, 90, 20)]), [3, 75, 4], 'Obergrenze am Tag');         // 100 + 150 + 125 = 375
    A.deepEqual(await stand([wo(0, 45, 9), wo(0, 45, 9)]), [3, 75, 4], 'zweimal am Tag bringt nicht mehr');
    A.deepEqual(await stand([wo(7, 4), wo(0, 4)]), [3, 160, 4], 'zwei Wochen in Folge'); // 240 + 50
    A.deepEqual(await stand([wo(14, 4), wo(0, 4)]), [2, 10, 3], 'Lücke kostet nichts, bringt nichts');
    // Sommerzeit: Wochen in Folge über die Umstellung hinweg
    const som = [0, 7].map(d => { const w = wo(0, 4); w.start = new Date('2026-03-25T18:00:00+01:00').getTime() + d * D; w.end = w.start + 36e5; return w; });
    A.deepEqual(await stand(som), [3, 160, 4]);
    // Viel Verlauf: Rang, Startseite, Profil
    const viel = Array.from({ length: 60 }, (_, i) => wo(i * 2 + 1, 16, i % 3 ? 0 : 1)).reverse(), s = await stand(viel); A(s[0] > 15 && s[0] < 30, 'Level ' + s[0]);
    A.equal(await p.locator('.rang').count(), 7); A.equal(await p.locator('.rang.jetzt').count(), 1); await passt('seite');
    await p.click('[data-a=back]'); await p.click('.lvz'); A.equal(await p.textContent('.top h1'), 'Level'); await p.click('[data-a=back]'); await passt('start');
    await p.click('[data-a=tab][data-v=tools]'); A.match(await text(), new RegExp(`Level[^ ]+, noch ${s[1]} Punkte bis Level ${s[2]}${s[0]}`)); await passt('profil');
    await p.click('.pz[data-a=level]'); await p.click('[data-a=back]'); A.equal(await p.evaluate(() => window.EISEN.UI.r), 'tools');
    // Der längste Rang steht neben dem Level in einer Zeile
    A.equal((await stand(viel.slice(-25)))[0] >= 10, true); A.match(await text(), /Schmiedeeisen/); A(await p.evaluate(() => { const [a, b] = document.querySelectorAll('.lvk .d'); return a.offsetHeight < 60 && b.offsetHeight < 40 && a.offsetTop + a.offsetHeight > b.offsetTop; })); await passt('lang');
    // Training beenden: Punkte, Aufstieg und Rang
    const trainiere = async () => { await p.evaluate(() => { window.EISEN.tplPlan(0); const s = JSON.parse(window.__eisenExport()); window.EISEN.A.startDay({ p: s.plans[0].id, d: s.plans[0].days[0].id }); }); await p.fill('.win', '40'); await p.fill('.rin', '8'); await p.click('.fertig'); await p.click('.wtop [data-a=finish]'); await p.click('#bd .btn:not(.ghost)'); await p.waitForSelector('.hero.ende'); return text(); };
    await setz({}); A.match(await trainiere(), /Level 2 erreicht\+105 Punkte ?Noch 145 Punkte bis Level 3/); await passt('aufstieg');
    await setz({ workouts: [wo(1, 4)] }); let t = await trainiere(); A.match(t, /Level 2\+105 Punkte ?Noch 25 Punkte bis Level 3/); A.doesNotMatch(t, /erreicht/); await passt('plus');
    await setz({ workouts: [wo(3, 20), wo(2, 20), wo(1, 6)] }); A.match(await trainiere(), /Level 4\+105/);
    await setz({ workouts: [wo(3, 20), wo(2, 20), wo(1, 20)] }); A.match(await trainiere(), /Level 5 erreicht\+105 Punkte ?Neuer Rang: Gusseisen\. Noch/); await passt('rang');
    // Freunde: nur mit eigener Freigabe, und nur die Zahl
    const teil = has => p.evaluate(h => window.EISEN.trainingPayload(1e6, new Set(h)), has);
    A.deepEqual((await teil(['level'])).i, { level: 5 }); A.equal(JSON.stringify(await teil(['level'])).includes('"w"'), false);
    for (const h of [[], ['erfolge', 'train', 'plan', 'termine', 'age', 'h', 'kg']]) A.equal('level' in (await teil(h)).i, false);
    A.deepEqual(await p.evaluate(() => window.EISEN.shareOnly({ v: 1, x: [], i: { level: 5, age: 30 } }, new Set(['age'])).i), { age: 30 }, 'zurückgenommen heißt gelöscht');
    const lies = v => p.evaluate(v => { const t = window.EISEN.readTraining({ v: 1, i: { level: v } }); return [t.i.level, window.EISEN.freundKopf(t)]; }, v);
    A.match((await lies(12))[1], /Schmiedeeisen.*12/);
    for (const v of ['<img src=x>', -3, 0, null, {}, [7], 1e300, '9']) { const [n, h] = await lies(v); A(n === 0 || (Number.isInteger(n) && n >= 1 && n <= 999), String(v)); A.doesNotMatch(h, /<img|undefined|NaN/); }
    A.deepEqual(errs, []); await c.close();
  }
  await b.close(); console.log('Level: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
