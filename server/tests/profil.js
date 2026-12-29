// Profil-Seite und Profil eines Freundes: Woche, Rekord, letztes Training, stärkste Übungen, Gewicht. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch(), D = 864e5, MI = new Date('2026-12-23T21:00:00+01:00').getTime();
  const wo = (tage, kg, prs = [], exId = 'bank') => ({ id: 'w' + tage, planId: 'p', dayId: 'd', name: 'Push', planName: 'P', start: MI - tage * D, end: MI - tage * D + 36e5, prs, entries: [{ id: 'e' + tage, exId, repMin: 8, repMax: 12, rest: 90, note: '', sets: [{ w: kg, r: 10, type: 'N', rpe: null, done: true }] }] });
  for (const width of [320, 390]) {
    const c = await b.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    const p = await c.newPage(), errs = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(MI);
    await p.goto(URL); const leer = await p.evaluate(() => JSON.parse(window.__eisenExport()));
    const zeige = async (x, t = MI) => {
      await p.clock.setFixedTime(t);
      await p.evaluate(s => { localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, { ...leer, ...x, updatedAt: MI + 1e9 });
      await p.reload(); await p.click('.tabs .mitte');await p.click('#bd [data-v=tools]');
      A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf');
      return (await p.textContent('main')).replace(/\s+/g, ' ');
    };
    A.match(await zeige({}), /Nach deinem ersten Training/); A.equal(await p.locator('.pz').count(), 0); A.equal(await p.locator('.ft.leer .mot').count(), 1);
    // Verglichen wird mit demselben Stand der Vorwoche: Das Training vom letzten Freitag (vor 5 Tagen) zählt noch nicht.
    const ws = [wo(40, 80), wo(8, 90), wo(5, 95), wo(1, 100, [{ exId: 'bank', kind: '1RM', v: 100, txt: '100 kg × 8 → 126,7 kg' }])], body = [{ t: MI - 30 * D, w: 84 }, { t: MI - D, w: 82.5 }];
    let t = await zeige({ workouts: ws, body });
    A.match(t, /82,5 kg1\.000 kgDiese Woche100 kg mehr100 kgRekord8-mal BankdrückenEntwicklungGewicht 82,5 kg, 1,5 kg weniger seit 23\. NovemberKraft \d+ % mehr als im NovemberAnmelden oder registrieren$/);
    // Nur das Wichtigste: zwei Werte, das Level als Medaille auf dem Foto, die Entwicklung als Kurve, abgemeldet eine Zeile. Alles andere hinter dem Zahnrad, keine Gruppen
    A.deepEqual(await p.evaluate(() => [document.querySelectorAll('.werte>*').length, document.querySelectorAll('main .tool').length, document.querySelectorAll('main .pz').length, document.querySelectorAll('.entw svg').length]), [2, 1, 0, 1]);
    // Ruhig: Das Foto beginnt ganz oben und geht über die ganze Breite, alle Werte haben dieselbe Größe und stehen auf einer Höhe
    A.deepEqual(await p.evaluate(() => { const q = document.querySelector('.ft').getBoundingClientRect(), d = [...document.querySelectorAll('.werte .d')]; return [q.top, q.left, q.width === innerWidth, new Set(d.map(x => getComputedStyle(x).fontSize)).size, new Set(d.map(x => Math.round(x.getBoundingClientRect().top))).size]; }), [0, 0, true, 1, 1]);
    for (const v of ['account', 'settings']) A(await p.locator(`main [data-a=sub][data-v=${v}]`).count(), v);
    await p.click('.werte [data-a=exStat]'); A.equal(await p.inputValue('#stSel'), 'bank'); A.match((await p.textContent('main')).replace(/\s+/g, ' '), /Am stärksten verbessert[^+]*in 4 Wochen\+25 %/);
    await p.click('.tabs .mitte');await p.click('#bd [data-v=tools]'); await p.click('main [data-v=settings]'); for (const v of ['me', 'account', 'backup', 'push']) A(await p.locator(`main [data-a=sub][data-v=${v}]`).count(), v); for (const v of ['shOpen', 'tour', 'privacy']) A(await p.locator(`main [data-a=${v}]`).count(), v);
    // Montag ohne Training: die letzte Woche steht vorn
    t = await zeige({ workouts: ws, body }, MI + 5 * D); A.match(t, /1\.000 kgLetzte Woche850 kg weniger/);
    // Nur Körpergewicht: Sätze statt Kilo
    t = await zeige({ workouts: [wo(8, 0, [], 'klimmzug'), wo(1, 0, [], 'klimmzug')], body: [] }); A.match(t, /1 SatzDiese Wochewie in der Woche davor/);
    // Profil eines Freundes: gleicher Aufbau, aber nur mit dem, was freigegeben ist
    await p.route(URL, async r => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace(/\nconst X = \{ step/, '\nconst X = window.__X = { step').replace('\nfunction jpegOk(', '\nwindow.__jpegOk = jpegOk;\nfunction jpegOk(') }); });
    const alles = ['train', 'plan', 'erfolge', 'termine', 'age', 'h', 'kg'], kopf = () => p.locator('.werte>:has-text("Woche")').count();
    await zeige({ workouts: ws, body, me: { bday: '1996-05-12', sex: 'm', h: 182, aim: '' }, plans: [{ id: 'p', name: 'Winterplan', days: [{ id: 'd', name: 'Push', items: [{ id: 'i', exId: 'bank', sets: 3, repMin: 8, repMax: 10 }] }] }] });
    const freund = async (has, x = {}) => {
      await p.evaluate(([has, x]) => { const E = window.EISEN; window.__X.fr = { friends: [{ id: 'f', username: 'bob_mit_langem_namen', bio: '', pic: '', tr: has.length ? E.readTraining(JSON.parse(JSON.stringify(E.trainingPayload(1e6, new Set(has))))) : null, ...x }], incoming: [], outgoing: [] }; E.A.frOpen({ v: 'f' }); }, [has, x]);
      A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf Freund'); A.equal(await p.locator('[data-a=back]').count(), 1); A.equal(await p.locator('[data-a=frDel]').count(), 1);
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/freund-${has.join('_') || 'nichts'}-${width}.png`, fullPage: true });
      return (await p.textContent('main')).replace(/\s+/g, ' ');
    };
    // Kilo des Freundes, angezogen und gefärbt, nur mit Freigabe
    await freund(['level', 'kilo']); await p.waitForFunction(() => (document.querySelector('.muk canvas.mu')?.dataset.da || '').endsWith('|blau|')); A.equal(await p.textContent('.muk .lbl'), 'Kilo'); await freund(['level']); A.equal(await p.locator('.muk').count(), 0);
    await p.evaluate(() => { const E = window.EISEN; window.__X.fr.friends[0].tr = E.readTraining({ v: 1, i: { level: 214, kilo: { st: [3, 2, 4, 3, 2, 2], f: 'gold', k: ['krone', 'kette', 'bandagen.rot', '<b>'] } } }); E.A.frOpen({ v: 'f' }); });
    await p.waitForFunction(() => (document.querySelector('.muk canvas.mu')?.dataset.da || '').includes('|gold|bandagen.rot,kette,krone')); if (process.env.SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.SHOTS}/freundkilo-${width}.png` }); }
    t = await freund(alles);
    A.match(t, /30 Jahre, 182 cm, 82,5 kg.*1\.000 kgDiese Woche100 kg mehr.*100 kgRekord8-mal Bankdrücken.*Letztes TrainingPush, gestern1\.000 kg.*verbessert.*Bankdrücken.*\+25 %.*Trainings?.*insgesamt.*Dezember.*Rekorde1 insgesamt.*Aktueller PlanWinterplan/i);
    A.equal(await kopf(), 1); A.equal(await p.locator('main [data-a=stTab], main [data-a=exStat], main [data-a=hOpen]').count(), 0);
    await p.click('.pz[data-a=frTr]'); A.match(await p.textContent('main'), /Dienstag, 22\. Dezember/); await p.click('[data-a=back]');
    t = await freund(['train']); A.equal(await kopf(), 1); A.doesNotMatch(t, /Rekord|Jahre|Winterplan3|Aktueller Plan|82,5/); A.match(t, /Letztes TrainingPush/);
    t = await freund(['erfolge']); A.equal(await kopf(), 0); A.match(t, /insgesamt.*Rekorde1 insgesamt/); A.match(t, /100 kg/); A.doesNotMatch(t, /Diese Woche|Letztes Training|verbessert|1\.000/); A.equal(await p.locator('.cal').count(), 0);
    t = await freund(['age']); A.match(t, /30 Jahre/); A.doesNotMatch(t, /\d kg|\d cm|Diese Woche|Letztes/);
    A.match(await freund([]), /sobald bob_mit_langem_namen/);
    t = await freund(alles, { neu: true }); A.match(t, /neuen Schlüssel/); A.doesNotMatch(t, /Diese Woche|Rekord/);
    // Manipulierter Freund: HTML in jedem Text, falsche Typen, reservierte Namen. Nichts davon darf als HTML ankommen.
    const boese = '"><img src=x onerror=window.__pwn=1><b id=pwn>_\'`&', min = t => Math.round(t / 6e4);
    const roh = { v: 1, x: [boese, '__proto__', 'constructor'], p: [boese, [[boese, [[0, boese, boese, 9]]]]], i: { age: boese, h: boese, kg: boese, goal: boese, exp: boese }, e: [boese, boese, boese, [[boese, boese, min(MI - D)], [boese, boese, min(MI - 2 * D)]]], t: [[min(MI + D), boese, boese, boese]],
      w: [40, 1].map(d => [min(MI - d * D), boese, boese, boese, [0, 1, 2].map(k => [k, [[boese, 90 - d, 10], ['N', 90 - d, 10], ['N', boese, boese]]])]) };
    t = await freund([], { username: boese.slice(0, 60), bio: boese, id: 'f', tr: await p.evaluate(o => window.EISEN.readTraining(JSON.parse(o)), JSON.stringify(roh)) });
    A.match(t, /verbessert(constructor|__proto__|"><img)/); A.match(t, /<img src=x/);
    const sauber = async () => A.deepEqual(await p.evaluate(() => [document.querySelectorAll('#pwn, img[src=x], [onerror]').length, window.__pwn || 0, ({}).v === undefined]), [0, 0, true]);
    await sauber(); await p.click('.pz[data-a=frTr]'); await sauber(); await p.click('[data-a=back]');
    // Der Name steht immer in einer Zeile und füllt die Breite, auch der längste erlaubte
    for (const n of ['bob', 'hansi__67', 'w'.repeat(20), 'mm_mm_mm_mm_mm_mm_mm', 'i'.repeat(20)]) {
      await freund(alles, { username: n });
      const [z, r, hh, fs] = await p.evaluate(() => { const h = document.querySelector('.ft h1'), g = document.createRange(); g.selectNodeContents(h); const q = g.getBoundingClientRect(); return [g.getClientRects().length, q.right, h.scrollWidth - h.clientWidth, parseFloat(getComputedStyle(h).fontSize)]; });
      A(z === 1 && r <= width - 19 && hh <= 1 && fs >= 17, `${n}: ${z} Zeilen, rechts ${r}, Schrift ${fs}`);
    }
    await freund(alles, { username: 'bob' }); A.equal(await p.locator('.ft.leer .mot').count(), 1); A.equal(await p.locator('.ava').count(), 0);
    // Profilbild groß ansehen
    const bild = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#8A6'; g.fillRect(0, 0, 160, 160); g.fillStyle = '#EDC'; g.arc(80, 70, 40, 0, 7); g.fill(); return c.toDataURL('image/jpeg', .8).split(',')[1]; });
    // Nur echte JPEGs mit vernünftigen Maßen: kein anderes Format, zu groß, riesige Maße im Kopf, abgeschnitten
    A.deepEqual(await p.evaluate(b => {
      const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)), k = u.findIndex((x, i) => x === 255 && u[i + 1] === 0xC0), x = u.slice(), f = window.__jpegOk; x[k + 5] = x[k + 7] = 255;
      return [f(u, 40000), f(u, 100), f(x, 40000), f(u.slice(0, 40), 40000), f(new TextEncoder().encode('<svg onload=1>'.repeat(9)), 40000)];
    }, bild), [true, false, false, false, false]);
    await freund([]); A.equal(await p.locator('[data-a=picBig]').count(), 0);
    await freund(alles, { pic: bild }); await p.click('[data-a=picBig]'); A.equal(await p.locator('.ft.klein .hg').count(), 1); A((await p.locator('.foto .ava img').boundingBox()).width > width * .7); A.equal(await p.locator('.foto [data-a=picOpen]').count(), 0);
    await p.click('.foto [data-a=close]'); await freund(alles, { pic: bild, big: bild }); A.deepEqual(await p.evaluate(() => { const q = document.querySelector('.ft .ava img').getBoundingClientRect(); return [q.left, q.top, q.width === innerWidth]; }), [0, 0, true]);
    await freund([], { username: boese, pic: bild }); await p.click('[data-a=picBig]'); await sauber();
    if (process.env.SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.SHOTS}/foto-${width}.png` }); }
    await p.click('.foto [data-a=close]'); A.equal(await p.locator('#bd').count(), 0);
    A.deepEqual(errs, []); await c.close();
  }
  console.log('OK'); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
