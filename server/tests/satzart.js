// Jede Änderung bleibt im Plan: Satzart, Gewicht, Wiederholungen, Pause, Notiz, Reihenfolge. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('playwright');
const URL = process.env.APP || 'http://localhost:8098/';
const ok = (n, c, x) => { console.log(c ? 'ok  ' : 'FEHLER', n, c || x === undefined ? '' : JSON.stringify(x)); if (!c) process.exitCode = 1; };
const gl = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), a);
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const width of [320, 390]) {
    const neu = async () => {
      const c = await b.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
      await p.goto(URL); await p.evaluate(() => localStorage.setItem('eisen.tour', JSON.stringify({ v: 99, fertig: 1 })));
      const act = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]);
      const S = () => p.evaluate(() => JSON.parse(window.__eisenExport()));
      const items = async (k = 0) => (await S()).plans[k].days[0].items;
      const halt = async () => { const h = await p.locator('#askOk').boundingBox(); await p.mouse.move(h.x + 40, h.y + 20); await p.mouse.down(); await p.waitForTimeout(1300); await p.mouse.up(); };
      const start = async (k = 0) => { const pl = (await S()).plans[k]; await act('startDay', { p: pl.id, d: pl.days[0].id }); await p.waitForSelector('main.tr'); return (await S()).current.entries; };
      const satz = async (e, n, w, r) => { await act('toEx', { e }); await act('pick', { s: n }); for (const [k, v] of [['win', w], ['rin', r]]) { await p.fill('input.' + k, String(v)); await p.locator('input.' + k).blur(); } await act('done', { e, s: n, p: 0 }); };
      const art = async (e, s, v) => { await act('setSet', { e, s, k: 'type', v }); await act('close'); };
      const ende = async () => { await act('finish'); await p.click('#askOk'); await p.waitForSelector('.hero.ende'); };
      const auf = async (i, k = 0) => { await act('editPlan', { v: (await S()).plans[k].id }); await act('editItem', { d: 0, i }); await p.waitForSelector('#ieb'); };
      const z = (k, f, v) => p.fill(`[data-z="${k}.0.${f}"]`, v);
      const shot = async n => { if (process.env.SHOTS) { await p.waitForTimeout(300); await p.screenshot({ path: `${process.env.SHOTS}/${n}-${width}.png` }); } };
      await act('useTpl', { v: 0 });
      return { c, p, act, S, items, halt, start, satz, art, ende, auf, z, shot };
    };
    const arten = e => e.sets.map(s => s.type).join(''), gew = e => e.sets.map(s => s.w);

    // 1. Satzart im Training geändert, Übung danach gar nicht trainiert
    let t = await neu(); await t.start();
    await t.satz(0, 0, 80, 8); await t.art(1, 0, 'W'); await t.art(1, 2, 'D'); await t.act('exNote', { e: 1 }); await t.p.fill('#inp', 'Bank Stufe 2'); await t.p.click('#inpOk'); await t.ende();
    ok('Ende nennt die Satzart', /Satz 1 Aufwärmen, Satz 3 Drop/.test(await t.p.textContent('#app'))); await t.shot('ende');
    let e = await t.start(); gl('nicht trainierte Übung behält Satzart', arten(e[1]), 'WND'); gl('und Notiz', e[1].note, 'Bank Stufe 2');
    // Trainierte Übung: Aufwärmsatz bleibt über mehrere Trainings, Steigerung wie bisher
    await t.art(0, 0, 'W'); await t.satz(0, 0, 40, 10); for (const n of [1, 2, 3]) await t.satz(0, n, 80, 8); await t.ende();
    e = await t.start(); gl('Aufwärmsatz bleibt', arten(e[0]), 'WNNN'); gl('Steigerung nur bei Arbeitssätzen', gew(e[0]), [40, 82.5, 82.5, 82.5]); gl('Übung 2 immer noch', arten(e[1]), 'WND');

    // 2. Verworfenes Training: auf Wunsch bleiben die Änderungen
    await t.art(2, 0, 'F'); await t.act('exRestSet', { e: 2, v: 180 }); await t.act('wDiscard'); await t.halt(); await t.p.waitForSelector('#askOk'); await t.shot('behalten'); await t.p.click('#askOk');
    gl('verworfen und behalten: kein Training dazu', (await t.S()).workouts.length, 2);
    e = await t.start(); gl('Satzart und Pause da', [arten(e[2]), e[2].rest], ['FNN', 180]);
    let vor = await t.items(); await t.art(2, 1, 'D'); await t.act('wDiscard'); await t.halt(); await t.p.waitForSelector('#askOk:not(.halt)'); await t.act('close'); await t.p.waitForTimeout(100);
    gl('verworfen ohne Behalten: Plan unverändert', await t.items(), vor);
    await t.start(); await t.act('wDiscard'); await t.halt(); await t.p.waitForTimeout(200); ok('ohne Änderung keine Frage', !await t.p.locator('#askOk').count());

    // 3. Im Plan bearbeiten: jede Eingabe sofort gespeichert, auch ohne Fertig
    await t.auf(0); await t.p.selectOption('[data-art="3"]', 'D'); await t.z(1, 'w', '90'); await t.z(1, 'r', '5'); await t.shot('plan');
    ok('passt in die Breite', await t.p.evaluate(() => { const s = document.querySelector('.sheet'); return s.scrollWidth <= s.clientWidth && [...s.querySelectorAll('select')].every(x => x.scrollWidth <= x.clientWidth); }));
    await t.p.reload(); e = await t.start(); gl('Gewicht aus dem Plan gilt', gew(e[0]), [40, 90, 90, 90]); gl('Satzart aus dem Plan gilt', arten(e[0]), 'WNND');
    ok('Wiederholungen aus dem Plan gelten', /90 × 5/.test(await t.p.textContent('#bx1')), await t.p.textContent('#bx1'));
    // Nach dem Training zählt wieder das Training
    await t.satz(0, 0, 45, 10); await t.satz(0, 1, 92.5, 6); await t.satz(0, 2, 92.5, 6); await t.satz(0, 3, 60, 12); await t.ende();
    e = await t.start(); gl('danach gilt das Training', [arten(e[0]), gew(e[0])], ['WNND', [45, 92.5, 92.5, 60]]); await t.act('wDiscard'); await t.halt(); await t.p.waitForTimeout(100);

    // Weniger und mehr Sätze: der Aufwärmsatz bleibt. Notiz, Pause, Reihenfolge
    await t.auf(0); await t.p.click('[data-ie=sets][data-v="-1"]'); await t.p.fill('#ieN', 'Griff eng'); await t.p.click('[data-ir="240"]');
    let i = (await t.items())[0]; gl('Satz weniger', [i.sets, i.saetze.map(s => s.type).join(''), i.note, i.rest], [3, 'WNN', 'Griff eng', 240]);
    await t.p.click('[data-ie=sets][data-v="1"]'); await t.p.click('[data-im="1"]');
    e = await t.start(); gl('Reihenfolge, Zahl und Notiz', [e[1].exId, arten(e[1]), e[1].note, e[1].rest], ['bank', 'WNNN', 'Griff eng', 240]);
    ok('nur die Wiederholungen von/bis geändert: Satzart bleibt', arten(e[0]) === 'WND');

    // Plan während des Trainings bearbeitet: diese Änderung ist neuer und bleibt
    await t.satz(1, 0, 45, 10); const k = 1; await t.auf(k); await t.p.selectOption('[data-art="1"]', 'F'); await t.act('close'); await t.act('resume'); await t.ende();
    gl('Plan mitten im Training geändert', (await t.items())[k].saetze.map(s => s.type).join(''), 'WFNN'); await t.act('sumDone');
    e = await t.start(); gl('gilt beim nächsten Mal', arten(e[k]), 'WFNN');

    // 4. Rückgängig nimmt auch die Satzart zurück
    await t.art(k, 0, 'N'); await t.satz(k, 0, 45, 10); await t.ende(); await t.act('syncUndo');
    e = await t.start(); gl('Rückgängig bringt die alte Satzart', arten(e[k]), 'WFNN'); await t.act('wDiscard'); await t.halt(); await t.p.waitForTimeout(100);

    // 5. Vergangenes Training ändern: Plan bleibt
    vor = await t.items(); await t.act('weNeu', { v: (await t.S()).workouts[0].id }); await t.act('weSet', { e: 0 }); await t.act('weOk'); gl('altes Training geändert, Plan gleich', await t.items(), vor);

    // 6. Duplizieren und teilen: Satzart geht mit, Gewichte aus dem Training nicht
    await t.act('dupPlan', { v: (await t.S()).plans[0].id }); e = await t.start(1); gl('Kopie behält Satzart', arten(e[k]), 'WFNN'); await t.act('wDiscard'); await t.halt(); await t.p.waitForTimeout(100);
    await t.act('sharePlan', { v: (await t.S()).plans[0].id }); const code = await t.p.inputValue('#shc'), o = JSON.parse(Buffer.from(code.slice(7), 'base64'));
    gl('Code: Satzarten hinten, Gewicht leer', o.d[0][1][k].slice(5), [null, 'WFNN']); ok('kein Gewicht im Code', !/45|92/.test(JSON.stringify(o.d)));
    const u = await neu(); await u.act('importPlan'); await u.p.fill('#imc', code); await u.p.click('#imok'); e = await u.start(1); gl('Empfänger bekommt die Satzart', [arten(e[k]), gew(e[k])], ['WFNN', [null, null, null, null]]);
    // Laden und Prüfen beim Start lässt alles gleich
    const x = await t.S(); await t.p.reload(); gl('nach Neustart gleich', (await t.S()).plans, x.plans);
    await t.c.close(); await u.c.close();
  }
  ok('keine Fehler', !errs.length, errs); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
