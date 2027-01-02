// Tagesform vor dem Training: Abfrage, angepasste Gewichte, Plan und Vergleich bleiben normal. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch();
  for (const width of [320, 390]) {
    const c = await b.newContext({ viewport: { width, height: width < 360 ? 568 : 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    const p = await c.newPage(), errs = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    const S = () => p.evaluate(() => JSON.parse(window.__eisenExport()));
    const act = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]);
    const shot = async n => { if (process.env.SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.SHOTS}/${n}-${width}.png` }); } };
    const offen = () => p.evaluate(() => sessionStorage.removeItem('eisen.form'));
    const set = async s => { await p.evaluate(s => { localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, { ...s, updatedAt: Date.now() + 1e6 }); await p.reload(); await p.waitForSelector('#app main'); await offen(); };
    const eng = () => p.evaluate(() => { const s = document.querySelector('#bd .sheet') || document.documentElement; return s.scrollWidth <= s.clientWidth && [...document.querySelectorAll('.fo3 .chip')].every(x => x.scrollWidth <= x.clientWidth); });
    const T = Date.now(), D = 864e5, H = 36e5;
    await p.goto(URL); await act('useTpl', { v: 0 }); await offen();
    let s = await S(); const plan = s.plans[0], tag = plan.days[0], it = tag.items[0], it2 = tag.items[1], lo = it.repMin, hi = it.repMax, n = it.sets;
    const en = (i, sets) => ({ id: 'e' + Math.random(), itemId: i.id, exId: i.exId, repMin: i.repMin, repMax: i.repMax, rest: 90, note: '', sets: sets.map(([w, r]) => ({ w, r, type: 'N', rpe: null, done: true })) });
    const wo = (id, t, entries) => ({ id, planId: plan.id, dayId: tag.id, name: 'Tag', planName: plan.name, start: t, end: t + H, entries, prs: [] });
    const start = async () => { await act('startDay', { p: plan.id, d: tag.id }); await p.waitForSelector('main.tr'); };
    const weg = async (form = null) => { const s = await S(); s.current = null; s.coach.form = form; await set(s); };
    const tipp = (k, i) => p.click(`#form [data-k=${k}][data-i="${i}"]`);
    const ws = async (i = 0) => (await S()).current.entries[i].sets.map(x => x.w), coach = () => p.textContent('#coach');
    const voll = (w, r, i = it) => en(i, Array(i.sets).fill([w, r]));

    // Beim allerersten Training fragt niemand
    await start(); A.equal(await p.locator('#bd').count(), 0);
    s = await S(); s.current = null; s.settings.hintSeen = true; s.workouts = [wo('a', T - 4 * D, [voll(60, lo), voll(40, it2.repMin, it2)])]; await set(s);

    // Zwei Tipps, das Fenster schließt sich, die Gewichte sinken um 10 %
    await start(); A.match(await p.textContent('#bd'), /Wie bist du drauf\?.*Geschlafen.*Energie.*Überspringen/s); A(await eng()); A.equal(await p.locator('#form .kilo').count(), 1); await shot('form-frage');
    const tief = () => p.evaluate(() => document.querySelector('.fertig').getBoundingClientRect().bottom - document.querySelector('.wbar').getBoundingClientRect().top), vorher = await tief();
    await tipp('s', 0); A.equal(await p.locator('#bd').count(), 1); A.equal(await p.getAttribute('#form [data-k=s][data-i="0"]', 'aria-pressed'), 'true'); A.deepEqual(await ws(), Array(n).fill(60));
    await tipp('e', 0); A.equal(await p.locator('#bd').count(), 0); A.match(await p.textContent('body'), /etwa 10 % weniger Gewicht/);
    A.deepEqual(await ws(), Array(n).fill(55)); A.match(await coach(), /Heute nicht in Bestform\. Nimm 55 statt 60 kg\./); await shot('form-schwach');
    A(await tief() <= Math.max(0, vorher), '„Satz fertig“ rutscht nicht unter die Leiste');
    // Ein Tipp nimmt das normale Gewicht
    await p.click('#coach .btn'); A.deepEqual(await ws(), Array(n).fill(60)); A.match(await coach(), new RegExp(`Letztes Mal 60 kg × ${lo}`)); A.doesNotMatch(await coach(), /Bestform/);
    // Ändern geht im Training: eins unten, eins in der Mitte sind 5 %, beides gut ist wieder normal
    await act('wMenu'); await p.click('#bd [data-a=form]'); A.match(await p.textContent('#form'), /etwa 10 % weniger/); await tipp('e', 1); A.match(await p.textContent('#form'), /etwa 5 % weniger/); A.equal(await p.locator('#bd').count(), 1); A(await eng()); await shot('form-aendern');
    A.deepEqual(await ws(), Array(n).fill(57.5)); await tipp('s', 2); A.match(await p.textContent('#form'), /deine Gewichte bleiben/); A.deepEqual(await ws(), Array(n).fill(60));
    await tipp('e', 2); A.match(await p.textContent('#form'), /Im letzten Satz darf es heute mehr sein/); await act('close'); await act('pick', { s: n - 1 }); A.match(await coach(), /Häng an, was noch sauber geht/); await shot('form-gut');
    // Fertige Sätze bleiben beim Ändern, wie sie sind, auch eine neue Übung und ein neuer Satz bekommen das Gewicht
    await act('pick', { s: 0 }); await p.click('.btn.pri[data-a=done]'); await act('form'); await tipp('s', 0); await tipp('e', 0); await act('close'); A.deepEqual(await ws(), [60, ...Array(n - 1).fill(55)]);
    await act('addSet', { e: 0 }); s = await S(); A.deepEqual([s.current.entries[0].sets[n].w, s.current.entries[0].sets[n].tw], [55, 60]);

    // Ganzes Training mit weniger Gewicht: Plan, Vorlage und Vergleich bleiben beim normalen Gewicht
    await weg(); s = await S(); const planVor = s.plans[0].days[0].items[0].saetze;
    await start(); await tipp('s', 0); await tipp('e', 0);
    for (let k = 0; k < n; k++) { await p.evaluate(k => EISEN.A.done({ e: 0, s: k, p: 0 }), k); }
    await act('finish'); if (await p.locator('#askOk').count()) await p.click('#askOk'); await p.waitForSelector('.hero.ende');
    A.match(await p.textContent('#app'), /Ohne Vergleich: 1 Übung mit weniger Gewicht wegen deiner Tagesform/); A.doesNotMatch(await p.textContent('#app'), /Schwächer/); A(await eng()); await shot('form-ende');
    s = await S(); A.deepEqual(s.workouts[1].entries[0].sets.map(x => [x.w, x.tw]), Array(n).fill([55, 60])); A.deepEqual(s.plans[0].days[0].items[0].saetze, planVor);
    // Die Antwort gilt noch, es fragt niemand, und gerechnet wird von 60 kg
    await start(); A.equal(await p.locator('#bd').count(), 0); A.deepEqual(await ws(), Array(n).fill(55)); await weg();
    await start(); await tipp('s', 1); await tipp('e', 1); A.deepEqual(await ws(), Array(n).fill(60)); A.match(await coach(), /Letztes Mal 60 kg/);
    // Nichts von der Tagesform geht an Freunde
    A.doesNotMatch(await p.evaluate(() => JSON.stringify([EISEN.trainingPayload(1e5, new Set(['train', 'plan', 'erfolge'])), EISEN.ztJetzt()])), /"tw"|"form"/); await weg();

    // Eine fällige Steigerung fällt an einem schwachen Tag aus
    s = await S(); s.workouts = [wo('a', T - 4 * D, [voll(20, hi)])]; await set(s); await start(); A.deepEqual(await ws(), Array(n).fill(22.5)); await tipp('s', 0); await tipp('e', 1); A.deepEqual(await ws(), Array(n).fill(20)); await weg();
    // Erstes Mal mit dieser Übung an einem schwachen Tag: danach gilt das normale Gewicht, ohne Steigerung
    s = await S(); s.workouts = [wo('a', T - 4 * D, [{ ...voll(54, hi), sets: Array(n).fill({ w: 55, tw: 60, r: hi, type: 'N', rpe: null, done: true }) }])]; await set(s); await start(); await tipp('s', 1); await tipp('e', 1); A.deepEqual(await ws(), Array(n).fill(60)); await weg();
    // Ohne Gewicht: früher aufhören
    s = await S(); s.workouts = [wo('a', T - 4 * D, [voll(null, lo)])]; await set(s); await start(); await tipp('s', 0); await tipp('e', 0); A.match(await coach(), /Hör eine bis zwei Wiederholungen früher auf/); await weg();

    // Überspringen: keine Anpassung, und für dieses Training ist Ruhe
    s = await S(); s.workouts = [wo('a', T - 4 * D, [voll(60, lo)])]; await set(s);
    await start(); await p.click('#bd .link[data-a=close]'); A.deepEqual(await ws(), Array(n).fill(60)); A.equal((await S()).coach.form, null);
    // Leichte Woche: keine Frage, kein doppelter Abzug
    await weg(); s = await S(); s.coach = { von: T - H, bis: T + 5 * D, spaeter: 0, ruhe: 0, form: { t: T, s: 0, e: 0 } }; await set(s); await start(); A.equal(await p.locator('#bd').count(), 0); A.deepEqual(await ws(), Array(n - 1).fill(55)); A.match(await coach(), /Leichte Woche/);
    await act('form'); A.match(await p.textContent('#form'), /Gewichte schon niedriger/); await act('close');
    s = await S(); s.current = null; s.coach = { von: 0, bis: 0, spaeter: 0, ruhe: 0, form: null }; await set(s);
    // „Mehr“ vor dem Training: eingetragen, danach fragt niemand
    await act('form'); await tipp('s', 0); await tipp('e', 0); A.equal(await p.locator('#bd').count(), 1); await act('close'); await start(); A.equal(await p.locator('#bd').count(), 0); A.deepEqual(await ws(), Array(n).fill(55)); await weg({ t: T - 7 * H, s: 0, e: 0 });
    // Die Antwort von vor sieben Stunden gilt nicht mehr. „Nicht mehr fragen“ schaltet ab
    await start(); A.equal(await p.locator('#bd').count(), 1); await p.click('[data-a=formNie]'); A.equal((await S()).settings.form, false); A.deepEqual(await ws(), Array(n).fill(60)); await weg(); await start(); A.equal(await p.locator('#bd').count(), 0); await weg();
    await p.evaluate(() => EISEN.A.sub({ v: 'settings' })); await p.click('main [data-a=setTog][data-v=form]'); A.equal((await S()).settings.form, true); await p.locator('main [data-v=form]').scrollIntoViewIfNeeded(); await shot('form-einstellung');
    await p.click('main [data-a=setTog][data-v=coach]'); A.equal(await p.locator('main [data-v=form]').count(), 0); await p.click('main [data-a=setTog][data-v=coach]');
    // Kaputte Angaben aus einer Sicherung
    s = await S(); s.coach.form = { t: '<img src=x>', s: 9, e: {} }; s.settings.form = 'ja'; s.workouts = [wo('a', T - 4 * D, [{ ...voll(60, lo), sets: Array(n).fill({ w: 60, tw: '<img src=x onerror=window.__x=1>', r: lo, type: 'N', rpe: null, done: true }) }])]; await set(s);
    s = await S(); A.equal(s.coach.form, null); A.equal(s.settings.form, true); A.equal(s.workouts[0].entries[0].sets[0].tw, undefined);
    await p.evaluate(() => EISEN.tourAuf('form')); await shot('form-tour');
    A.deepEqual(errs, [], 'Fehler auf der Seite'); await c.close();
  }
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
