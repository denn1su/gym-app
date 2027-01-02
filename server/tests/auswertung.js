// Tagesauswertung der Kalorien: Bewertung fürs Ziel, Seite, Info einmal am Tag, Glocke. Die Uhr ist gestellt.
// Braucht einen Server für docs/: python3 -m http.server 8098 -d docs
const { chromium } = require('./pw'), B = 'http://localhost:8098/';
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FEHLER', n); if (!c) process.exitCode = 1 };
const X = '<img src=x onerror="window.PWN=1">', D = i => `2026-03-${String(i).padStart(2, '0')}`;
(async () => {
  const br = await chromium.launch(), errs = [];
  // o: aim, bday, w (Gewicht), kcal, ew (Ziel). e: Tage mit [kcal, Eiweiß]. zeit: Uhrzeit am 12. März
  const mk = async (o, e, zeit = '21:30', breit = 390) => {
    const c = await br.newContext({ viewport: { width: breit, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', timezoneId: 'Europe/Berlin', locale: 'de-DE' }), p = await c.newPage();
    p.setDefaultTimeout(8000); p.on('pageerror', x => errs.push(x.message)); await p.clock.setFixedTime(new Date(`2026-03-12T${zeit}:00+01:00`)); await p.goto(B);
    await p.evaluate(([o, e]) => {
      const s = JSON.parse(window.__eisenExport()); Object.assign(s.me, { bday: o.bday || '1995-01-01', sex: 'm', h: 180, aim: o.aim || '' }); s.body = [{ t: Date.now(), w: o.w || 80 }];
      s.diet = { on: !o.aus, kcal: o.kcal === undefined ? 2000 : o.kcal, ew: o.ew === undefined ? 100 : o.ew, alltag: '' };
      s.eaten = e.flatMap(([d, k, ew], i) => [{ id: 'a' + i, d, m: 1, name: o.name || 'Essen', g: 100, kcal: k, ew, kh: 200, fe: 50, ml: 0, por: 1 }, { id: 'b' + i, d, m: 3, tr: 1, name: 'Wasser', g: 1500, kcal: 0, ew: 0, kh: 0, fe: 0, ml: 1, por: 0 }]);
      s.updatedAt = Date.now() + 1e6; localStorage.setItem('eisen.v1', JSON.stringify(s)); const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k !== 'eisen.v1') f.call(this, k, v) };
    }, [o, e]);
    await p.reload(); return p;
  };
  const liste = (p, h = 21) => p.evaluate(h => window.EISEN.pushListe({ essen: true, essenH: h }), h), text = p => p.innerText('main'), titel = async (o, k, ew) => { const p = await mk(o, [[D(12), k, ew]]), l = await liste(p, 22); await p.context().close(); return l[0].title };
  const faelle = [['Abnehmen, im Rahmen', { aim: 'down' }, 1900, 100, 'Gut'], ['Abnehmen, etwas darüber', { aim: 'down' }, 2200, 100, 'Fast'], ['Abnehmen, weit darüber', { aim: 'down' }, 2600, 100, 'Nicht gut'], ['Abnehmen, viel zu wenig', { aim: 'down' }, 1300, 100, 'Nicht gut'], ['Abnehmen, zu wenig Eiweiß', { aim: 'down' }, 1900, 50, 'Fast'],
    ['Untergewicht: Abnehmen zählt nicht', { aim: 'down', w: 55 }, 1600, 100, 'Fast'], ['Zunehmen, zu wenig', { aim: 'up' }, 1800, 100, 'Fast'], ['Zunehmen, etwas darüber', { aim: 'up' }, 2250, 100, 'Gut'], ['Halten', {}, 2000, 95, 'Gut'], ['nur Eiweißziel', { kcal: null }, 3000, 40, 'Nicht gut'], ['ohne Ziel keine Bewertung', { kcal: null, ew: null }, 3000, 40, 'Dein Tag'], ['unter 18 keine Bewertung', { bday: '2010-01-01' }, 900, 10, 'Dein Tag']];
  (await Promise.all(faelle.map(([, o, k, ew]) => titel(o, k, ew)))).forEach((t, i) => ok(`${faelle[i][0]}: ${t}`, t.startsWith(faelle[i][4])));
  // Zeitpunkte und Text
  const p = await mk({ aim: 'down', name: X }, [[D(9), 2000, 100], [D(10), 1900, 100], [D(11), 2600, 60], [D(12), 1900, 100]], '20:30');
  { const l = await liste(p); console.log('     ', l[0].title, '|', l[0].body); ok('heute um 21 Uhr mit allen Werten', l[0].at === +new Date(D(12) + 'T21:00:00+01:00') && l[0].body === '1.900 von 2.000 kcal, 100 von 100 g Eiweiß, 200 g Kohlenhydrate, 50 g Fett, 1,5 l getrunken. Deine Kalorien passen. Eiweiß geschafft.');
    ok('danach höchstens drei Tage, mit Frage', l.length === 4 && l.slice(1).every(x => /noch nichts eingetragen\?/.test(x.title)) && new Set(l.map(x => x.tag)).size === 4);
    const m = await liste(p, 8); ok('morgens um den Tag davor', m[0].at === +new Date(D(13) + 'T08:00:00+01:00') && m[0].go === 'essen:' + D(12) && /^Gestern: 1\.900/.test(m[0].body)); }
  ok('Schalter aus: keine Info', (await p.evaluate(() => window.EISEN.pushListe({ essen: false, essenH: 21 }))).length === 0);
  // Tipp auf die Mitteilung, Seite
  await p.evaluate(d => window.EISEN.pushGo('essen:' + d), D(12)); { const t = await text(p); ok('Seite zeigt alles', /GUT FÜR DEIN ZIEL/i.test(t) && /1\.900 von 2\.000 kcal/.test(t) && /Getrunken\s*1,5 l/.test(t) && /Mittagessen/.test(t) && /3 von 4 Tagen/.test(t)); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/auswertung-gut.png', fullPage: true }) }
  await p.click('[data-a=fTag][data-v="-1"]'); { const t = await text(p); ok('Tag davor: nicht gut, mit Grund', /NICHT GUT/i.test(t) && /600 kcal zu viel/.test(t) && /fehlen 40 g Eiweiß/.test(t)); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/auswertung-nicht.png', fullPage: true }) }
  await p.click('main [data-v=food]'); ok('zum Tagebuch desselben Tags', /Gestern/.test(await text(p))); await p.click('[data-a=fTagInfo]'); ok('und zurück zur Auswertung', await p.evaluate(() => window.EISEN.UI.r) === 'ftag');
  for (const z of ['essen:2026-03-99<img>', 'essen:' + X, 'essen:2027-01-01', 'essen:']) await p.evaluate(z => { window.EISEN.go('home'); window.EISEN.pushGo(z) }, z); ok('unbekannte Ziele sind harmlos', await p.evaluate(() => window.EISEN.UI.r) === 'home' && !await p.evaluate(() => window.PWN));
  await p.setViewportSize({ width: 320, height: 640 }); await p.evaluate(() => window.EISEN.go('ftag')); ok('320 px ohne Überlauf', await p.evaluate(() => document.documentElement.scrollWidth <= 320));
  // Glocke: vor der Zeit gestern, danach heute, je Tag einmal
  const gl = q => q.evaluate(() => (Object.values(JSON.parse(localStorage.getItem('eisen.glocke') || '{}'))[0] || { l: [] }).l.filter(x => x.k.startsWith('essen:')).map(x => x.k));
  ok('Glocke vor 21 Uhr: gestern', String(await gl(p)) === 'essen:' + D(11)); await p.clock.setFixedTime(new Date(D(12) + 'T21:05:00+01:00')); await p.reload(); await p.reload(); ok('Glocke danach: heute, nur einmal', String(await gl(p)) === `essen:${D(12)},essen:${D(11)}`);
  await p.evaluate(() => window.EISEN.go('home')); await p.click('[data-a=glocke]'); await p.click('.neu:has-text("Gut für dein Ziel")'); ok('Tipp in der Glocke öffnet die Auswertung', await p.evaluate(() => window.EISEN.UI.r) === 'ftag');
  // Mittags noch kein Urteil, Tracker aus, alte Tagebücher, nur Wasser
  const m = await mk({ aim: 'down' }, [[D(12), 900, 40]], '13:00'); await m.evaluate(d => window.EISEN.infoAuf(d), D(12)); ok('mittags: noch nicht am Ziel', /NOCH NICHT AM ZIEL/i.test(await text(m)) && /1\.100 kcal und 60 g Eiweiß/.test(await text(m)));
  const a = await mk({ aus: true }, [[D(12), 900, 40]]); ok('Tracker aus: nichts', !(await liste(a, 22)).length && !(await gl(a)).length);
  const alt = await mk({}, [[D(2), 900, 40]]); ok('lange nichts eingetragen: keine Info', !(await liste(alt, 22)).length && !(await gl(alt)).length);
  const w = await mk({}, [[D(12), 0, 0]]); ok('nur Wasser: keine Bewertung', /noch nichts eingetragen/.test((await liste(w, 22))[0].title));
  const j = await mk({ bday: '2010-01-01' }, [[D(12), 900, 40]]); await j.evaluate(d => window.EISEN.infoAuf(d), D(12)); ok('unter 18: Seite ohne Bewertung', /Unter 18 bewertet/.test(await text(j)) && !/gut für dein Ziel/i.test(await text(j)));
  // Nachtragen für gestern und einen anderen Tag
  const n = await mk({}, [[D(12), 500, 20]], '12:00'), E = () => n.evaluate(() => JSON.parse(window.__eisenExport()).eaten.filter(x => x.id.length > 2)), rein = async () => { await n.fill('#fq', 'banane'); await n.click('#fres [data-a=fPick] >> nth=0'); await n.waitForSelector('#fmOk'); const t = await n.innerText('#fmOk'); if (process.env.SHOTS) { await n.waitForTimeout(400); await n.screenshot({ path: process.env.SHOTS + '/nach-menge.png' }) } await n.click('#fmOk'); return t };
  await n.evaluate(() => window.EISEN.go('food')); await n.click('main [data-a=fNach]'); ok('„Gestern vergessen?“ wählt gestern', /Gestern/.test(await n.innerText('.chips .on'))); await n.waitForSelector('#fq'); if (process.env.SHOTS) await n.screenshot({ path: process.env.SHOTS + '/nach.png' });
  ok('Knopf nennt gestern', /Für gestern/i.test(await rein())); ok('steht bei gestern', (await E()).length === 1 && (await E())[0].d === D(11) && /Gestern/.test(await text(n)));
  await n.click('main [data-a=fAdd] >> nth=0'); await n.fill('#fq', 'ban'); await n.evaluate(d => { const i = document.querySelector('#fDat'); i.value = d; i.dispatchEvent(new Event('change', { bubbles: true })) }, D(3)); ok('anderer Tag gewählt, Suchwort bleibt', /3\. März/.test(await n.innerText('.chips .on')) && await n.inputValue('#fq') === 'ban');
  ok('Knopf nennt den Tag', /Für 3\. März/i.test(await rein())); ok('steht beim anderen Tag', (await E())[1].d === D(3));
  await n.click('main [data-a=fAdd] >> nth=0'); for (const d of [D(13), '2020-01-01']) await n.evaluate(d => { const i = document.querySelector('#fDat'); i.value = d; i.dispatchEvent(new Event('change', { bubbles: true })) }, d); ok('Zukunft und mehr als ein Jahr gehen nicht', /3\. März/.test(await n.innerText('.chips .on')));
  await n.click('.chips :text("Heute")'); ok('zurück auf heute', /^Eintragen$/i.test(await rein()) && (await E())[2].d === D(12));
  await n.evaluate(() => window.EISEN.go('food')); ok('kein Hinweis, wenn gestern etwas steht', await n.locator('main [data-a=fNach]').count() === 0);
  await n.click('.tabs [data-a=alles]'); await n.click('[data-a=alGo][data-n="Essen nachtragen"]'); await n.waitForSelector('#fDat'); ok('über „Mehr“ mit zwei Tipps', /Gestern/.test(await n.innerText('.chips .on')));
  await n.setViewportSize({ width: 320, height: 640 }); ok('320 px Nachtragen', await n.evaluate(() => document.documentElement.scrollWidth <= 320));
  ok('keine Fehler ' + errs.join(), !errs.length); await br.close();
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1) });
