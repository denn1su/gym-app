// Cardio von Hand: eintragen, schätzen, ändern, löschen, Kalender, Level, Rückblick, Freigaben, manipulierte Angaben. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw'), A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS, JETZT = new Date('2026-12-23T18:00:00+01:00').getTime(), D = 864e5;
(async () => {
  const b = await chromium.launch();
  await Promise.all([[390, 844, 'de-DE'], [320, 568, 'de-DE'], [390, 844, 'en-GB']].map(async ([width, height, locale]) => {
    const c = await b.newContext({ viewport: { width, height }, serviceWorkers: 'block', locale, timezoneId: 'Europe/Berlin', hasTouch: true, reducedMotion: 'reduce', deviceScaleFactor: 1 }), de = locale === 'de-DE';
    if (!de) await c.addInitScript(() => localStorage.setItem('eisen.sprache', 'en'));
    await c.addInitScript(() => { const s = sessionStorage.getItem('stand'); if (s) { localStorage.setItem('eisen.v1', s); sessionStorage.removeItem('stand'); } });
    const p = await c.newPage(), errs = []; p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(JETZT); await p.goto(URL);
    const S = () => p.evaluate(() => JSON.parse(__eisenExport())), wo = () => p.evaluate(() => EISEN.UI.r), text = async () => (await p.textContent('main')).replace(/\s+/g, ' ');
    const setz = async x => { await p.evaluate(s => sessionStorage.setItem('stand', JSON.stringify(s)), { ...leer, ...x, updatedAt: JETZT + 1e9 }); await p.reload(); await p.waitForSelector('.tabs'); };
    const passt = async n => { A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && (!document.querySelector('.sheet') || document.querySelector('.sheet').scrollWidth <= innerWidth)), 'zu breit: ' + n); if (SHOTS) { await p.waitForTimeout(900); await p.screenshot({ path: `${SHOTS}/cardio-${n}-${width}-${locale.slice(0, 2)}.png`, fullPage: !/fenster/.test(n) }); } };
    const meldung = t => p.waitForSelector(`.toast:has-text("${t}")`), f = n => p.locator(`main [name=${n}]`), ok = () => p.click('main [data-a=caOk]');
    await p.evaluate(() => EISEN.A.useTpl({ v: 0 })); const leer = await S(); A.deepEqual(leer.cardio, []);
    await p.evaluate(() => EISEN.go('home')); // Zwei Tipps von der Startseite, ohne Gewicht keine Schätzung
    await p.click('.tabs [data-a=alles]'); await p.click(`#bd [data-n="${de ? 'Cardio eintragen' : 'Log cardio'}"]`); await p.waitForFunction(() => EISEN.UI.r === 'cardio'); await f('min').fill('30'); A.equal(await f('kcal').getAttribute('placeholder'), '–'); await passt('leer');
    if (!de) { await ok(); await meldung('Level 2 reached'); await p.evaluate(() => { EISEN.UI.mon = 0; EISEN.go('history'); }); await passt('kalender'); await p.evaluate(() => EISEN.A.rechnung()); A.match(await p.textContent('#bd'), /MET value/); A.deepEqual(errs, []); await c.close(); console.log('ok   Englisch'); return; }
    await p.click('[data-a=back]'); A.equal(await wo(), 'home');
    // Eingaben bleiben stehen, auch nach dem Verlassen und nach einem Neuzeichnen
    await p.evaluate(() => EISEN.A.caNeu({})); A.equal(await f('min').inputValue(), '30'); await p.evaluate(() => EISEN.render()); A.equal(await f('min').inputValue(), '30');
    // Schätzung: 80 kg, 30 Minuten, 5 km sind 10 km/h, also 9,3 × 80 × 0,5
    await setz({ body: [{ t: JETZT - 3 * D, w: 80 }], workouts: [] }); await p.evaluate(() => EISEN.A.caNeu({}));
    await f('min').fill('30'); A.equal(await f('kcal').getAttribute('placeholder'), 'etwa 300'); await f('km').fill('5'); A.equal(await f('kcal').getAttribute('placeholder'), 'etwa 370');
    await p.click('main .caf [data-v=stepper]'); A.equal(await p.locator('main [name=km]').isVisible(), false); A.equal(await f('kcal').getAttribute('placeholder'), 'etwa 370'); await p.click('main .caf [data-v=sonst]'); A.equal(await f('kcal').getAttribute('placeholder'), '–'); await p.click('main .caf [data-v=lauf]');
    // Falsches wird nicht gespeichert
    for (const [k, v, t] of [['min', 'abc', 'Minuten'], ['min', '0', 'Minuten'], ['min', '-5', 'Minuten'], ['min', '1500', 'Minuten'], ['km', '5 kg', 'Strecke'], ['kcal', '99999', 'Kalorien']]) { const alt = await f(k).inputValue(); await f(k).fill(v); await ok(); await meldung('Bitte prüfe die ' + t); await f(k).fill(alt); }
    await f('d').fill('2026-12-24'); await ok(); await meldung('Bitte prüfe den Tag'); await f('d').fill('2026-12-23'); A.deepEqual((await S()).cardio, []);
    await f('km').fill('5,2'); await ok(); await meldung('Level 2 erreicht'); const e = (await S()).cardio; A.equal(e.length, 1); A.deepEqual({ ...e[0], id: 0 }, { id: 0, t: JETZT, a: 'lauf', min: 30, km: 5.2, kcal: null });
    A.equal(await f('min').inputValue(), ''); A.match(await text(), /Laufen5,2 km, 5:46 min\/km, etwa 370 kcal/); await passt('seite');
    // Gestern dazu, mit eigenen Kalorien. Andere Woche bringt Dranbleiben
    await p.evaluate(() => { EISEN.UI.mon = 0; EISEN.go('history'); }); await p.click('.cal [data-a=ntNeu] >> nth=-1'); await passt('fenster-nachtragen'); await p.click('#bd [data-a=caNeu]'); A.equal(await f('d').inputValue(), '2026-12-22'); await p.click('main .caf [data-v=stepper]'); await f('min').fill('45'); await f('kcal').fill('400'); await ok(); await meldung('Level 3 erreicht');
    const pkt = () => p.evaluate(() => { EISEN.A.level(); const m = document.querySelector('main').textContent.match(/fehlen dir (\d+) Punkt/); const z = [...document.querySelectorAll('.lvg text')].map(x => x.textContent); return [+z[2], +m[1]]; });
    A.deepEqual(await pkt(), [3, 31], 'Level'); // 275 Punkte: 101 + 102, im dritten Level 72 von 103
    // Kalender: Tag nur mit Cardio, Liste, Zahl, ändern und löschen mit Rückgängig
    await p.evaluate(() => EISEN.go('history')); A.equal(await p.locator('.cal [data-a=caTag]').count(), 2); A.match(await text(), /2× Cardio, 1:15 Std\./); await passt('kalender');
    await p.click('.cal [data-a=caTag] >> nth=0'); await passt('fenster-tag'); await p.click('#bd [data-a=caEdit]'); await passt('fenster-aendern'); A.equal(await p.inputValue('#bd [name=kcal]'), '400'); await p.fill('#bd [name=min]', '50'); await p.click('#bd [data-a=close]'); A.match(await p.textContent('#bd'), /noch nicht gespeichert/); await p.click('#bd .ghost'); await p.click('#bd [data-a=caOk]'); await meldung('Gespeichert'); A.deepEqual((await S()).cardio.map(x => [x.a, x.min, x.kcal]), [['stepper', 50, 400], ['lauf', 30, null]]);
    await p.click('main [data-a=caEdit] >> nth=0'); await p.click('#bd [data-a=caWeg]'); A.equal((await S()).cardio.length, 1); await p.click('.toast.rueck button'); A.equal((await S()).cardio.length, 2);
    // Startseite
    await p.evaluate(() => EISEN.go('home')); A.match(await text(), /Diese Woche2× Cardio/); await passt('start'); await p.click('[data-a=chooseDay]'); await p.click('#bd [data-a=caNeu]'); A.equal(await wo(), 'cardio');
    // Rückblick: nur mit Cardio, abschaltbar. Freunde bekommen nichts davon außer dem Level
    await p.evaluate(() => EISEN.A.rkOpen({ v: '2026-12' })); await p.waitForSelector('.rkb img'); A.match(await p.getAttribute('.rkb img', 'alt'), /2 Cardio-Einheiten.*1:20 Std\. Cardio/); await passt('rueckblick'); await p.click('[data-a=rkCardio]'); await p.waitForSelector('.rkb img'); A.doesNotMatch(await p.getAttribute('.rkb img', 'alt'), /Cardio/); A.equal((await S()).settings.bildC, false);
    const frei = await p.evaluate(() => JSON.stringify(EISEN.trainingPayload(1e6, new Set(['erfolge', 'level', 'kilo', 'train', 'termine', 'plan', 'age', 'h', 'kg'])))); A.doesNotMatch(frei, /stepper|lauf|cardio|5\.2/i);
    // Training und Cardio am selben Tag: ein Trainingstag, gemeinsame Obergrenze
    const w = { id: 'w1', planId: null, dayId: null, name: 'Push', planName: '', start: JETZT - 36e5, end: JETZT, prs: [], entries: [{ id: 'e', exId: 'bank', note: '', sets: Array.from({ length: 28 }, () => ({ w: 60, r: 10, type: 'N', done: true })) }] }, ca = (id, t, min, x = {}) => ({ id, t, a: 'rad', min, km: null, kcal: null, ...x });
    await setz({ workouts: [w], cardio: [ca('c-1', JETZT, 60)] }); A.deepEqual(await pkt(), [3, 56]); // 100 + 30 × 5 = 250
    await p.evaluate(() => EISEN.go('history')); A.equal(await p.locator('.cal .mitc').count(), 1); await passt('kalender-beides');
    await setz({ cardio: [ca('c-1', JETZT, 9)] }); A.deepEqual(await pkt(), [1, 101], 'unter zehn Minuten zählt nicht');
    // Unter 18 keine Schätzung
    await setz({ body: [{ t: JETZT, w: 80 }], me: { ...leer.me, bday: '2010-01-01' }, cardio: [ca('c-1', JETZT, 30)] }); await p.evaluate(() => EISEN.A.caNeu({})); A.doesNotMatch(await p.textContent('main'), /\d kcal|schätzt/); await f('min').fill('25'); await ok(); await meldung('Eingetragen, +25 Punkte');
    // Manipulierte Sicherung
    const X = '<img src=x onerror=window.BOESE=1>';
    await setz({ cardio: [ca(X, JETZT, 30), ca('gut-1', JETZT, 30, { a: 'neuart' }), ca('gut-1', JETZT, 30), ca('c-2', JETZT, 30, { a: X }), ca('c-3', JETZT, -4), ca('c-4', 'x', 4), ca('c-5', JETZT, '9'), ca('c-6', JETZT, 30.4, { km: X, kcal: 1e9 }), null, 5] });
    A.deepEqual((await S()).cardio.map(x => [x.id, x.a, x.min, x.km, x.kcal]), [['gut-1', 'neuart', 30, null, null], ['c-6', 'rad', 30, null, null]]); await p.evaluate(() => EISEN.A.caNeu({})); A.match(await text(), /Anderes/); A.equal(await p.evaluate(() => window.BOESE), undefined);
    await p.click('main [data-a=caEdit][data-v=gut-1]'); await p.fill('#bd [name=min]', '31'); await p.click('#bd [data-a=caOk]'); A.deepEqual((await S()).cardio.find(x => x.id === 'gut-1').a, 'neuart');
    A.deepEqual(errs, []); await c.close(); console.log(`ok   ${width} px`);
  }));
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
