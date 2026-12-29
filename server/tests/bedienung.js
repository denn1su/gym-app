// Bedienung: „Satz fertig“ immer sichtbar, Nachfragen vor Datenverlust, Zurück-Wege, Übungssuche, „Heute geschafft“, Trainings nachtragen und ändern. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch(), errs = [];
  const neu = async (w, h, st, sb, jetzt) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    // Ränder wie auf dem iPhone, installiert ab iOS 26
    await c.addInitScript(([st, sb]) => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = `:root{--st:${st}px!important;--sb:${sb}px!important}`; document.head.append(s); document.documentElement.classList.toggle('weich', st > 0); }), [st, sb]);
    const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    if (jetzt) await p.clock.setFixedTime(new Date(jetzt));
    await p.goto(URL); await p.evaluate(() => { window.EISEN.tplPlan(0); window.EISEN.A.tab({ v: 'home' }); }); return p;
  };
  const start = async (p, n) => { await p.click('[data-a=chooseDay]'); await p.locator('#bd [data-a=startDay]').nth(n).click(); await p.waitForSelector('.fertig'); };
  const S = p => p.evaluate(() => JSON.parse(window.__eisenExport()));
  const toast = p => p.locator('.toast').textContent();

  // Der Hauptknopf liegt nie unter der Leiste, auch nicht mit Hinweis oder langem Namen
  for (const [w, h, st, sb] of [[375, 667, 20, 0], [390, 844, 47, 34], [402, 874, 62, 34]]) {
    const p = await neu(w, h, st, sb); await start(p, 2);
    const frei = () => p.evaluate(() => { scrollTo(0, 0); return document.querySelector('.wbar').getBoundingClientRect().top - document.querySelector('.fertig').getBoundingClientRect().bottom; });
    if (h > 700) A(await frei() >= 0, `Knopf verdeckt, mit Hinweis, ${w}`);
    await p.click('[data-a=hintOk]');
    for (let e = 0; e < 6; e++) { await p.evaluate(e => window.EISEN.A.toEx({ e }), e); const x = await frei(), n = await p.textContent('.exh h1'); A(x >= 0, `Knopf verdeckt: ${n}, ${w}, ${x}`); }
    await p.context().close();
  }

  const p = await neu(390, 844, 0, 0, '2026-12-23T20:10:00+01:00'), T = async v => { if (v === 'tools') await p.click('.tabs .mitte'); await p.click(`[data-a=tab][data-v=${v}]`); };
  // Ohne Gewicht am Gerät erst nachfragen, danach nicht noch einmal
  await start(p, 2); await p.click('.fertig'); A.match(await toast(p), /Noch kein Gewicht/); A.equal((await S(p)).current.entries[0].sets[0].done, false);
  await p.click('.fertig'); A.equal((await S(p)).current.entries[0].sets[0].done, true); A.equal(await p.locator('.hint').count(), 0);
  await p.click('.wtop [data-a=finish]'); A.match(await p.textContent('.sheet'), /19 nicht abgehakte Sätze werden/); await p.click('#bd .ghost');
  // Ein erledigter Satz verschwindet nur nach Rückfrage
  const n = (await S(p)).current.entries[0].sets.length; for (let i = 1; i < n; i++) await p.click('.fertig');
  await p.click('[data-a=delSet]'); A.match(await p.textContent('.sheet'), new RegExp(`Satz ${n} ist schon erledigt`)); await p.click('#bd .ghost'); A.equal((await S(p)).current.entries[0].sets.length, n);
  await p.click('[data-a=addSet]'); await p.click('[data-a=delSet]'); A.equal(await p.locator('#bd').count(), 0); A.equal((await S(p)).current.entries[0].sets.length, n);
  // Suche nach Übungen
  await p.click('[data-a=wAddEx]');
  for (const [q, r] of [['kniebeugen', /Kniebeuge/], ['bankdruecken kh', /Bankdrücken \(Kurzhantel\)/], ['squat', /Kniebeuge/], ['Latziehen', /Latzug/], ['RUDERN', /rudern/i]]) { await p.fill('#exq', q); A.match(await p.textContent('#exl'), r, q); }
  await p.fill('#exq', 'xyz'); A.match(await p.textContent('#exl'), /Nichts gefunden/);
  await p.click('#bd [data-a=close]'); await p.click('.wtop [data-a=home]');
  // Um 20:10 schlägt die Planung nicht mehr 18 Uhr vor, für morgen schon
  await p.evaluate(() => window.EISEN.A.tpNew({})); A.equal(await p.inputValue('#tpT'), '21:00'); await p.click('#bd [data-a=close]');
  await p.evaluate(() => window.EISEN.A.tpNew({ t: new Date('2026-12-24T00:00:00+01:00').getTime() })); A.equal(await p.inputValue('#tpT'), '18:00'); await p.click('#bd [data-a=close]');
  // Essen führt dorthin zurück, wo man herkam
  await T('tools'); await p.evaluate(() => window.EISEN.A.sub({ v: 'food' })); A.equal(await p.locator('.tabs .mitte.on').count(), 1); await p.click('[data-a=back]'); A.match(await p.textContent('main'), /Anmelden/);
  // „Meine Daten“ merkt sich Änderungen auch ohne „Speichern“, Falsches hält an
  await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-v=me]'); await p.fill('#meH', '184'); await p.click('[data-a=back]'); A.equal(await toast(p), 'Gespeichert'); A.equal((await S(p)).me.h, 184);
  await p.click('main [data-v=me]'); await p.fill('#meH', '9'); await p.click('[data-a=back]'); A.match(await toast(p), /Größe/); A.equal(await p.locator('#meH').count(), 1);
  await T('home'); A.equal((await S(p)).me.h, 184);
  // Kurze Meldungen liegen unter der Überschrift und über der Leiste, im Training oben
  await p.evaluate(() => { window.EISEN.A.tab({ v: 'history' }); window.EISEN.toast('Test'); });
  const lage = () => p.evaluate(() => { const r = q => { const e = document.querySelector(q); return e && e.getBoundingClientRect(); }, t = r('.toast'); return { oben: t.top, frei: r('.tabs') ? r('.tabs').top - t.bottom : null }; });
  { const l = await lage(); A(l.oben > 600 && l.frei >= 0, JSON.stringify(l)); }

  // Nach dem Training: „Heute geschafft“
  await T('home'); await p.click('main [data-a=resume]');
  await p.evaluate(() => window.EISEN.toast('Test')); A((await lage()).oben < 200);
  await p.click('.wtop [data-a=finish]'); await p.click('#bd .btn:not(.ghost)'); await p.evaluate(() => window.EISEN.A.tab({ v: 'home' }));
  A.match(await p.textContent('main'), /Heute\s*geschafft/); A.doesNotMatch(await p.textContent('main'), /Nichts geplant/);
  await p.click('main [data-a=tpNew]'); A.equal(await p.inputValue('#tpD'), '2026-12-24'); await p.click('#bd [data-a=close]');

  // Nachtragen: Vorschlag vom letzten Mal, Rekorde danach werden neu gerechnet, verlassen fragt nach
  await T('history'); await p.click('button.cell[aria-label^="22."]'); await p.locator('#bd [data-a=ntTag]').nth(2).click();
  A.equal(await p.inputValue('#weD'), '2026-12-22'); A.equal(await p.inputValue('#weT'), '18:00');
  const feld = (e, s, k) => p.locator(`[data-we="${e}.${s}.0.${k}"]`);
  await feld(0, 0, 'w').fill('100,5'); await feld(0, 0, 'r').fill('5'); await T('home'); A.match(await p.textContent('.sheet'), /noch nicht gespeichert/); await p.click('#bd .ghost');
  await p.fill('#weD', '2026-12-24'); await p.click('[data-a=weOk]'); A.match(await toast(p), /Zukunft/); await p.fill('#weD', '2026-12-22');
  await p.click('[data-a=weOk]'); A.equal(await toast(p), 'Training nachgetragen');
  { const s = await S(p), w = s.workouts[0]; A.equal(s.workouts.length, 2); A.equal(new Date(w.start).toISOString(), '2026-12-22T17:00:00.000Z'); A.equal(w.entries[0].sets[0].w, 100.5); A.equal(w.entries[0].sets[0].r, 5); A(w.start < s.workouts[1].start); }
  // Ändern: gleiche Einheit, neuer Wert, leere Wiederholungen halten an, Rekord folgt
  const id0 = (await S(p)).workouts[0].id; await p.click('[data-a=weNeu]'); await feld(0, 0, 'r').fill(''); await p.click('[data-a=weOk]'); A.match(await toast(p), /Satz 1: Wiederholungen fehlen/);
  await feld(0, 0, 'r').fill('7'); await p.fill('#weN', 'Beine <b>'); await p.click('[data-a=weSet]'); await p.click('[data-a=weOk]');
  { const s = await S(p); A.equal(s.workouts.length, 2); A.equal(s.workouts[0].id, id0); A.equal(s.workouts[0].name, 'Beine <b>'); A.equal(s.workouts[0].entries[0].sets[0].r, 7); }
  A.equal(await p.locator('main b:has-text("undefined"), main b > b').count(), 0);
  // Rekord: das spätere Training mit mehr Gewicht bekommt ihn, nach dem Senken davor
  const rek = async kg => { await T('history'); await p.evaluate(id => window.EISEN.A.hOpen({ v: id }), id0); await p.click('[data-a=weNeu]'); const l = p.locator('[data-we$=".0.w"]'); for (let i = 0; i < await l.count(); i++) await l.nth(i).fill(kg); const r = p.locator('[data-we$=".0.r"]'); for (let i = 0; i < await r.count(); i++) if (!await r.nth(i).inputValue()) await r.nth(i).fill('5'); await p.click('[data-a=weOk]'); return S(p); };
  { let s = await rek('30'); const n = s.workouts[1].id, ex = s.workouts[1].entries[0].exId; await p.evaluate(id => window.EISEN.A.hOpen({ v: id }), n); await p.click('[data-a=weNeu]'); await feld(0, 0, 'w').fill('60'); await feld(0, 0, 'r').fill('5'); await p.click('[data-a=weOk]');
    s = await S(p); A(s.workouts[1].prs.some(r => r.exId === ex && r.v === 60), JSON.stringify(s.workouts[1].prs)); s = await rek('80'); A(!s.workouts[1].prs.some(r => r.exId === ex)); }
  A.deepEqual(errs, []); await b.close(); console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
