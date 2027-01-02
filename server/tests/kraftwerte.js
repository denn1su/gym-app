// Kraftwerte: geschätztes Maximum je Übung, Einordnung nach Körpergewicht, fehlende Angaben, unter 18, Wege, Englisch. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/', DAY = 864e5;
(async () => {
  const b = await chromium.launch(), JETZT = new Date(2026, 11, 24, 12).getTime(), T = d => JETZT - d * DAY;
  const satz = (w, r, x) => ({ type: 'N', w, r, done: true, ...x });
  const tr = (d, ...e) => ({ id: 't' + d, name: 'Training', start: T(d), end: T(d) + 36e5, prs: [], entries: e.map(([exId, ...sets]) => ({ exId, sets })) });
  const M = { bday: '1996-01-01', sex: 'm', h: 180, aim: '' };
  const training = [
    tr(200, ['bank', satz(120, 5)]), // zu alt, zählt nicht mehr
    tr(9, ['bank', satz(60, 25), satz(80, 8), satz(140, 3, { type: 'W' }), satz(150, 1, { done: false })], ['squat', satz(100, 6)], ['bank_kh', satz(30, 10)]),
    tr(2, ['bank', satz(80, 6)], ['kreuzheben', satz(235, 1)], ['klimmzug', satz(0, 9)], ['dips_b', satz(0, 12), satz(10, 8)], ['beinpresse', satz(100, 20)], ['selbst', satz(20, 10)]),
  ];
  for (const width of [320, 390]) {
    const c = await b.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin', reducedMotion: 'reduce' }), p = await c.newPage(), errs = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(JETZT);
    const lade = async (x = {}, l = 'de') => {
      await p.route(URL, r => r.fulfill({ contentType: 'text/html', body: '' }), { times: 1 }); await p.goto(URL);
      await p.evaluate(([x, l]) => { localStorage.setItem('eisen.sprache', l); const s = { v: 1, updatedAt: 1, ...x }; localStorage.setItem('eisen.v1', JSON.stringify(s)); }, [{ workouts: training, body: [{ t: T(3), w: 85 }], me: M, ...x }, l]); await p.goto(URL);
    };
    const text = async (s = 'main') => (await p.textContent(s)).replace(/\s+/g, ' '), auf = () => p.evaluate(() => { EISEN.go('home'); EISEN.A.kwAuf(); }), wo = () => p.evaluate(() => EISEN.UI.r);
    const zeile = id => text(`main [data-v=${id}]`), voll = id => p.$$eval(`main [data-v=${id}] .kwb b`, l => l.map(x => parseInt(x.style.width)));
    const bild = async n => { A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf ' + n); if (process.env.SHOTS) { await p.waitForTimeout(600); await p.screenshot({ path: `${process.env.SHOTS}/${n}-${width}.png`, fullPage: true }); } };

    await lade(); await p.click('.tabs [data-a=alles]'); await p.click('#bd [data-n=Kraftwerte]'); await p.waitForFunction(() => EISEN.UI.r === 'werte');
    // 80 × (1 + 8 ÷ 30) = 101,3 von 1,56 × 85 = 132,6: 76 %. Bis 80 % fehlen 4,75, aufgerundet 5 kg
    A.match(await zeile('bank'), /101,3 kg.*Fortgeschritten.*Noch 5 kg bis „Stark“/); A.deepEqual(await voll('bank'), [100, 100, 82, 0, 0]);
    A.match(await zeile('squat'), /120 kg.*Fortgeschritten/); A.match(await zeile('kreuzheben'), /235 kg.*Sehr stark.*Niveau von Wettkämpfen/); A.deepEqual(await voll('kreuzheben'), [100, 100, 100, 100, 100]);
    A.equal(await p.locator('main .kwz').count(), 3);
    A.match(await zeile('bank_kh'), /Aus 30 kg × 10 je Hantel.*40 kg/); A.match(await zeile('klimmzug'), /Meiste Wiederholungen.*9 Wdh\./); A.match(await zeile('dips_b'), /Meistes Zusatzgewicht.*\+10 kg × 8/); A.match(await zeile('beinpresse'), /Grob geschätzt aus 100 kg × 20/);
    await bild('kraftwerte');
    // Zur Übung und zurück, ohne dass sich die Wege im Kreis drehen
    await p.click('main [data-v=bank]'); A.equal(await wo(), 'stats'); A.match(await text('.kwk'), /Für dein Körpergewicht.*Fortgeschritten/); await bild('uebung');
    await p.click('[data-a=back]'); A.equal(await wo(), 'werte'); await p.click('main [data-v=squat]'); await p.click('.kwk'); A.equal(await wo(), 'werte'); await p.click('main [data-v=bank]'); await p.click('[data-a=back]'); await p.click('[data-a=back]'); A.notEqual(await wo(), 'werte');
    await p.click('.tabs [data-v=home]'); A.equal(await wo(), 'home');
    // Maßstab: mehr Körpergewicht, Frau, Divers, Alter
    const stand = async x => { await lade(x); await auf(); return +(await p.evaluate(() => { const l = [...document.querySelectorAll('main [data-v=bank] .kwb b')].map(x => parseFloat(x.style.width) / 100); return l.reduce((a, b) => a + b, 0); })).toFixed(2); };
    const s85 = await stand({}), s110 = await stand({ body: [{ t: T(3), w: 110 }] }), s60 = await stand({ me: { ...M, bday: '1962-01-01' } }), d = await stand({ me: { ...M, sex: 'd' } }), w = await stand({ me: { ...M, sex: 'w' } });
    A(s110 < s85 && s85 < s60, 'Gewicht und Alter zählen'); A(s85 < d && d <= w, 'Divers liegt dazwischen');
    // Gerät gewechselt: kein Vergleich mehr
    await lade(); await p.evaluate(() => { const s = JSON.parse(__eisenExport()); s.exercises.find(e => e.id === 'bank').eq = 'ma'; s.updatedAt = Date.now() + 1000; localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }); await p.reload(); await auf(); A.equal(await p.locator('main .kwz').count(), 2); A.match(await zeile('bank'), /101,3 kg/);
    // Angaben fehlen: einmal eintragen, danach steht die Einordnung da
    await lade({ me: { bday: '', sex: '', h: null, aim: '' }, body: [] }); await auf(); A.match(await text(), /fehlt noch: Geschlecht und Gewicht\. Freunde sehen es nicht/); A.equal(await p.locator('main .kwz').count(), 0); await bild('fehlt');
    await p.click('[data-a=kwMe]'); await p.click('[data-a=mePick][data-v=m]'); await p.fill('#meW', '85'); await p.click('[data-a=meSave]'); A.equal(await wo(), 'werte'); A.equal(await p.locator('main .kwz').count(), 3);
    await p.evaluate(() => { EISEN.go('tools'); EISEN.A.sub({ v: 'me' }); }); await p.click('[data-a=meSave]'); A.equal(await wo(), 'tools');
    // Unter 18 nur die Schätzung, ohne Training der leere Zustand
    await lade({ me: { ...M, bday: '2010-01-01' } }); await auf(); A.match(await text(), /Unter 18 ordnet/); A.equal(await p.locator('main .kwz').count(), 0); A.match(await zeile('bank'), /101,3 kg/);
    await lade({ workouts: [] }); await auf(); A.match(await text(), /Nach deinem ersten Training/); await bild('leer');
    // Namen eigener Übungen sind nur Text
    await lade(); await p.evaluate(() => { const s = JSON.parse(__eisenExport()); s.exercises.push({ id: 'selbst', name: '<img src=x onerror=alert(1)>', muscle: 'Brust' }); s.updatedAt = Date.now() + 1000; localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }); await p.reload(); await auf(); A.equal(await p.locator('main img[src=x]').count(), 0); A.match(await zeile('selbst'), /<img src=x/);
    // Freunde bekommen nichts davon
    A.doesNotMatch(await p.evaluate(() => JSON.stringify(EISEN.shareInfo())), /101|kraft|stufe/i);
    // Tour und Englisch
    await lade({}, 'en'); await auf(); const e = await text(); A.match(e, /For your body weight.*101\.3 kg.*Advanced.*5 kg to go until “Strong”/); A.doesNotMatch(e, /[äöüß]|\bbis\b|\bAus\b|\bOff\b/); await bild('englisch');
    A.deepEqual(errs, []); await c.close(); console.log(`ok   ${width} px`);
  }
  await b.close(); console.log('OK');
})().catch(e => { console.error(e.stack.slice(0, 900)); process.exit(1); });
