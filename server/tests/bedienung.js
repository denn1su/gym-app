// Bedienung: „Satz fertig“ immer sichtbar, Nachfragen vor Datenverlust, Zurück-Wege, Übungssuche. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('playwright');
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

  const p = await neu(390, 844, 0, 0, '2026-12-23T20:10:00+01:00'), T = v => p.click(`.tabs [data-v=${v}]`);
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
  await T('tools'); await p.click('main [data-v=food]'); A.equal(await p.locator('.tabs .on').getAttribute('data-v'), 'tools'); await p.click('[data-a=back]'); A.match(await p.textContent('main'), /Werkzeug/);
  // „Meine Daten“ merkt sich Änderungen auch ohne „Speichern“, Falsches hält an
  await p.click('main [data-v=me]'); await p.fill('#meH', '184'); await p.click('[data-a=back]'); A.equal(await toast(p), 'Gespeichert'); A.equal((await S(p)).me.h, 184);
  await p.click('main [data-v=me]'); await p.fill('#meH', '9'); await p.click('[data-a=back]'); A.match(await toast(p), /Größe/); A.equal(await p.locator('#meH').count(), 1);
  await T('home'); A.equal((await S(p)).me.h, 184);
  A.deepEqual(errs, []); await b.close(); console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
