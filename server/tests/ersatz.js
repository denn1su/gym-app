// „Gerät besetzt?“: Ersatzübungen nur für heute, der Plan bleibt, wie er ist. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch();
  await Promise.all([[320, 568], [375, 667], [390, 844]].map(async ([width, height]) => {
    const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'de-DE' });
    const p = await c.newPage(), errs = []; p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    const S = () => p.evaluate(() => JSON.parse(window.__eisenExport()));
    const act = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]);
    const shot = async n => { if (process.env.SHOTS) { await p.waitForTimeout(2800); await p.screenshot({ path: `${process.env.SHOTS}/ersatz-${n}-${width}.png` }); } };
    const set = async s => { await p.evaluate(s => { localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, { ...s, updatedAt: Date.now() + 1e6 }); await p.reload(); await p.waitForSelector('#app main'); };
    const eng = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#bd .sheet')].every(s => s.scrollWidth <= s.clientWidth));
    const uebungen = async () => (await S()).current.entries.map(e => e.exId);
    const satz = async (e, s, w, r) => { await act('toEx', { e }); await act('pick', { s }); await p.fill('input.win', String(w)); await p.fill('input.rin', String(r)); await p.locator('input.rin').blur(); await act('done', { e, s, p: 0 }); };
    const ende = async () => { await act('finish'); await p.click('#askOk'); await p.waitForSelector('.hero.ende'); };
    const halt = async () => { const h = await p.locator('#askOk').boundingBox(); await p.mouse.move(h.x + 40, h.y + 20); await p.mouse.down(); await p.waitForTimeout(1300); await p.mouse.up(); };
    const plan = async () => (await S()).plans[0].days[0].items.map(i => ({ id: i.id, ex: i.exId, sets: i.sets, min: i.repMin, max: i.repMax, rest: i.rest }));
    const start = async () => { const pl = (await S()).plans[0]; await act('startDay', { p: pl.id, d: pl.days[0].id }); await p.waitForSelector('main.tr'); };
    const auf = async () => { await p.click('main [data-a=besetzt]'); await p.waitForSelector('#bd'); };
    await p.goto(URL); await act('useTpl', { v: 0 });
    let s = await S(); s.settings.hintSeen = true; await set(s); const vor = await plan();

    // Jede Übung von Eisento hat Ersatz für denselben Muskel, nie sich selbst und nichts doppelt
    const mu = Object.fromEntries(s.exercises.map(e => [e.id, e.muscle])), er = await p.evaluate(() => EISEN.ERSATZ), ids = await p.evaluate(() => EISEN.UEBUNGEN);
    A.deepEqual(Object.keys(er).sort(), [...ids].sort()); for (const id of ids) { A(er[id].length && er[id].length < 6 && new Set(er[id]).size === er[id].length, id); for (const x of er[id]) A(x !== id && mu[x] === mu[id], `${id}: ${x}`); }

    // Ein erstes Training, damit es Gewichte vom letzten Mal gibt
    await start(); A.deepEqual((await uebungen()).slice(0, 2), ['bank', 'schraeg_kh']); for (let k = 0; k < 4; k++) await satz(0, k, 80, 7); await ende();

    // Zwei Tipps: „Besetzt?“, dann die Ersatzübung. Was heute noch kommt, wird nicht vorgeschlagen
    await start(); await shot('knopf');
    A(await p.evaluate(() => { const [x, y] = [...document.querySelectorAll('.bildkn button')].map(q => q.getBoundingClientRect()); return x.right <= y.left && x.height >= 44; }), 'Knöpfe überlappen');
    await auf(); const l = await p.locator('#bd [data-a=ersatz]').evaluateAll(l => l.map(x => x.dataset.v)); A.deepEqual(l, ['bank_kh', 'brustpresse', 'liegestuetz', 'dips_b']); A(await eng()); await shot('liste');
    await p.click('#bd [data-v=bank_kh]'); let e = (await S()).current.entries; A.equal(e.length, 6); A.equal(e[0].exId, 'bank_kh'); A.equal(e[0].ers, 'bank'); A.equal(e[0].sets.length, 4); A.deepEqual([e[0].repMin, e[0].repMax], [6, 8]);
    A.match(await p.textContent('.toast'), /Heute Kurzhanteln statt Langhantel/); A.match(await p.textContent('main .bes'), /Statt Langhantel/); A(await eng()); await shot('ersatz');
    if (height > 600) A(await p.evaluate(() => document.querySelector('.fertig').getBoundingClientRect().bottom + scrollY <= document.querySelector('.wbar').getBoundingClientRect().top), 'Satz fertig verdeckt');
    // Zurück, solange nichts trainiert ist: alles wie vorher, mit den alten Gewichten
    await auf(); await shot('zurueck'); await p.click('#bd [data-a=ersatzWeg]'); e = (await S()).current.entries; A.equal(e[0].exId, 'bank'); A.equal(e[0].org, undefined); A.deepEqual(e[0].sets.map(x => x.w), [80, 80, 80, 80]); A.equal(e.length, 6);
    // Ersatz vom Ersatz, neu geladen, dann trainiert: Der Plan bleibt, der Verlauf nennt den Ersatz
    await act('ersatz', { e: 0, v: 'brustpresse' }); await act('ersatz', { e: 0, v: 'bank_kh' }); await set(await S()); await p.evaluate(() => EISEN.go('workout'));
    e = (await S()).current.entries; A.equal(e[0].ers, 'bank'); A.equal(e[0].org.exId, 'bank'); A.equal(e[0].org.org, undefined);
    for (let k = 0; k < 4; k++) await satz(0, k, 30, 8); A.equal(await p.locator('main [data-a=besetzt]').count(), 0); await satz(1, 0, 22, 9); await ende();
    A.deepEqual(await plan(), vor); A.equal(await p.locator('[data-a=syncUndo]').count(), 0); s = await S(); let w = s.workouts[1]; A.deepEqual(w.entries.map(x => [x.exId, x.sets.length]), [['bank_kh', 4], ['schraeg_kh', 1]]); A.equal(w.entries[0].ers, 'bank'); A.doesNotMatch(JSON.stringify(s), /"org"|"offen"/);
    A.match(await p.textContent('#app'), /Ersatz für Bankdrücken \(Langhantel\)/);
    // Beim nächsten Mal steht wieder die richtige Übung da, mit ihrem Gewicht. Der Ersatz kennt seins auch
    await start(); e = (await S()).current.entries; A.equal(e[0].exId, 'bank'); A.deepEqual(e[0].sets.map(x => x.w), [80, 80, 80, 80]);
    await auf(); A.match(await p.textContent('#bd [data-v=bank_kh]'), /Kurzhanteln, zuletzt 30 kg × 8/); await act('close');

    // Mitten in der Übung: Fertige Sätze bleiben, der Ersatz bekommt den Rest
    await satz(0, 0, 80, 8); await auf(); A.match(await p.textContent('#bd'), /1 fertiger Satz bleibt stehen/); await p.click('#bd [data-v=brustpresse]');
    e = (await S()).current.entries; A.deepEqual(e.slice(0, 2).map(x => [x.exId, x.sets.length]), [['bank', 1], ['brustpresse', 3]]); A.equal(e.length, 7); A.equal(await p.evaluate(() => EISEN.UI.ei), 1);
    // Ein Satz am Ersatz, dann ist das Gerät wieder frei: Es bleiben zwei
    await satz(1, 0, 50, 8); await auf(); await p.click('#bd [data-a=ersatzWeg]'); e = (await S()).current.entries; A.deepEqual(e.slice(0, 2).map(x => [x.exId, x.sets.length, x.sets.filter(y => y.done).length]), [['bank', 3, 1], ['brustpresse', 1, 1]]); A.equal(await p.evaluate(() => EISEN.UI.ei), 0);
    await satz(0, 1, 80, 8); await satz(0, 2, 80, 8); await ende(); A.deepEqual(await plan(), vor); w = (await S()).workouts[2]; A.deepEqual(w.entries.map(x => [x.exId, x.sets.length, (x.next || []).length]), [['bank', 3, 4], ['brustpresse', 1, 0]]);
    await start(); A.equal((await S()).current.entries[0].sets.length, 4);

    // Ohne fertigen Satz am Ersatz zurück, dann mit einem: Die alte Übung kommt mit dem Rest dahinter
    await act('ersatz', { e: 0, v: 'dips_b' }); await satz(0, 0, 0, 10); await act('ersatzWeg', { e: 0 }); e = (await S()).current.entries; A.deepEqual(e.slice(0, 2).map(x => [x.exId, x.sets.length]), [['dips_b', 1], ['bank', 3]]);
    // Noch mal besetzt, dann Ersatz entfernt: Im Plan bleibt alles
    await act('ersatz', { e: 1, v: 'brustpresse' }); await act('exDel', { e: 1 }); A.deepEqual((await uebungen()).slice(0, 2), ['dips_b', 'schraeg_kh']);
    // Später machen
    await act('besetzt', { e: 1 }); await p.click('#bd [data-a=ersatzSpaeter]'); A.equal(await p.evaluate(() => EISEN.UI.ei), 2); A.equal((await uebungen()).length, 6);
    // Eine andere Änderung kommt trotz Ersatz im Plan an, auch an der ersetzten Übung
    await act('exRestSet', { e: 2, v: 240 }); await act('exRestSet', { e: 3, v: 45 }); await act('ersatz', { e: 3, v: 'seitheben_k' }); await ende();
    const nach = await plan(); A.deepEqual(nach.map(i => i.ex), vor.map(i => i.ex)); A.deepEqual(nach.map(i => i.sets), vor.map(i => i.sets)); A.equal(nach[2].rest, 240); A.equal(nach[3].rest, 45);

    // Verworfen: keine Frage nach dem Plan
    await start(); await act('ersatz', { e: 0, v: 'bank_kh' }); await act('wDiscard'); await halt(); await p.waitForFunction(() => EISEN.UI.r === 'home'); await p.waitForTimeout(200); A.equal(await p.locator('#bd').count(), 0); A.deepEqual(await plan(), nach);
    // „Übung tauschen“ gilt weiter auch für den Plan
    await start(); await act('exMenu', { e: 0 }); A.equal(await p.locator('#bd [data-a=besetzt]').count(), 1); A.equal(await p.locator('#bd [data-a=exSwap]').count(), 1); await act('close');
    await act('ersatz', { e: 0, v: 'bank_kh' }); await act('exMenu', { e: 0 }); A.equal(await p.locator('#bd [data-a=exSwap]').count(), 0); await act('close'); await act('ersatzWeg', { e: 0 });
    // Freie Wahl ist auf den Muskel eingestellt. Unter „Mehr“ steht der Punkt nur im laufenden Training
    await auf(); await p.click('#bd [data-a=ersatzWahl]'); A.equal(await p.textContent('#mchips .on'), 'Brust'); await p.click('#bd [data-pick=butterfly]'); A.equal((await uebungen())[0], 'butterfly');
    await act('home'); await p.click('.tabs [data-a=alles]'); await p.click('#bd [data-n="Gerät besetzt?"]'); await p.waitForSelector('#bd [data-a=ersatzWeg]'); A.match(await p.textContent('#bd h3'), /Gerät besetzt/); await act('close');

    // Aufwärmsatz, eigene Übung, leichte Woche und Training ohne Plan
    s = await S(); s.current = null; s.exercises.push({ id: 'c_x', name: '<img src=x onerror=window.__x=1>', muscle: 'Waden', custom: true }); s.coach = { von: Date.now() - 1e6, bis: Date.now() + 3e8, spaeter: 0, ruhe: 0 }; s.plans[0].days[0].items[1].exId = 'c_x'; await set(s); const leicht = await plan();
    await start(); await act('setSet', { e: 0, s: 0, k: 'type', v: 'W' }); await act('close'); await act('ersatz', { e: 0, v: 'bank_kh' }); e = (await S()).current.entries; A.equal(e[0].sets[0].type, 'W'); A.equal(e[0].sets[0].w, null); A.equal(e[0].sets[1].w, 30);
    await act('toEx', { e: 1 }); await auf(); A.equal(await p.locator('#bd [data-v=wade_st]').count(), 1); await p.click('#bd [data-v=wade_st]'); A.equal(await p.locator('main .bes img').count(), 0); await auf(); A.equal(await p.locator('#bd img').count(), 0); await act('close'); A.equal(await p.evaluate(() => window.__x), undefined); A(await eng());
    await satz(1, 0, 40, 10); await ende(); A.equal(await p.locator('#app img[src=x]').count(), 0); A.deepEqual(await plan(), leicht); A.doesNotMatch(JSON.stringify(await S()), /"org"|"offen"/);

    // Kaputte oder fremde Sicherung
    await start(); await act('ersatz', { e: 0, v: 'bank_kh' }); const gut = await S();
    for (const q of [{ org: 5 }, { org: { exId: 'bank', sets: 'x' } }, { ers: 7 }, { ers: { a: 1 }, offen: [1, { i: 'x' }, { i: 0 }] }, { ers: '"><script>window.__x=1</script>' }, { org: { exId: 'bank', sets: [{}], org: { org: {} } } }]) {
      const k = JSON.parse(JSON.stringify(gut)); Object.assign(k.current.entries[0], q); await set(k); await p.evaluate(() => EISEN.go('workout')); await act('besetzt'); await act('close'); await act('ersatzWeg', { e: 0 }); await act('finish'); await act('close'); A.equal(await p.evaluate(() => window.__x), undefined);
    }
    A.deepEqual(errs, []); await c.close(); console.log('ok  ', width);
  }));
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
