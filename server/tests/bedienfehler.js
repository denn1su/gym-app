// Gelöschtes zurückholen, Wischen zum Löschen, Kurve aus einem Training, Monat am Kalender, Pausentimer, Passwort zeigen, Anleitungen. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch(), D = 864e5, JETZT = new Date('2026-12-23T17:00:00+01:00').getTime();
  await Promise.all([320, 390].map(async width => {
    const c = await b.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin', hasTouch: true, reducedMotion: 'reduce' });
    const p = await c.newPage(), errs = []; p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(JETZT); await p.goto(URL); await p.evaluate(() => EISEN.A.useTpl({ v: 0 }));
    const S = () => p.evaluate(() => JSON.parse(__eisenExport())), act = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]), wo = () => p.evaluate(() => EISEN.UI.r);
    const passt = async n => A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf ' + n);
    const s0 = await S(), pl = s0.plans[0], d = pl.days[0];
    s0.workouts = [9, 6, 3].map((n, k) => ({ id: 'w' + k, start: JETZT - n * D, end: JETZT - n * D + 36e5, name: d.name, planId: pl.id, dayId: d.id, entries: d.items.map(i => ({ exId: i.exId, sets: [{ type: 'N', w: 40 + k * 5, r: 8, done: true }] })), prs: [] }));
    s0.body = [9, 3].map(n => ({ t: JETZT - n * D, w: 80 + n })); s0.meas = [{ t: JETZT - 3 * D, waist: 85 }]; s0.diet = { ...s0.diet, on: true, kcal: 2200 }; s0.updatedAt = JETZT + 1;
    await p.evaluate(s => { localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, s0); await p.reload();
    const rueck = () => p.click('.toast.rueck button');
    // Gewicht, Messwerte, Training und Essen kommen zurück
    await act('stTab', { v: 'body' }); await p.click('.li [data-a=bwDel] >> nth=0'); A.equal((await S()).body.length, 1); await rueck(); A.equal((await S()).body.length, 2);
    await p.click('.li [data-a=msDel]'); A.equal((await S()).meas.length, 0); await rueck(); A.equal((await S()).meas.length, 1);
    await act('stTab', { v: 'cal' }); const vor = (await S()).workouts; await act('hWeg', { v: 'w1' }); A.deepEqual((await S()).workouts.map(w => w.id), ['w0', 'w2']); await rueck(); A.deepEqual((await S()).workouts.map(w => [w.id, w.start]), vor.map(w => [w.id, w.start]));
    A.equal(await p.locator('main .wr [data-a=hWeg]').count(), 3); await act('hWeg', { v: 'gibtesnicht' }); A.equal((await S()).workouts.length, 3);
    // Ein neuer Eintrag am selben Tag wird beim Zurückholen nicht verdoppelt
    await act('stTab', { v: 'body' }); await p.fill('#bw', '79'); await p.click('[data-a=bwAdd]'); await p.locator('.li [data-a=bwDel]').first().click(); await p.fill('#bw', '78'); await p.evaluate(() => { const v = document.querySelector('.toast.rueck button'); window.__alt = v; }); await p.click('[data-a=bwAdd]'); await p.evaluate(() => window.__alt.click()); A.equal((await S()).body.filter(x => new Date(x.t).getDate() === 23).length, 1);
    await act('sub', { v: 'food' }); await p.click('[data-a=fWasser]'); await p.click('[data-a=fEdit]'); await p.click('#fmX'); A.equal((await S()).eaten.length, 0); await rueck(); A.equal((await S()).eaten.length, 1); await passt('Kalorien');
    A(await p.locator('.blatt [data-a=fTag][data-v="1"]').isDisabled(), 'Heute geht es nicht weiter');
    // Kurve aus einem alten Training und zurück dorthin
    await act('hOpen', { v: 'w1' }); await p.click('.zukurve >> nth=0'); A.equal(await wo(), 'stats'); await p.click('[data-a=back]'); A.equal(await wo(), 'hdetail');
    await p.click('.zukurve >> nth=0'); await p.click('[data-a=stTab][data-v=mus]'); A.equal(await p.locator('.top [data-a=back]').count(), 0); await p.click('[data-a=stTab][data-v=cal]');
    // Monat steht am Kalender, links oben gibt es keinen Pfeil mehr
    A.equal(await p.locator('.top [data-a=mon]').count(), 0); await p.click('[data-a=mon][data-v="1"]'); A.match(await p.textContent('.blatt h2'), /Januar 2027/); await passt('Kalender');
    // Pausentimer: Stopp nur, wenn die Zeit läuft, und nicht unter dem runden Knopf
    await act('sub', { v: 'timer' }); A.equal(await p.locator('[data-a=tStop]').count(), 0); await p.click('[data-a=tStart] >> nth=1');
    A(await p.evaluate(() => document.querySelector('[data-a=tStop]').getBoundingClientRect().bottom < document.querySelector('.tabs .mitte i').getBoundingClientRect().top), 'Stopp liegt unter dem Knopf'); await p.click('[data-a=tStop]'); A.equal(await p.locator('[data-a=tStop]').count(), 0);
    // Startseite: das Plus trägt gleich etwas ein
    await act('tab', { v: 'home' }); await passt('Start'); await p.click('[data-a=essPlus]'); A.equal(await wo(), 'fadd');
    // Jede Übung hat eine Anleitung, sie steht im Training, im Plan und bei der Kurve
    const ohne = await p.evaluate(() => JSON.parse(__eisenExport()).exercises.filter(e => { EISEN.closeSheet(true); EISEN.A.exTech({ v: e.id }); return document.querySelectorAll('#bd .tech p').length !== 3; }).map(e => e.id)); A.deepEqual(ohne, []);
    await p.evaluate(() => { EISEN.closeSheet(true); EISEN.A.exTech({ v: 'constructor' }); }); A.equal(await p.locator('#bd').count(), 0);
    await act('tab', { v: 'plans' }); await p.click('.kach button'); await p.click('[data-a=editItem] >> nth=0'); await p.click('#ieb summary'); await p.click('#ieb [data-ie=sets][data-v="1"]'); A(await p.locator('#ieb details[open]').count(), 'Anleitung bleibt offen'); await p.evaluate(() => EISEN.closeSheet(true));
    // Eine Übung aus dem Plan nehmen und an derselben Stelle zurückholen
    const it = async () => (await S()).plans[0].days[0].items.map(i => i.exId).join(), vorher = await it(); await p.click('[data-a=editItem] >> nth=1'); await p.click('[data-idel]'); A.notEqual(await it(), vorher); await rueck(); A.equal(await it(), vorher);
    // Die Seiten der Tour passen auch einzeln in die Breite
    await p.setViewportSize({ width, height: 568 });
    for (const id of await p.evaluate(() => EISEN.TOUR.map(x => x.id))) { await p.evaluate(id => EISEN.tourAuf(id), id); await passt('Tour ' + id); await p.click('[data-a=toEnd] >> nth=0'); } await p.setViewportSize({ width, height: 844 });
    await act('startDay', { p: pl.id, d: d.id }); await p.click('main [data-a=exTech]'); await p.click('#bd [data-a=close] >> nth=0');
    await p.click('main .fertig'); await p.click('[data-a=pick] >> nth=0'); A.match(await p.textContent('main .fertig'), /zurücknehmen/); await passt('Satz zurücknehmen');
    // Passwort zeigen, beim Absenden wieder verdeckt
    await p.evaluate(() => { EISEN.go('home'); EISEN.A.sub({ v: 'account' }); }); await p.fill('#acPw', 'geheim'); await p.click('[data-a=pwAuge]'); A.equal(await p.getAttribute('#acPw', 'type'), 'text'); A.equal(await p.inputValue('#acPw'), 'geheim');
    await p.evaluate(() => document.querySelector('#acPw').closest('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))); A.equal(await p.getAttribute('#acPw', 'type'), 'password');
    A.deepEqual(errs, []); await c.close(); console.log('ok  ', width);
  }));
  await b.close(); console.log('OK');
})().catch(e => { console.error('FEHLER', e); process.exit(1); });
