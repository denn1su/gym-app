// Gewicht und Messwerte mit Datum, eigene Übungen ändern und löschen, Nachfrage vor dem Verwerfen, falsche Eingaben, lange Namen. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), D = 864e5, JETZT = new Date('2026-12-23T17:00:00+01:00').getTime();
  await Promise.all([320, 390].map(async width => {
    const c = await b.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin', hasTouch: true, reducedMotion: 'reduce' });
    const p = await c.newPage(), errs = []; p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(JETZT); await p.goto(URL); await p.evaluate(() => EISEN.A.useTpl({ v: 0 }));
    const S = () => p.evaluate(() => JSON.parse(__eisenExport())), act = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]), wo = () => p.evaluate(() => EISEN.UI.r);
    const passt = async n => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${width}-${n.replace(/ /g, '-')}.png` }); A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf ' + n); };
    const meldung = t => p.waitForSelector(`.toast:has-text("${t}")`), titel = () => p.textContent('#bd h3');
    const halten = async () => { const q = await p.locator('#askOk').boundingBox(); await p.mouse.move(q.x + 20, q.y + 20); await p.mouse.down(); await p.waitForSelector('#askOk', { state: 'detached' }); await p.mouse.up(); };
    const lang = 'Donaudampfschifffahrtsgesellschaft Oberkörper', eig = 'Sehr eigene Übung mit langem Namen';
    const s0 = await S(), pl = s0.plans[0], d = pl.days[0];
    s0.exercises.push({ id: 'c_x', name: eig, muscle: 'Bauch', custom: true }); d.items[1].exId = 'c_x'; d.items.length = 3; d.name = lang; pl.name = lang;
    s0.workouts = [{ id: 'w0', start: JETZT - 3 * D, end: JETZT - 3 * D + 36e5, name: d.name, planId: pl.id, dayId: d.id, entries: d.items.map(i => ({ exId: i.exId, sets: [{ type: 'N', w: 40, r: 8, done: true }] })), prs: [] }];
    s0.body = Array.from({ length: 12 }, (_, n) => ({ t: JETZT - (n + 2) * D, w: 80 + n })); s0.meas = [{ t: JETZT - 3 * D, waist: 85, neck: 38 }]; s0.diet = { ...s0.diet, on: true, kcal: 2200, alltag: 'sitz' }; s0.me = { ...s0.me, sex: 'm', h: 180, bday: '1996-01-01' }; s0.updatedAt = JETZT + 1;
    await p.evaluate(s => { localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, s0); await p.reload();
    const amTag = async (k, t) => (await S())[k].filter(x => new Date(x.t + 36e5).toISOString().slice(0, 10) === t);

    // Gewicht für einen anderen Tag
    await act('stTab', { v: 'body' }); await passt('Körper'); A.equal(await p.inputValue('#bwD'), '2026-12-23');
    await p.fill('#bw', '79,5'); await p.fill('#bwD', '2026-12-22'); await p.click('[data-a=bwAdd]'); await meldung('Gespeichert'); A.deepEqual((await amTag('body', '2026-12-22')).map(x => x.w), [79.5]);
    await p.fill('#bw', '70'); await p.fill('#bwD', '2026-12-21'); await p.click('[data-a=bwAdd]'); await p.click('#bd .ghost'); A.equal((await amTag('body', '2026-12-21'))[0].w, 80); A.equal(await p.inputValue('#bw'), '70');
    await p.click('[data-a=bwAdd]'); await p.click('#askOk'); await meldung('Gespeichert'); A.deepEqual((await amTag('body', '2026-12-21')).map(x => x.w), [70]);
    const n0 = (await S()).body.length; await p.fill('#bw', '75'); await p.fill('#bwD', '2026-12-24'); await p.click('[data-a=bwAdd]'); await meldung('Bitte prüfe den Tag'); await p.fill('#bwD', ''); await p.click('[data-a=bwAdd]'); A.equal((await S()).body.length, n0);
    // Eintrag ändern, belegter Tag bleibt geschützt
    await act('stTab', { v: 'body' }); await p.click('[data-a=bwEdit] >> nth=0'); await passt('Gewicht ändern'); A.equal(await p.inputValue('#beW'), '79,5'); await p.fill('#beW', '78'); await p.fill('#beD', '2026-12-21'); await p.click('#beOk'); await meldung('gibt es schon einen Eintrag');
    await p.fill('#beD', '2026-12-23'); await p.click('#beOk'); await p.waitForSelector('#bd', { state: 'detached' }); A.equal((await amTag('body', '2026-12-22')).length, 0); A.equal((await amTag('body', '2026-12-23'))[0].w, 78); A.equal((await S()).body.length, n0);
    A.equal(await p.locator('[data-a=bwEdit]').count(), 10); await p.click('[data-a=mehrZeigen][data-v=bwAlle]'); A.equal(await p.locator('[data-a=bwEdit]').count(), n0);
    // Messwerte: nachtragen, ändern, einen Wert leeren
    await p.click('main [data-a=msOpen] >> nth=0'); await p.fill('#msD', '2026-12-10'); await p.fill('#ms_waist', '88'); await p.click('[data-a=msSave]'); A.equal((await amTag('meas', '2026-12-10'))[0].waist, 88);
    await p.click('.zei[data-a=msOpen] >> nth=0'); A.equal(await titel(), 'Messwerte ändern'); await passt('Messwerte ändern'); A.equal(await p.inputValue('#ms_waist'), '85'); await p.fill('#ms_neck', ''); await p.fill('#ms_waist', '84'); await p.click('[data-a=msSave]');
    const m = (await S()).meas; A.equal(m.length, 2); A.deepEqual({ ...m.find(x => x.waist === 84), t: 0 }, { t: 0, waist: 84 });
    // Nachfrage beim Schließen: Zurück behält alles, Verwerfen verwirft, ohne Änderung keine Frage
    await p.click('main [data-a=msOpen] >> nth=0'); await p.click('#bd [data-a=close]'); A.equal(await p.locator('#bd').count(), 0);
    await p.click('main [data-a=msOpen] >> nth=0'); await p.fill('#ms_arm', '37'); await p.click('#bd [data-a=close]'); A.equal(await titel(), 'Sicher?'); await passt('Nachfrage'); await p.click('#bd .ghost'); await p.waitForSelector('#ms_arm'); A.equal(await p.inputValue('#ms_arm'), '37');
    await p.evaluate(() => __eisenBack()); await p.click('#askOk'); A.equal(await p.locator('#bd').count(), 0); A.equal((await S()).meas.length, 2);
    await act('tab', { v: 'plans' }); await p.click('.kachel >> nth=0'); await p.click('main [data-a=renamePlan]'); await p.fill('#pfN', 'Neu'); await p.click('#bd [data-a=close]'); await p.click('#bd .ghost'); await p.click('#pfOk'); A.equal((await S()).plans[0].name, 'Neu');
    await p.click('main [data-a=renamePlan]'); await p.click('#bd [data-a=close]'); A.equal(await p.locator('#bd').count(), 0);
    await act('tpNew'); await p.click('#bd [data-a=close]'); A.equal(await p.locator('#bd').count(), 0); await act('tpNew'); await p.fill('#tpN', 'Mein Name'); await passt('Termin langer Name'); await p.click('#bd [data-a=close]'); await p.click('#askOk'); A.equal((await S()).planned.length, 0);
    // Tagesziel fragt beim Verlassen, Buchstaben werden erkannt
    await act('sub', { v: 'food' }); await act('sub', { v: 'diet' }); await p.fill('#fK', 'abc'); await p.click('[data-a=fZiel]'); await meldung('Bitte eine Zahl eingeben'); await p.fill('#fK', '2500'); await p.click('[data-a=back]'); await p.click('#bd .ghost'); A.equal(await p.inputValue('#fK'), '2500'); A.equal(await wo(), 'diet');
    await p.click('nav [data-v=plans]'); await p.click('#askOk'); A.equal(await wo(), 'plans'); A.equal((await S()).diet.kcal, 2200);
    await act('sub', { v: 'diet' }); await p.click('[data-a=back]'); A.equal(await p.locator('#bd').count(), 0);
    await act('sub', { v: 'orm' }); await p.fill('#oW', 'abc'); await p.locator('#oW').blur(); await meldung('Bitte eine Zahl eingeben'); A.equal(await p.inputValue('#oW'), '100');
    // iPhone: Der Knopf nimmt dem Feld den Fokus nicht vorher weg
    await p.fill('#oW', '80'); await p.evaluate(() => document.querySelector('nav [data-v=plans]').click()); A.equal(await wo(), 'plans');
    // Vergangener Tag im Kalender nennt das Datum
    await act('ntNeu', { v: String(new Date('2026-12-09T00:00:00+01:00').getTime()) }); A.match(await p.textContent('#bd'), /Mittwoch, 9\. Dezember/); await passt('Was hast du trainiert'); await p.click('#bd [data-a=close]');
    // Eigene Übung umbenennen und löschen. Alte Trainings behalten den Namen
    await p.click('.kachel >> nth=0'); await passt('Plan langer Tag'); await p.click('main [data-a=addItem]'); await p.fill('#exq', 'eigene'); await passt('Übung wählen'); A.equal(await p.locator('#bd [data-a=exEdit]').count(), 1); await p.click('#bd [data-a=exEdit]');
    await p.fill('#nxn', '<b>Meine</b> Übung'); await p.click('#nxm [data-m="Waden"]'); await passt('Übung ändern'); await p.click('#nxOk'); A.deepEqual((await S()).exercises.filter(x => x.id === 'c_x').map(x => [x.name, x.muscle]), [['<b>Meine</b> Übung', 'Waden']]); A.match(await p.textContent('main'), /<b>Meine<\/b> Übung/);
    await p.click('main [data-a=editItem] >> nth=1'); await p.click('#bd [data-a=exEdit]'); await p.click('#bd [data-a=exWeg]'); A.match(await p.textContent('#bd'), /<b>Meine<\/b>.*und aus deinem Plan/); await halten();
    A.equal((await S()).plans[0].days[0].items.length, 2); await p.click('.toast.rueck button'); A.deepEqual((await S()).plans[0].days[0].items.map(x => x.exId), d.items.map(x => x.exId));
    await act('exEdit', { v: 'c_x' }); await p.click('#bd [data-a=exWeg]'); await halten(); await p.click('main [data-a=addItem]'); await p.fill('#exq', 'meine'); A.equal(await p.locator('#exl [data-pick]').count(), 0); await p.click('#bd [data-a=close]');
    await act('hOpen', { v: 'w0' }); A.match(await p.textContent('main'), /<b>Meine<\/b> Übung/); await act('exEdit', { v: 'bench' }); A.equal(await p.locator('#bd').count(), 0);
    // „Weiter“ passt in eine Zeile, der laufende Name neben die Uhr
    await act('startDay', { p: pl.id, d: d.id }); await p.evaluate(() => EISEN.closeSheet(true)); for (let i = 0; i < 4; i++) await p.click('main .fertig'); A.match(await p.textContent('main .fertig'), /^Weiter: [^(]*$/); A(await p.evaluate(() => { const w = document.querySelector('.wei'); return w.offsetHeight < 40 && w.scrollWidth <= w.clientWidth; }), 'Weiter in einer Zeile'); await passt('Weiter');
    await act('tab', { v: 'plans' }); await passt('Läuft'); A((await p.locator('.pill').boundingBox()).height < 60);
    // „Dein Name“ nur ohne Konto
    await act('sub', { v: 'settings' }); A.equal(await p.locator('#sName').count(), 1);
    A.deepEqual(errs, []); await c.close(); console.log('ok  ', width);
  }));
  await b.close(); console.log('OK');
})().catch(e => { console.error('FEHLER', e); process.exit(1); });
