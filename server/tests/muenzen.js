// Münzen für Ferritos Kleidung: je Level, rückwirkend, Kauf, schon Freigeschaltetes, mehrere Geräte, gelöschte Trainings, kaputte Angaben. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS, D = 864e5, MI = new Date('2027-03-10T18:00:00+01:00').getTime();
const wo = (i, tage) => ({ id: 'w' + i, planId: null, dayId: null, name: 'Training', planName: '', start: MI - tage * D, end: MI - tage * D + 36e5, prs: [], entries: [{ id: 'e' + i, exId: 'bank', repMin: 8, repMax: 12, rest: 90, note: '', sets: Array.from({ length: 16 }, () => ({ w: 40, r: 8, type: 'N', rpe: null, done: true })) }] });
const neu = n => Array.from({ length: n }, (_, i) => wo('n' + i, i * 2 + 1)).reverse(), alt = n => Array.from({ length: n }, (_, i) => wo('a' + i, 100 + i * 2)).reverse();
(async () => {
  const b = await chromium.launch(), errs = [];
  await Promise.all([390, 320].map(async width => {
    const c = await b.newContext({ viewport: { width, height: width === 390 ? 844 : 640 }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    await c.addInitScript(() => { const s = sessionStorage.getItem('stand'); if (s) { localStorage.setItem('eisen.v1', s); sessionStorage.removeItem('stand'); } });
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(MI); await p.goto(URL);
    const leer = await p.evaluate(() => JSON.parse(window.__eisenExport())); A.deepEqual(leer.kaeufe, []);
    const setz = async x => { await p.evaluate(s => sessionStorage.setItem('stand', JSON.stringify(s)), { ...leer, ...x, updatedAt: MI + 1e9 }); await p.reload(); await p.waitForSelector('.tabs'); };
    const da = () => p.evaluate(() => JSON.parse(window.__eisenExport())), geld = () => p.evaluate(() => window.EISEN.muenzen()), hat = k => p.evaluate(k => window.EISEN.kiloHat(k), k);
    const level = () => p.evaluate(() => { const g = window.EISEN.trainingPayload(1e6, new Set(['level'])).i.level; return g; });
    const zeug = async () => { await p.evaluate(() => window.EISEN.A.kiloSeh({ v: 'zeug' })); await p.waitForSelector('.kze'); }, tipp = v => p.click(`[data-a=kiloZeug][data-v=${v}]`);
    const passt = async n => { A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zu breit: ' + n); if (SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: `${SHOTS}/muenzen-${n}-${width}.png` }); } };
    // Ohne Training nichts, danach 100 je Level, auch für alle bisherigen
    A.equal(await geld(), 0); await setz({ workouts: neu(14) }); const g = await level(), voll = (g - 1) * 100; A(g > 15); A.equal(await geld(), voll);
    // Neue Trainings schalten keine Kleidung mehr frei. Zu teuer: nur anprobieren
    for (const k of ['stirnband', 'tank', 'krone']) A.equal(await hat(k), false, k);
    await zeug(); await tipp('krone'); A.match(await p.textContent('.kib'), new RegExp(`Für Krone fehlen dir noch ${3000 - voll} Münzen`)); A.equal(await p.locator('[data-a=kiloKauf]').count(), 0); await passt('fehlt');
    await p.evaluate(() => window.EISEN.A.kiloKauf({ v: 'krone' })); A.deepEqual((await da()).kaeufe, [], 'ohne genug Münzen kein Kauf'); await tipp('krone'); A.match(await p.textContent('.kib'), /Du hast/);
    // Kaufen: erst der Knopf zahlt, danach getragen, einmal bezahlt
    await tipp('cap'); A.equal(await geld(), voll); await p.click('[data-a=kiloStoff][data-v=rot]'); A.equal(await p.getAttribute('[data-a=kiloKauf]', 'aria-label'), 'Cap für 80 Münzen kaufen'); await passt('kaufen'); await p.click('[data-a=kiloKauf]');
    A.equal(await geld(), voll - 80); let s = await da(); A.deepEqual(s.kaeufe, [{ id: 'cap', p: 80, t: MI }]); A.deepEqual(s.settings.kilo.k, ['cap.rot']); await passt('gekauft');
    await tipp('cap'); await tipp('cap'); s = await da(); A.equal(s.kaeufe.length, 1); A.deepEqual(s.settings.kilo.k, ['cap.weiss']); A.equal(await geld(), voll - 80);
    await p.evaluate(() => window.EISEN.A.kiloKauf({ v: 'cap' })); A.equal((await da()).kaeufe.length, 1);
    await p.reload(); await p.waitForSelector('.tabs'); A.equal(await geld(), voll - 80, 'bleibt nach dem Neuladen');
    // Gesperrter Stoff an einem nicht gekauften Teil lässt sich nicht kaufen
    await zeug(); await tipp('hose'); await p.click('[data-a=kiloStoff][data-v=orange]'); A.match(await p.textContent('.kib'), /Stoff Orange bekommst du ab/); A.equal(await p.locator('[data-a=kiloKauf]').count(), 0); await p.evaluate(() => window.EISEN.A.kiloKauf({ v: 'hose' })); A.equal((await da()).kaeufe.length, 1);
    // Trainings gelöscht: Teil bleibt, nichts unter 0. Wieder da: gleicher Stand wie vorher, nichts doppelt
    const vor = await da(); await setz({ ...vor, workouts: [] }); A.equal(await geld(), 0); A.equal(await hat('cap'), true); await setz(vor); A.equal(await geld(), voll - 80);
    // Preise steigen: Wer ein Teil schon hat, zahlt nichts nach
    await setz({ workouts: neu(14), kaeufe: [{ id: 'krone', p: 1000, t: 1 }] }); A.equal(await hat('krone'), true); A.equal(await geld(), voll - 1000);
    // Vor den Münzen Freigeschaltetes bleibt und kostet nichts
    await setz({ workouts: alt(30), settings: { ...leer.settings, kilo: { f: 'blau', k: ['cap.rot', 'krone'] } } }); const ga = await level(); A(ga > 42 && ga < 95); A.equal(await geld(), (ga - 1) * 100);
    for (const [k, x] of [['stirnband', true], ['cap', true], ['hose', true], ['kopfhoerer', false], ['krone', false]]) A.equal(await hat(k), x, k);
    await zeug(); A.equal(await p.getAttribute('[data-v=cap]', 'aria-pressed'), 'true'); A.equal(await p.getAttribute('[data-v=krone]', 'aria-pressed'), 'false'); A.match(await p.textContent('[data-v=cap]'), /Gehört dir/); await passt('alt');
    // Zwei Geräte kaufen getrennt: beides bleibt, dasselbe Teil zählt einmal
    const zus = await p.evaluate(([a, b]) => { const E = window.EISEN; localStorage.setItem('eisen.v1', JSON.stringify(a)); window.dispatchEvent(new StorageEvent('storage', { key: 'eisen.v1', newValue: 'x' })); E.daten.abgleich(E.daten.lese(b), {}); return [JSON.parse(window.__eisenExport()).kaeufe.map(x => x.id).sort(), E.muenzen()]; },
      [{ ...leer, workouts: neu(14), updatedAt: MI + 2e9, kaeufe: [{ id: 'cap', p: 80, t: 1 }, { id: 'tank', p: 60, t: 2 }] }, { ...leer, workouts: neu(14), updatedAt: MI, kaeufe: [{ id: 'cap', p: 80, t: 3 }, { id: 'hose', p: 100, t: 4 }] }]);
    A.deepEqual(zus, [['cap', 'hose', 'tank'], Math.max(0, voll - 240)]);
    // Kaputte oder fremde Angaben: keine Münzen aus dem Nichts, unbekannte Teile bleiben stehen
    await setz({ workouts: neu(14), kaeufe: [{ id: 'cap', p: -500, t: 1 }, { id: 'cap', p: 80 }, { id: '<img src=x>', p: 1 }, { id: 'zukunft', p: 30, t: 1 }, 'x', null, { id: 'tank', p: 'viel' }] });
    A.deepEqual((await da()).kaeufe.map(x => [x.id, x.p]), [['cap', 0], ['zukunft', 30], ['tank', 0]]); A.equal(await geld(), voll - 30);
    for (const x of ['x', null, 5, {}]) { await setz({ kaeufe: x }); A.deepEqual((await da()).kaeufe, []); }
    // Freunde bekommen weder Käufe noch Münzen
    A.equal(/kaeufe|muenz/.test(JSON.stringify(await p.evaluate(() => window.EISEN.trainingPayload(1e6, new Set(['kilo', 'level', 'erfolge', 'train']))))), false);
    // Nach dem Training stehen die Münzen da
    await setz({}); await p.evaluate(() => { window.EISEN.tplPlan(0); const s = JSON.parse(window.__eisenExport()); window.EISEN.A.startDay({ p: s.plans[0].id, d: s.plans[0].days[0].id }); }); await p.fill('.win', '40'); await p.fill('.rin', '8'); await p.click('.fertig'); await p.click('.wtop [data-a=finish]'); await p.click('#bd .btn:not(.ghost)'); await p.waitForSelector('.hero.ende');
    A.match(await p.textContent('main'), /100 Münzen für Ferrito/); await passt('ende'); await p.click('.muj[data-v=zeug]'); await p.waitForSelector('.kze'); A.equal(await geld(), 100);
    await c.close(); console.log(`ok   ${width} px`);
  }));
  A.deepEqual(errs, []); await b.close(); console.log('OK');
})().catch(e => { console.error(process.env.SPUR ? e.stack : e.message); process.exit(1); });
