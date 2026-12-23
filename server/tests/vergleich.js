// Vergleich mit dem letzten Mal am Ende des Trainings und im Verlauf. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('playwright');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch();
  for (const width of [320, 390]) {
    const c = await b.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    const p = await c.newPage(), errs = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    const S = () => p.evaluate(() => JSON.parse(window.__eisenExport()));
    const act = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]);
    const shot = async n => { if (process.env.SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.SHOTS}/${n}-${width}.png`, fullPage: true }); } };
    const set = async s => { await p.evaluate(s => { localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, { ...s, updatedAt: Date.now() + 1e6 }); await p.reload(); };
    // Ein Satz ist eine Liste [kg, Wdh., kg, Wdh., ...], alles ab dem zweiten Paar gehört zum selben Satz
    const satz = l => ({ w: l[0], r: l[1], type: l[9] || 'N', rpe: null, done: true, ...(l.length > 2 ? { drops: l.slice(2).reduce((a, x, i, q) => i % 2 ? a : [...a, { w: x, r: q[i + 1] }], []) } : {}) });
    const en = (exId, sets, x = {}) => ({ id: exId + Math.random(), itemId: null, exId, repMin: 8, repMax: 12, rest: 90, note: '', sets: sets.map(satz), ...x });
    const wo = (id, t, day, entries, planId = 'p') => ({ id, planId, dayId: day, name: 'Tag ' + day, planName: 'P', start: t, end: t + 36e5, entries, prs: [] });
    const T = Date.now(), D = 864e5;

    await p.goto(URL); await act('useTpl', { v: 0 });
    // Erstes Training: noch kein Vergleich, nur der Hinweis. Zweites: beendet über die App selbst.
    const tag = (await S()).plans[0], run = async wdh => {
      await act('startDay', { p: tag.id, d: tag.days[0].id }); await p.waitForSelector('main.tr');
      await p.fill('input.win', '60'); await p.locator('input.win').blur(); await p.fill('input.rin', String(wdh)); await p.locator('input.rin').blur();
      await p.click('.btn.pri[data-a=done]'); await act('finish'); await p.click('#askOk'); await p.waitForSelector('.hero.ende');
    };
    await run(8); A.match(await p.textContent('#app'), /Beim nächsten Mal siehst du hier/); A.equal(await p.locator('.li.vs').count(), 0);
    await run(9); A.match(await p.textContent('.li.vs'), /Stärker.*60 kg × 8.*60 kg × 9.*\+1 Wdh\./);
    await run(7); A.match(await p.textContent('.li.vs'), /Schwächer.*−2 Wdh\./);
    await run(7); A.match(await p.textContent('.li.vs'), /Gleich/);

    // Alle Fälle auf einmal, "heute" ist das letzte Training
    const s = await S(), faelle = [
      ['bank', [[60, 12], [60, 12]], [[62.5, 9], [62.5, 8]], /Stärker.*\+2,5 kg, −3 Wdh\./],            // mehr Gewicht im Zielbereich
      ['squat', [[100, 8], [100, 8]], [[100, 8], [100, 6]], /Schwächer.*insgesamt −2 Wdh\./],           // bester Satz gleich, danach weniger
      ['sd_kh', [[20, 10]], [[20, 10, 12, 8]], /Stärker.*insgesamt \+96 kg bewegt/],                     // zweites Gewicht im selben Satz
      ['rdl', [[80, 6, 50, 10]], [[80, 6, 50, 10]], /Gleich/],
      ['seitheben', [[10, 12], [10, 12], [10, 12]], [[10, 12], [10, 12]], /Gleich.*1 Satz weniger/],     // weniger Sätze ist nicht schwächer
      ['klimmzug', [[0, 8]], [[0, 10]], /Stärker.*8 Wdh\..*10 Wdh\..*\+2 Wdh\./],                        // ohne Zusatzgewicht
      ['frontsquat', [[80, 8]], [[85, 3]], /Schwächer/],                                                  // schwerer, aber weit unter dem Ziel
      ['curl_kh', [[12, 10]], [[12, 10], [14, 8]], /Stärker.*1 Satz mehr/],
      ['tri_kabel', null, [[30, 10]], /Neu.*Zum ersten Mal/],
    ];
    const alt = faelle.filter(f => f[1]).map(f => en(f[0], f[1])), neu = faelle.map(f => en(f[0], f[2]));
    // Aufwärmsätze zählen nicht, und eine Übung aus einem anderen Tag wird dort verglichen
    neu[3].sets.unshift({ w: 200, r: 10, type: 'W', done: true });
    neu.push(en('hipthrust', [[100, 8]]));
    s.workouts = [wo('a', T - 9 * D, 'A', alt), wo('x', T - 5 * D, 'B', [en('hipthrust', [[90, 8]]), en('bank', [[200, 12]])]), wo('b', T - D, 'A', neu)];
    s.body = []; await set(s);
    const zeige = async (id, r) => { await p.evaluate(([id, r]) => { EISEN.UI.sum = EISEN.UI.histId = id; EISEN.go(r); }, [id, r]); };
    for (const r of ['summary', 'hdetail']) {
      await zeige('b', r); const z = await p.locator('.li.vs').allTextContents();
      faelle.forEach((f, i) => A.match(z[i], f[3], f[0]));
      A.match(z[9], /Stärker.*\+10 kg, zuletzt am/); A.match(await p.textContent('.urteil'), /Stärker5 stärker, 2 gleich, 2 schwächer/);
      A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      A.match(await p.textContent('#app'), /Bewegt\s*Letztes Mal/); await shot('vergleich-' + r);
    }
    // Das erste Training im Verlauf vergleicht nicht mit späteren
    await zeige('a', 'hdetail'); A.equal(await p.locator('.li.vs').count(), 0);

    // Im laufenden Training: Unterschied bei jedem erledigten Satz, bei offenen nicht
    const t = await S(), it = t.plans[0].days[0].items[0], ex = it.exId, d0 = t.plans[0].days[0].id;
    const letzt = en(ex, [[60, 10], [60, 10], [60, 10, 40, 8], [60, 10, 40, 8], [60, 10]], { itemId: it.id, repMin: it.repMin, repMax: it.repMax });
    letzt.next = JSON.parse(JSON.stringify(letzt.sets)); letzt.next[4].done = false; letzt.sets.pop();
    t.workouts = [wo('l', T - D, d0, [letzt], t.plans[0].id)];
    const heute = en(ex, [[62.5, 9], [60, 10], [60, 10, 45, 8], [60, 10], [60, 10], [60, 10]], { itemId: it.id, repMin: it.repMin, repMax: it.repMax });
    heute.sets.push({ w: 70, r: null, type: 'N', done: false });
    t.current = { id: 'c', planId: t.plans[0].id, dayId: d0, name: 'Tag 1', planName: 'P', start: T, entries: [heute] };
    // set() hat das Speichern in dieser Seite abgeschaltet, nach dem Neuladen geht es wieder
    await set(t); await act('resume'); await p.waitForSelector('main.tr');
    const df = () => p.evaluate(() => [...document.querySelectorAll('.set')].map(x => [...x.querySelectorAll('.df')].map(y => y.textContent).join(' | ')));
    const soll = ['+2,5 kg, −1 Wdh.', 'gleich', 'gleich | +5 kg', 'ohne 40 × 8', 'Satz mehr', 'Satz mehr', ''];
    A.deepEqual(await df(), soll);
    A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.set .df,.set .mt')].every(e => e.scrollWidth <= e.parentElement.clientWidth + 1 || e.getBoundingClientRect().right <= e.closest('.set').getBoundingClientRect().right - 20)));
    await shot('saetze-diff');
    // Offener Satz bekommt den Unterschied beim Abhaken und beim Ändern danach
    await p.fill('input.rin', '11'); await p.locator('input.rin').blur(); await p.click('.btn.pri[data-a=done]'); A.equal((await df())[6], 'Satz mehr');
    await act('pick', { s: 0 }); await p.click('[data-a=rStep][data-v="1"]'); A.equal((await df())[0], '+2,5 kg');
    A.deepEqual(errs, []); await c.close();
  }
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
