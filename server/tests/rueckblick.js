// Rückblick: Zahlen für Monat und Jahr, Auswahl, was auf dem Bild steht, Teilen und Speichern, Glocke, Mitteilung, manipulierte Angaben. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw'), A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS, z = s => new Date(s).getTime();
let nr = 0;
const wo = (tag, saetze, prs = []) => ({ id: 'w' + ++nr, planId: null, dayId: null, name: 'Push', planName: '', start: z(tag + 'T18:00:00'), end: z(tag + 'T19:00:00'), prs, entries: saetze.map(([exId, w, r, art = 'N'], i) => ({ id: 'e' + nr + i, exId, repMin: 8, repMax: 12, rest: 90, note: 'geheime Notiz', sets: [{ w, r, type: art, rpe: null, done: true }] })) });
process.env.TZ = 'Europe/Berlin';
(async () => {
  const b = await chromium.launch(), errs = [];
  await Promise.all([[390, 844], [320, 568]].map(async ([width, height]) => {
    const c = await b.newContext({ viewport: { width, height }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin', acceptDownloads: true });
    await c.addInitScript(() => {
      const s = sessionStorage.getItem('stand'); if (s) { localStorage.setItem('eisen.v1', s); sessionStorage.removeItem('stand'); }
      // Merkt sich, was auf Leinwände geschrieben und was geteilt wird
      window.TXT = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { if (this.canvas.height === 1920) window.TXT.push(t); return f.call(this, t, ...r); };
      if (!sessionStorage.getItem('ohne')) { navigator.canShare = o => !!(o && o.files); navigator.share = async o => { window.TEIL = o.files.map(f => [f.name, f.type, f.size > 5000]); if (window.NEIN) throw Object.assign(Error('x'), { name: window.NEIN }); }; }
    });
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(z('2027-01-03T12:00:00')); await p.goto(URL);
    const leer = await p.evaluate(() => JSON.parse(window.__eisenExport())); A.deepEqual(leer.settings.bild, ['tr', 'kg', 'rek', 'level'], 'der Name ist nicht vorausgewählt');
    const setz = async x => { await p.evaluate(s => sessionStorage.setItem('stand', JSON.stringify(s)), { ...leer, ...x, updatedAt: Date.now() + 1e12 }); await p.reload(); await p.waitForSelector('.tabs'); };
    const auf = k => p.evaluate(k => { window.TXT = []; window.EISEN.A.rkOpen(k ? { v: k } : {}); }, k), fertig = () => p.waitForSelector('.rkb img'), txt = () => p.evaluate(() => window.TXT), titel = () => p.textContent('.blatt h2');
    const passt = async n => { A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zu breit: ' + n); if (SHOTS) await p.screenshot({ path: `${SHOTS}/rueck-${n}-${width}.png` }); };
    // Ohne Training: ein Hinweis, kein Bild
    await auf(); A.match(await p.textContent('main'), /Nach deinem ersten Training/); A.equal(await p.locator('.rkb').count(), 0);
    const rek = (exId, v) => ({ exId, kind: 'Gewicht', v, txt: v + ' kg' });
    const W = [wo('2025-12-10', [['bank', 50, 10]]), wo('2026-11-30', [['bank', 60, 10]], [rek('bank', 60)]), wo('2026-12-01', [['bank', 200, 5, 'W'], ['bank', 65, 10]], [rek('bank', 65)]), wo('2026-12-08', [['bank', 70, 10], ['latzug', 40, 10]], [rek('bank', 70)]), wo('2026-12-31', [['latzug', 45, 10]], [rek('latzug', 45)])];
    const koerper = { me: { bday: '1990-05-05', sex: 'm', h: 187, aim: '' }, body: [{ t: z('2026-12-05T12:00:00'), w: 93.7 }], meas: [{ id: 'm1', t: z('2026-12-05T12:00:00'), waist: 88.8 }] };
    await setz({ workouts: W, ...koerper, settings: { ...leer.settings, name: 'Dennis' } });
    // Anfang Januar geht es um den Dezember. Aufwärmsätze zählen nicht, Grenzen der Monate stimmen
    await auf(); await fertig(); A.equal(await titel(), 'Dezember 2026'); let t = await txt();
    for (const x of ['DEZEMBER', '2026', 'Mein Monat', '3', 'Trainings', '2.200 KG', 'bewegt', 'Rekorde', 'Stärker geworden', '+10', '70 KG', '+5', '45 KG', 'EISENTO']) A(t.includes(x), `${x} fehlt: ${t}`);
    A(!t.some(x => /Dennis|93,7|88,8|187|1990|geheim|^200 KG/.test(x)), 'zu viel auf dem Bild: ' + t); await passt('monat');
    A.equal(await p.evaluate(async () => { const i = document.querySelector('.rkb img'); await i.decode(); return i.naturalWidth + 'x' + i.naturalHeight; }), '1080x1920');
    // Teilen gibt genau eine Bilddatei weiter. Abbrechen meldet nichts, ein Fehler schon
    await p.click('[data-a=rkTeil]'); A.deepEqual(await p.evaluate(() => window.TEIL), [['Eisento-2026-12.png', 'image/png', true]]);
    await p.evaluate(() => { window.NEIN = 'AbortError'; }); await p.click('[data-a=rkTeil]'); await p.waitForTimeout(100); A.equal(await p.locator('.toast').count(), 0); await p.evaluate(() => { window.NEIN = 'NotAllowedError'; }); await p.click('[data-a=rkTeil]'); A.match(await p.textContent('.toast'), /nicht geklappt/);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=rkSichern]')]); A.equal(dl.suggestedFilename(), 'Eisento-2026-12.png');
    // Abwählen nimmt es vom Bild, der Name kommt erst nach einem Tipp, die Wahl bleibt gespeichert
    const zeig = async v => { await p.evaluate(() => { window.TXT = []; }); await p.click(`[data-a=rkZeig][data-v=${v}]`); await fertig(); return txt(); };
    t = await zeig('kg'); A(!t.includes('bewegt')); t = await zeig('rek'); A(!t.some(x => /Rekord|Stärker| KG/.test(x)), String(t)); t = await zeig('level'); A(!t.some(x => /^Level/.test(x))); t = await zeig('tr'); A.deepEqual(t.filter(x => x !== 'EISENTO').sort(), ['2026', 'DEZEMBER', 'Mein Monat']);
    t = await zeig('name'); A(t.includes('Dennis') && !t.includes('Mein Monat')); A.deepEqual(await p.evaluate(() => JSON.parse(window.__eisenExport()).settings.bild), ['name']); await passt('wenig');
    // Blättern nur zwischen Zeiträumen mit Training, Jahr und zurück
    await p.click('[data-a=rkGeh][data-v="-1"]'); A.equal(await titel(), 'November 2026'); await p.click('[data-a=rkGeh][data-v="-1"]'); A.equal(await titel(), 'Dezember 2025'); A(await p.isDisabled('[data-a=rkGeh][data-v="-1"]'));
    await p.click('[data-a=rkArt][data-v=j]'); A.equal(await titel(), '2025'); await p.click('[data-a=rkGeh][data-v="1"]'); A.equal(await titel(), '2026'); await fertig(); await p.click('[data-a=rkArt][data-v=m]'); A.equal(await titel(), 'Dezember 2026');
    await setz({ workouts: W }); await auf('2026'); await fertig(); t = await txt(); for (const x of ['Mein Jahr', '4', '+20', '70 KG', '2.800 KG']) A(t.includes(x), `${x} fehlt: ${t}`); await passt('jahr'); await p.click('[data-a=rkGross]'); await p.waitForSelector('#bd .rkg'); await p.click('#bd [data-a=close]');
    // Aus dem Kalender mit dem Monat, der dort zu sehen ist, und zurück
    await p.evaluate(() => { window.EISEN.UI.mon = -2; window.EISEN.go('history'); }); await p.click('[data-a=rkOpen]'); A.equal(await titel(), 'November 2026'); await p.click('[data-a=back]'); A.equal(await p.evaluate(() => window.EISEN.UI.r), 'history');
    // Glocke: Monat und Jahr je einmal, ein Tipp öffnet das Bild. Nach der ersten Woche nichts mehr
    await p.evaluate(() => window.EISEN.A.glocke()); A.equal(await p.locator('[data-v="rueck:2026-12"][data-a=glGo]').count(), 1); await p.click('[data-a=glGo][data-v="rueck:2026"]'); A.equal(await titel(), '2026');
    A.deepEqual(await p.evaluate(() => [Date.now(), new Date(2027, 0, 8, 12).getTime(), new Date(2027, 0, 1, 9).getTime(), new Date(2027, 1, 2, 12).getTime()].map(t => window.EISEN.rkFertig(t).map(x => x.k).join())), ['2026-12,2026', '', '', '']);
    // Mitteilung: am Ersten um 10 Uhr, nur mit „Erfolge“ und nur, wenn es Trainings gab
    const push = x => p.evaluate(x => window.EISEN.pushListe(x).filter(y => y.tag.startsWith('rueck-')).map(y => [y.tag, y.at, y.title, y.go]), x);
    A.deepEqual(await push({ erfolge: true }), []); await p.clock.setFixedTime(z('2026-12-31T12:00:00'));
    A.deepEqual(await push({ erfolge: true }), [['rueck-2026', z('2027-01-01T10:00:00'), 'Dein Rückblick 2026 ist fertig', 'rueck:2026']]); A.deepEqual(await push({ erfolge: false }), []);
    await p.clock.setFixedTime(z('2026-11-30T20:00:00')); A.deepEqual(await push({ erfolge: true }), [['rueck-2026-11', z('2026-12-01T10:00:00'), 'Dein Rückblick für November ist fertig', 'rueck:2026-11']]);
    // Unbekannte Zeiträume und fremder Text richten nichts an
    await p.clock.setFixedTime(z('2027-01-03T12:00:00')); for (const k of ['', '<b>', '2099-01', '2026-13', '__proto__']) { await p.evaluate(k => window.EISEN.rkAuf(k), k); A.equal(await titel(), 'Dezember 2026', k); }
    const boese = '<img src=x onerror=window.PWN=1>';
    await setz({ workouts: [wo('2026-12-02', [['c_x', 30, 8]])], exercises: [...leer.exercises, { id: 'c_x', name: boese, muscle: 'Brust', custom: true }], settings: { ...leer.settings, name: boese, bild: ['name', 'rek', boese, 7, 'kg', 'kg'] } });
    A.deepEqual(await p.evaluate(() => JSON.parse(window.__eisenExport()).settings.bild), ['kg', 'rek', 'name']); await auf(); await fertig(); A.equal(await p.evaluate(() => window.PWN), undefined); A((await txt()).includes('Schwerste Gewichte')); await passt('boese');
    for (const x of ['x', null, 5, {}]) { await setz({ settings: { ...leer.settings, bild: x } }); A.deepEqual(await p.evaluate(() => JSON.parse(window.__eisenExport()).settings.bild), ['tr', 'kg', 'rek', 'level']); }
    // Ohne Gewicht zählen Sätze. Kann der Browser nicht teilen, bleibt „Bild speichern“
    await p.evaluate(() => sessionStorage.setItem('ohne', '1')); await setz({ workouts: [wo('2026-12-02', [['bank', null, 12], ['bank', null, 10]])] }); await auf(); await fertig(); t = await txt(); A(t.includes('Sätze') && !t.includes('bewegt')); A.equal(await p.locator('[data-a=rkSichern]').count(), 1); A.equal(await p.locator('[data-a=rkTeil]').count(), 0);
    // Englisch
    await p.evaluate(() => localStorage.setItem('eisen.sprache', 'en')); await setz({ workouts: W }); await auf(); await fertig(); t = await txt(); for (const x of ['DECEMBER', 'My month', 'Workouts', 'lifted', 'Bench press']) A(t.includes(x), `${x} fehlt: ${t}`); await passt('en');
    await c.close(); console.log(`ok   ${width} px`);
  }));
  A.deepEqual(errs, []); await b.close(); console.log('OK');
})().catch(e => { console.error(process.env.SPUR ? e.stack : e.message); process.exit(1); });
