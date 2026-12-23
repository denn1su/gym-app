// Mehrere Gewichte im Satz und Merken der Änderungen fürs nächste Training. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('playwright');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch();
  for (const width of [320, 390]) {
    const c = await b.newContext({ viewport: { width, height: width === 320 ? 568 : 844 }, serviceWorkers: 'block' });
    const p = await c.newPage(), errs = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    const S = () => p.evaluate(() => JSON.parse(window.__eisenExport()));
    const act = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]);
    const fill = async (k, v) => { await p.fill('input.' + k, String(v)); await p.locator('input.' + k).blur(); };
    const done = () => p.click('.btn.pri[data-a=done]');
    const shot = async n => { if (process.env.SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.SHOTS}/${n}-${width}.png`, fullPage: true }); } };
    const fits = async () => A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.set .mt')].every(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right <= e.closest('.set').getBoundingClientRect().right; })));
    const end = async () => { await act('finish'); await p.click('#askOk'); await p.waitForSelector('.hero.ende'); };
    const start = async () => { const s = await S(), pl = s.plans[0]; await act('startDay', { p: pl.id, d: pl.days[0].id }); await p.waitForSelector('main.tr'); };
    const pick = id => p.click(`[data-pick="${id}"]`);
    const sets = en => en.sets.map(s => [s.w, ...(s.drops || []).map(d => d.w)].join('+'));

    await p.goto(URL); await act('useTpl', { v: 0 });
    // Altes, schon laufendes Training ohne neue Felder: bleibt erhalten und bekommt die neue Funktion
    await start();
    await p.evaluate(() => { const s = JSON.parse(window.__eisenExport()); s.current.entries.forEach(e => { delete e.itemId; }); s.updatedAt = Date.now() + 1e6; localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; });
    await p.reload(); await act('resume'); A.equal((await S()).current.entries.length, 6);

    // 6 × 102,5 und 10 × 62,5 im selben Satz, nur Satz 2
    await fill('win', '102,5'); await fill('rin', 6); await done();
    await fill('rin', 6); await p.click('[data-a=partAdd]'); await fill('win', '62,5'); await fill('rin', 10); await fits(); await shot('teile');
    await p.click('#pt0'); A.equal(await p.inputValue('input.win'), '102,5');
    await p.click('#pt1'); await p.click('[data-a=rStep][data-v="1"]'); A.match(await p.textContent('#pt1'), /62,5 kg × 11/); await p.click('[data-a=rStep][data-v="-1"]');
    await done();
    // Hinzufügen und wieder entfernen lässt den Satz, wie er war
    await p.click('[data-a=partAdd]'); A.equal(await p.inputValue('input.win'), '62,5'); await p.click('[data-a=partDel]'); A.equal(await p.locator('#pt0').count(), 0);
    // Satz 3 leichter, Satz 4 bleibt offen, ein fünfter kommt dazu
    await fill('win', 90); await fill('rin', 9); await done(); await act('addSet', { e: 0 });
    await act('exNote', { e: 0 }); await p.fill('#inp', 'Bank Stufe 3'); await p.click('#inpOk');
    // Übung tauschen, entfernen, verschieben, hinzufügen, Pause ändern
    await act('exSwap', { e: 1 }); await pick('schraeg_lh');
    await act('exDel', { e: 5 }); await act('exMove', { e: 2, v: 1 }); await act('exRestSet', { e: 0, v: 240 });
    await act('wAddEx'); await pick('curl_kh'); await fill('win', 12); await done();
    // Neuladen mitten im Training verliert nichts
    const vor = (await S()).current; await p.reload(); A.deepEqual((await S()).current, vor); await act('resume');
    await end(); await shot('ende');
    let s = await S(), w = s.workouts[0], it = s.plans[0].days[0].items;
    A.deepEqual(w.entries[0].sets.map(x => [x.w, x.r, (x.drops || []).map(d => [d.w, d.r])]), [[102.5, 6, []], [102.5, 6, [[62.5, 10]]], [90, 9, []]]);
    A.deepEqual(it.map(i => i.exId), ['bank', 'schraeg_lh', 'seitheben', 'sd_kh', 'tri_kabel', 'curl_kh']);
    A.equal(it[0].sets, 5); A.equal(it[0].rest, 240);
    const vol = 102.5 * 12 + 625 + 810 + 12 * w.entries[1].sets[0].r;
    A((await p.textContent('.hero.ende ~ div:has(.num), main')).includes(Math.round(vol).toLocaleString('de-DE') + ' kg'), 'Bewegt: ' + vol);
    A.match(await p.textContent('#app'), /Im Plan gemerkt.*Bankdrücken.*5 Sätze statt 4/);

    // Nächstes Mal: alles steht so da, auch die beim letzten Mal offenen Sätze
    await start(); let e = (await S()).current.entries;
    A.deepEqual(sets(e[0]), ['102.5', '102.5+62.5', '90', '90', '90']); A.equal(e[0].note, 'Bank Stufe 3'); A.equal(e[0].rest, 240);
    A.equal(e[1].exId, 'schraeg_lh'); A.deepEqual(sets(e[5]), ['12', '12', '12']);
    A.match(await p.textContent('#bx1'), /102,5 × 6.*62,5 × 10/); A.match(await p.textContent('#bx2'), /90.*9/); await fits(); await shot('naechstes');

    // Alle Sätze mit gleichem Gewicht geschafft: Steigerung wie bisher. Plan auf Wunsch unverändert lassen.
    for (const n of [0, 1, 2]) { await act('toEx', { e: 5 }); await fill('rin', 12); await done(); }
    await act('exDel', { e: 1 }); await end();
    A.equal((await S()).plans[0].days[0].items.length, 5); await p.click('[data-a=syncUndo]');
    A.deepEqual((await S()).plans[0].days[0].items, it); A.equal(await p.locator('[data-a=syncUndo]').count(), 0);
    await start(); e = (await S()).current.entries; A.deepEqual(sets(e[5]), ['14.5', '14.5', '14.5']); A.deepEqual(sets(e[0]), ['102.5', '102.5+62.5', '90', '90', '90']);
    await act('wDiscard'); const h = await p.locator('#askOk').boundingBox(); await p.mouse.move(h.x + 40, h.y + 20); await p.mouse.down(); await p.waitForTimeout(1500); await p.mouse.up();

    // Verlauf, Auswertung, Sicherung und Plan-Code
    await p.evaluate(id => { EISEN.UI.histId = id; EISEN.go('hdetail'); }, w.id); A.match(await p.textContent('table.t'), /\+62,510/); await shot('verlauf');
    await p.evaluate(() => { EISEN.UI.statEx = 'bank'; EISEN.UI.statTab = 'ex'; EISEN.go('stats'); }); A.match(await p.textContent('#app'), /102,5 kg/);
    await act('sharePlan', { v: s.plans[0].id }); const code = await p.inputValue('#shc'); await act('close');
    await act('importPlan'); await p.fill('#imc', code); await p.click('#imok'); s = await S();
    A.deepEqual(s.plans[1].days[0].items.map(i => [i.exId, i.sets]), it.map(i => [i.exId, i.sets]));
    await p.reload(); A.deepEqual((await S()).workouts, s.workouts);
    A.deepEqual(errs, []); await c.close();
  }
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
