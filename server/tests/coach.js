// Ferrito als Coach: Vorschlag vor dem Satz, Ruhetag, leichte Woche. Aufruf wie kalender.js, Anleitung in der README.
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
    // Bis zum Neuladen speichert die App nichts mehr darüber, danach wieder
    const set = async s => { await p.evaluate(s => { localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, { ...s, updatedAt: Date.now() + 1e6 }); await p.reload(); await p.waitForSelector('#app main'); };
    const eng = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const T = Date.now(), D = 864e5, H = 36e5;
    const satz = ([w, r]) => ({ w, r, type: 'N', rpe: null, done: true });
    await p.goto(URL); await act('useTpl', { v: 0 });
    const s0 = await S(), plan = s0.plans[0], tag = plan.days[0], it = tag.items[0], it2 = tag.items[1];
    A.equal(s0.settings.coach, true); A.deepEqual(s0.coach, { von: 0, bis: 0, spaeter: 0, ruhe: 0, form: null });
    const en = (i, sets) => ({ id: 'e' + Math.random(), itemId: i.id, exId: i.exId, repMin: i.repMin, repMax: i.repMax, rest: 90, note: '', sets: sets.map(satz) });
    const wo = (id, t, entries, x = {}) => ({ id, planId: plan.id, dayId: tag.id, name: 'Tag', planName: plan.name, start: t, end: t + H, entries, prs: [], ...x });
    const start = async () => { await act('startDay', { p: plan.id, d: tag.id }); await p.waitForSelector('main.tr'); };
    const weg = async () => { const s = await S(); s.current = null; await set(s); };
    const coach = () => p.textContent('#coach');
    const lo = it.repMin, hi = it.repMax, n = it.sets;
    A(lo < hi && n >= 3, 'Vorlage hat ein Ziel und mindestens drei Sätze');
    // Eine andere Übung für dieselbe Muskelgruppe
    const mus = s0.exercises.find(x => x.id === it.exId).muscle, gleich = s0.exercises.find(x => x.muscle === mus && x.id !== it.exId && !tag.items.some(i => i.exId === x.id)).id;

    // Zum ersten Mal
    await start(); A.match(await coach(), new RegExp(`Ferrito.*Zum ersten Mal dabei\\. Such ein Gewicht, mit dem du ${lo}–${hi} saubere`)); A.equal(await p.locator('#coach .btn').count(), 0); await shot('coach-neu');

    // Eine Wiederholung mehr als beim letzten Mal im selben Satz
    let s = await S(); s.current = null;
    s.workouts = [wo('a', T - 4 * D, [en(it, Array(n).fill([60, lo]).map((x, k) => k ? [60, lo - 1] : x))])]; await set(s); await start();
    A.match(await coach(), new RegExp(`Letztes Mal 60 kg × ${lo}\\. Heute 60 kg × ${lo + 1}\\.`));
    // Eben unter dem Ziel: etwas leichter, ein Tipp übernimmt es für die offenen Sätze
    await p.fill('input.rin', String(lo - 2)); await p.locator('input.rin').blur(); await p.click('.btn.pri[data-a=done]');
    A.match(await coach(), new RegExp(`Eben 60 kg × ${lo - 2}, das Ziel sind ${lo}–${hi}\\. Nimm für diesen Satz 57,5 kg\\.`)); await shot('coach-runter');
    await p.click('#coach .btn'); A.equal(await p.inputValue('input.win'), '57,5');
    s = await S(); A.deepEqual(s.current.entries[0].sets.map(x => x.w), [60, ...Array(n - 1).fill(57.5)]);
    A.doesNotMatch(await coach(), /Nimm für diesen Satz/);
    // Klar über dem Ziel: auflegen
    await p.fill('input.rin', String(hi + 2)); await p.locator('input.rin').blur(); await p.click('.btn.pri[data-a=done]');
    A.match(await coach(), new RegExp(`Eben 57,5 kg × ${hi + 2}, das ist über dem Ziel\\. Leg auf: 60 kg\\.`));
    // Beim Tippen ins Feld rechnet er neu
    await p.fill('input.win', '50'); await p.locator('input.win').blur(); A.doesNotMatch(await coach(), /Leg auf/);
    A(await eng()); await weg();

    // Alles geschafft: mehr Gewicht
    s = await S(); s.workouts = [wo('a', T - 4 * D, [en(it, Array(n).fill([60, hi]))])]; await set(s); await start();
    A.match(await coach(), new RegExp(`Letztes Mal 60 kg × ${hi} geschafft\\. Heute 62,5 kg × ${lo}\\.`)); A.equal(await p.inputValue('input.win'), '62,5'); await shot('coach-hoch'); await weg();

    // Dreimal dasselbe Gewicht ohne Fortschritt, dazu dieselbe Muskelgruppe vor 20 Stunden
    s = await S(); s.workouts = [9, 6, 3].map((d, k) => wo('f' + k, T - d * D, [en(it, Array(n).fill([60, lo]))]));
    s.workouts.push({ ...wo('g', T - 21 * H, [en({ ...it, id: 'x', exId: gleich }, [[40, 10], [40, 10], [40, 10]])]), dayId: null }); await set(s); await start();
    A.match(await coach(), /3-mal 60 kg ohne Fortschritt\. Geh auf 55 kg und arbeite dich sauber wieder hoch\./);
    A.match(await coach(), /war vor 20 Stunden dran\. Etwa 48 Stunden Pause/); A(await eng()); await shot('coach-fest');
    await p.click('#coach .btn'); A.equal(await p.inputValue('input.win'), '55'); A.doesNotMatch(await coach(), /ohne Fortschritt/);
    // Ausgeschaltet: kein Wort von Ferrito
    await p.evaluate(() => { EISEN.A.setTog({ v: 'coach' }); }); A.equal(await p.locator('#coach').count(), 0);
    await p.evaluate(() => { EISEN.A.setTog({ v: 'coach' }); }); A.equal(await p.locator('#coach').count(), 1); await weg();

    // Startseite: sechs Tage am Stück
    s = await S(); s.workouts = [6, 5, 4, 3, 2, 1].map(d => wo('t' + d, T - d * D, [en(it, [[60, lo]])])); await set(s);
    A.match(await p.textContent('.coz'), /6 Tage am Stück trainiert.*Mach heute Pause/); A.equal(await p.locator('.coz .kilo').count(), 1); A(await eng()); await shot('coach-ruhetag');
    await p.click('.coz [data-a=ruheOk]'); A.equal(await p.locator('.coz').count(), 0); await p.reload(); await p.waitForSelector('#app main'); A.equal(await p.locator('.coz').count(), 0);

    // Startseite: sechs Wochen am Stück, je zwei Trainings
    const wochen = k => Array.from({ length: k }, (_, i) => [0, 2].map(d => wo('w' + i + d, T - (7 * (i + 1) + d) * D, [en(it, Array(n).fill([60, lo + 1])), en(it2, Array(it2.sets).fill([40, it2.repMin]))]))).flat().sort((a, b) => a.start - b.start);
    s = await S(); s.coach.ruhe = 0; s.workouts = wochen(5); await set(s); A.equal(await p.locator('.coz').count(), 0);
    s.workouts = wochen(6); await set(s);
    A.match(await p.textContent('.coz'), /Zeit für eine leichte Woche.*seit 6 Wochen ohne Pause/); await shot('coach-faellig');
    // „Nicht jetzt“ schweigt, im Menü „Mehr“ steht sie weiter
    await p.click('.coz [data-a=leichtSpaeter]'); A.equal(await p.locator('.coz').count(), 0); A((await S()).coach.spaeter > T + 13 * D);
    await act('leicht'); A.match(await p.textContent('#bd'), /Leichte Woche.*10 % weniger Gewicht.*So wird gerechnet/); A(await eng()); await shot('coach-fenster');
    await p.click('#bd [data-a=leichtStart]'); A.equal(await p.locator('#bd').count(), 0);
    s = await S(); A(s.coach.von >= T && s.coach.bis > T + 6 * D && s.coach.bis <= T + 8 * D && s.coach.spaeter === 0);
    A.match(await p.textContent('.coz'), /Leichte Woche bis .*10 % weniger/); await shot('coach-laeuft');

    // Training in der leichten Woche: 90 %, ein Satz weniger, kein Vergleich, Plan bleibt
    const planVor = JSON.stringify((await S()).plans);
    await start(); s = await S(); A.equal(s.current.leicht, 1);
    A.deepEqual(s.current.entries[0].sets.map(x => x.w), Array(n - 1).fill(55)); A.equal(s.current.entries[1].sets.length, Math.max(2, it2.sets - (it2.sets >= 3)));
    A.match(await coach(), /Leichte Woche\. Heute 55 kg\. Hör auf, bevor es schwer wird\./); await shot('coach-leicht');
    await act('addSet', { e: 0 }); await p.click('.btn.pri[data-a=done]'); await act('finish'); await p.click('#askOk'); await p.waitForSelector('.hero.ende');
    A.match(await p.textContent('#app'), /Leichte Woche\. Dieses Training zählt nicht für den Vergleich\./); A.equal(await p.locator('.li.vs').count(), 0);
    s = await S(); A.equal(s.workouts[s.workouts.length - 1].leicht, 1); A.equal(JSON.stringify(s.plans), planVor);
    // Noch einmal in derselben Woche: wieder von den Gewichten davor gerechnet, nicht noch leichter
    await start(); A.deepEqual((await S()).current.entries[0].sets.map(x => x.w), Array(n - 1).fill(55)); await weg();
    // Beenden: zurück auf die Gewichte von davor, alle Sätze, und die Wochen zählen neu
    await p.click('.coz [data-a=leichtEnde]'); A.equal(await p.locator('.coz').count(), 0);
    await start(); s = await S(); A.equal(s.current.leicht, undefined); A.deepEqual(s.current.entries[0].sets.map(x => x.w), Array(n).fill(60));
    A.match(await coach(), /3-mal 60 kg ohne Fortschritt/); await weg();

    // Zweimal nacheinander bei mehreren Übungen schwächer
    s = await S(); s.coach = { von: 0, bis: 0, spaeter: 0, ruhe: 0 };
    s.workouts = [[9, 12], [6, 10], [3, 8]].map(([d, r]) => wo('s' + d, T - d * D, [en(it, [[60, r]]), en(it2, [[40, r]])])); await set(s);
    A.match(await p.textContent('.coz'), /Zeit für eine leichte Woche.*bei mehreren Übungen schwächer/);
    // Ausgeschaltet: kein Hinweis, aber die leichte Woche lässt sich weiter starten und zeigt sich dann
    await act('setTog', { v: 'coach' }); A.equal(await p.locator('.coz').count(), 0);
    await act('leichtStart'); A.equal(await p.locator('.coz').count(), 1); await act('leichtEnde'); await act('setTog', { v: 'coach' });

    // Kaputte Angaben aus einer Sicherung werden beim Laden geprüft
    s = await S(); s.coach = { von: '<img src=x onerror=alert(1)>', bis: -5, spaeter: {}, ruhe: 1e400 }; s.settings.coach = 'ja'; await set(s);
    s = await S(); A.deepEqual(s.coach, { von: 0, bis: 0, spaeter: 0, ruhe: 0, form: null }); A.equal(s.settings.coach, true);
    s.coach = [1, 2]; await set(s); A.deepEqual((await S()).coach, { von: 0, bis: 0, spaeter: 0, ruhe: 0, form: null });
    // Eine leichte Woche ohne Ende gibt es nicht
    s.coach = { von: T - 864e5, bis: T + 400 * 864e5, spaeter: 0, ruhe: 0 }; await set(s); A.deepEqual((await S()).coach, { von: 0, bis: 0, spaeter: 0, ruhe: 0, form: null }); A.doesNotMatch(await p.textContent('#app'), /Leichte Woche bis/);

    // Rechenweg steht im Fenster „Gesundheit“
    await act('rechnung'); A.match(await p.textContent('#bd'), /Ferrito als Coach.*Mehr Gewicht.*Leichte Woche: nach 6 Wochen.*ACSM 2009.*Bell 2023/s); await act('close');
    A.deepEqual(errs, [], 'Fehler auf der Seite');
    await c.close();
  }
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
