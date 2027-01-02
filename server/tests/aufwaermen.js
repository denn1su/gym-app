// Aufwärmsätze: aus dem Arbeitsgewicht gerechnet, der Plan merkt sich nur, dass es sie gibt. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch();
  await Promise.all([[320, 568], [375, 667], [390, 844]].map(async ([width, height]) => {
    const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'de-DE', reducedMotion: 'reduce', k3: !!process.env.SHOTS && width === 390 });
    const p = await c.newPage(), errs = []; p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    const S = () => p.evaluate(() => JSON.parse(window.__eisenExport()));
    const act = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]);
    const shot = async n => { if (process.env.SHOTS) { await p.waitForTimeout(width === 390 ? 2500 : 500); await p.screenshot({ path: `${process.env.SHOTS}/auf-${n}-${width}.png` }); } };
    const set = async s => { await p.evaluate(s => { localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, { ...s, updatedAt: Date.now() + 1e6 }); await p.reload(); await p.waitForSelector('#app main'); };
    const eng = async () => A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#bd .sheet')].every(s => s.scrollWidth <= s.clientWidth)), 'zu breit');
    const start = async () => { const pl = (await S()).plans[0]; await act('startDay', { p: pl.id, d: pl.days[0].id }); await p.waitForSelector('main.tr'); };
    const ende = async () => { await act('finish'); await p.click('#askOk'); await p.waitForSelector('.hero.ende'); };
    const en = async (k = 0) => (await S()).current.entries[k];
    const kurz = e => e.sets.map(s => (s.auf ? 'a' : s.type === 'N' ? '' : s.type) + s.w + (s.done ? '!' : '')).join(' ');
    const tipp = async w => { await p.fill('input.win', String(w)); await p.locator('input.win').blur(); };
    // Zahl und Einheit trennt ein geschütztes Leerzeichen
    const text = async q => (await p.textContent(q)).replace(/\s/g, ' ');
    const fertig = () => p.click('.btn.pri[data-a=done]');
    await p.goto(URL); await act('useTpl', { v: 0 }); let s = await S(); s.settings.hintSeen = true; await set(s);

    // Ohne Gewicht kein Knopf, im Menü der Übung erklärt das Fenster, was fehlt
    await start(); A.equal(await p.locator('.aufk').count(), 0);
    await act('exMenu', { e: 0 }); await p.click('#bd [data-a=auf]'); A.match(await text('#bd'), /Stell zuerst das Gewicht/); A.equal(await p.locator('#bd [data-a=aufDazu]').count(), 0); await act('close');
    // Mit Gewicht: zwei Tipps, alle Stufen mit Scheiben
    await tipp(80); await act('pick', { s: 0 }); await shot('knopf'); A(await p.evaluate(() => document.querySelector('.aufk').getBoundingClientRect().height >= 44));
    await p.click('.aufk'); A.match(await text('#bd'), /20 kg × 10Nur die Stange.*40 kg × 5Pro Seite 10 kg.*60 kg × 3Pro Seite 20 kg.*Dein Gewicht: 80 kgPro Seite 25 \+ 5 kg/); await eng(); await shot('fenster');
    await p.click('#bd [data-a=aufDazu]'); let e = await en(); A.equal(kurz(e), 'a20 a40 a60 80 80 80 80'); A.equal(e.auf, 1);
    A.match(await text('.satz'), /Aufwärmen 1\/3/); A.equal(await p.inputValue('input.win'), '20'); A.equal(await p.inputValue('input.rin'), '10'); await eng(); await shot('satz');
    A.match(await text('#coach'), /Locker und sauber\. Danach 40 kg\. Pro Seite 10 kg dazu\./);
    if (height > 600) A(await p.evaluate(() => document.querySelector('.fertig').getBoundingClientRect().bottom + scrollY <= document.querySelector('.wbar').getBoundingClientRect().top), 'Knopf verdeckt');
    A.deepEqual(await p.locator('.sets .nr').allTextContents(), ['Satz 1Aufw.', 'Satz 2Aufw.', 'Satz 3Aufw.', 'Satz 1', 'Satz 2', 'Satz 3', 'Satz 4']);
    // Ein anderes Arbeitsgewicht zieht die offenen mit, fertige und von Hand geänderte bleiben
    await fertig(); A.match(await text('.satz'), /Aufwärmen 2\/3/); await tipp(45); A.equal(kurz(await en()), 'a20! a45 a60 80 80 80 80');
    await act('pick', { s: 3 }); await tipp(140); await p.waitForFunction(() => JSON.parse(__eisenExport()).current.entries[0].sets.length === 8); e = await en(); A.match(kurz(e), /^a20! a45 a9\d(\.5)? a1[12]\d 140 140 140 140$/); A.equal(await p.inputValue('input.win'), '140'); A.match(await text('.satz'), /Satz 1 von 4/);
    await act('wStep', { e: 0, s: 4, p: 0, v: -1 }); A.equal(await p.inputValue('input.win'), '137,5');
    await tipp(80); await p.waitForFunction(() => JSON.parse(__eisenExport()).current.entries[0].sets.length === 7);
    // Nach dem ersten Arbeitssatz fallen die übrigen weg
    await act('pick', { s: 1 }); await fertig(); await act('pick', { s: 3 }); await p.fill('input.rin', '6'); await p.locator('input.rin').blur(); await fertig(); A.equal(kurz(await en()), 'a20! a45! 80! 80 80 80'); A.match(await text('.satz'), /Satz 2 von 4/); A.equal(await p.locator('.aufk').count(), 0);
    // Zweite Brustübung: kein Knopf mehr, im Menü schon
    await act('toEx', { e: 1 }); await tipp(30); await act('toEx', { e: 1 }); A.equal(await p.locator('.aufk').count(), 0); await act('exMenu', { e: 1 }); A.equal(await p.locator('#bd [data-a=auf]').count(), 1); await act('close'); await act('toEx', { e: 0 });
    for (let k = 0; k < 3; k++) await fertig(); await ende();
    A.match(await text('#app'), /Bankdrücken \(Langhantel\): mit Aufwärmsätzen/); A.doesNotMatch(await text('#app'), /Sätze statt/);
    s = await S(); let i = s.plans[0].days[0].items[0]; A.equal(i.auf, 1); A.equal(i.sets, 4); A.deepEqual(i.saetze.map(x => x.type), ['N', 'N', 'N', 'N']); A.equal(s.workouts[0].entries[0].sets.length, 6);
    A.equal(await p.evaluate(() => EISEN.ztStand(JSON.parse(__eisenExport()).workouts[0].id).n), 4);

    // Beim nächsten Mal sind sie da, die Sätze vom letzten Mal stehen an der richtigen Stelle, mehr Gewicht zieht sie mit
    await start(); A.equal(kurz(await en()), 'a20 a40 a60 80 80 80 80'); A.deepEqual(await p.locator('.sets .alt').evaluateAll(l => l.map(x => x.textContent.replace(/\s/g, ' '))), ['', '', '', ...Array(4).fill('Letztes Mal 80 × 6')]);
    await act('pick', { s: 3 }); A.match(await text('#coach'), /Letztes Mal 80 kg × 6\. Heute 80 kg × 7/);
    // Besetzt: Der Ersatz bekommt eigene Aufwärmsätze, der Plan bleibt, zurück geht es auch
    const plan = JSON.stringify((await S()).plans); await tipp(80); await act('ersatz', { e: 0, v: 'bank_kh' }); e = await en(); A.equal(e.sets.filter(x => !x.auf).length, 4); await tipp(30); await act('pick', { s: 0 }); A.equal(kurz(await en()), 'a15 a25 30 30 30 30');
    await act('ersatzWeg', { e: 0 }); A.equal(kurz(await en()), 'a20 a40 a60 80 80 80 80');
    // Mitten im Aufwärmen tauschen
    await act('pick', { s: 0 }); await fertig(); await act('ersatz', { e: 0, v: 'brustpresse' }); e = (await S()).current.entries; A.equal(kurz(e[0]), 'a20!'); A.equal(e[1].sets.filter(x => !x.auf).length, 4);
    await act('ersatzWeg', { e: 1 }); e = (await S()).current.entries; A.match(kurz(e[0]), /^a20! .*80 80 80 80$/); A.equal(e.filter(x => x.exId === 'brustpresse').length, 0);
    await act('pick', { s: e[0].sets.length - 1 }); await fertig(); await ende(); A.equal(JSON.stringify((await S()).plans.map(q => q.days[0].items.map(x => [x.exId, x.sets, x.auf]))), JSON.stringify(JSON.parse(plan).map(q => q.days[0].items.map(x => [x.exId, x.sets, x.auf]))));

    // Alles geschafft: 2,5 kg mehr, die Stufen rechnen damit. Schwer: vier Stufen
    s = await S(); const w0 = s.workouts[0]; w0.entries[0].sets.filter(x => !x.auf).forEach(x => { x.w = 100; x.r = 8; }); s.workouts = [w0]; delete s.plans[0].days[0].items[0].saetze; await set(s); await start();
    e = await en(); A.equal(e.sets.filter(x => !x.auf)[0].w, 102.5); const st = e.sets.filter(x => x.auf).map(x => x.w); A.equal(st.length, 4); A.equal(st[0], 20); st.forEach((w, k) => A(w < 95 && (!k || w > st[k - 1]), st.join()));
    // Ohne: wieder weg, auch aus dem Plan
    await p.click('.aufk'); await p.click('#bd [data-a=aufWeg]'); e = await en(); A.equal(e.auf, undefined); A.equal(e.sets.length, 4);
    await fertig(); await ende(); A.match(await text('#app'), /ohne Aufwärmsätze/); s = await S(); A.equal(s.plans[0].days[0].items[0].auf, undefined);
    await p.click('[data-a=syncUndo]'); A.equal((await S()).plans[0].days[0].items[0].auf, 1);

    // Im Plan: Schalter, Zahl der Sätze und Codes bleiben ohne Aufwärmsätze
    await p.evaluate(() => { const q = JSON.parse(__eisenExport()).plans[0]; EISEN.UI.planId = q.id; EISEN.UI.dayIx = 0; EISEN.go('plan'); }); A.match(await text('#app'), /\d × Aufwärmen/); await act('editItem', { d: 0, i: 0 });
    A.equal(await p.locator('#ieb select').count(), 4); await p.click('#ieb [data-ie=auf]'); A.equal((await S()).plans[0].days[0].items[0].auf, undefined); await p.click('#ieb [data-ie=auf]'); A.equal((await S()).plans[0].days[0].items[0].auf, 1); await p.locator('#ieb [data-ie=auf]').scrollIntoViewIfNeeded(); await eng(); await shot('plan'); await act('close');

    // Andere Geräte und krumme Werte
    for (const [id, w, soll] of [['latzug', 50, 'a25 a40'], ['klimmzug', 20, 'a0 a10'], ['bank', 20, ''], ['bank', 22.5, 'a20'], ['seitheben', 8, ''], ['bank', 1e9, '']]) {
      s = await S(); if (!s.exercises.some(x => x.id === id)) continue; s.current = null; s.workouts = []; s.plans[0].days[0].items = [{ id: 'q', exId: id, sets: 3, repMin: 8, repMax: 12, weight: w, rest: 90, auf: 'x' }]; await set(s); await start(); A.equal(kurz(await en()), [soll, w, w, w].filter(Boolean).join(' '), id);
    }
    s = await S(); s.current.entries[0].sets[0].auf = '<img src=x onerror=alert(1)>'; s.current.entries[0].auf = {}; s.settings.plates = []; await set(s); A.doesNotMatch(JSON.stringify(await S()), /onerror/);

    // Scheibenrechner und „Mehr“ außerhalb vom Training
    s = await S(); s.current = null; s.settings.plates = [25, 20, 15, 10, 5, 2.5, 1.25]; await set(s); await p.click('.tabs [data-a=alles]'); await p.click('#bd [data-n="Aufwärmen"]'); await act('plSet', { v: 100 }); A.match(await text('#app'), /Aufwärmen bis 100 kg/); await eng(); await p.locator('#aufl').scrollIntoViewIfNeeded(); await shot('rechner');
    await act('rechnung'); A.match(await text('#bd'), /Aufwärmsätze.*Ribeiro 2020/s); await act('close');
    await p.evaluate(() => EISEN.tourAuf('aufwaermen')); await shot('tour'); await eng();
    A.deepEqual(errs, []); await c.close(); console.log('ok  ', width);
  }));
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
