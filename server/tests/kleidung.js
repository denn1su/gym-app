// Ferrito umfärben und anziehen: Freischalten nach Level, anprobieren, ein Teil je Platz, Bild, fremde und kaputte Angaben, Freigabe. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS, D = 864e5, MI = new Date('2026-12-23T18:00:00+01:00').getTime();
const wo = i => ({ id: 'w' + i, planId: null, dayId: null, name: 'Training', planName: '', start: MI - (i * 2 + 1) * D, end: MI - (i * 2 + 1) * D + 36e5, prs: [], entries: [['bank', 6], ['lh_rudern', 6], ['squat', 6]].map(([exId, n], j) => ({ id: 'e' + i + j, exId, repMin: 8, repMax: 12, rest: 90, note: '', sets: Array.from({ length: n }, () => ({ w: 40, r: 8, type: 'N', rpe: null, done: true })) })) });
(async () => {
  const b = await chromium.launch(), errs = [];
  await Promise.all([390, 320].map(async width => {
    const c = await b.newContext({ viewport: { width, height: width === 390 ? 844 : 640 }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    await c.addInitScript(() => { const s = sessionStorage.getItem('stand'); if (s) { localStorage.setItem('eisen.v1', s); sessionStorage.removeItem('stand'); } });
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(MI);
    await p.goto(URL); const leer = await p.evaluate(() => JSON.parse(window.__eisenExport()));
    const setz = async (n, kilo) => { await p.evaluate(s => sessionStorage.setItem('stand', JSON.stringify(s)), { ...leer, workouts: Array.from({ length: n }, (_, i) => wo(i)).reverse(), settings: { ...leer.settings, ...(kilo === undefined ? {} : { kilo }) }, updatedAt: MI + 1e9 }); await p.reload(); await p.waitForSelector('.tabs'); };
    const mein = () => p.evaluate(() => JSON.parse(window.__eisenExport()).settings.kilo), da = t => p.waitForFunction(t => { const c = document.querySelector('canvas.mu'); return c && (c.dataset.da || '').endsWith(t); }, t);
    const shot = async n => { A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zu breit: ' + n); if (SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${SHOTS}/kleid-${n}-${width}.png` }); } };
    // Neu: nur Blau, Gold lässt sich anprobieren, aber nicht behalten
    await setz(0); await p.click('.tabs [data-a=alles]'); await p.locator('#bd [data-a=alGo]').filter({ hasText: 'Ferrito' }).click(); await da('|blau|'); await shot('neu');
    A.equal(await p.evaluate(() => { const y = [...document.querySelectorAll('.kfa button')].map(b => b.offsetTop); return y.filter(v => v === y[0]).length; }), 4, 'Farben stehen nicht nebeneinander'); await p.click('[data-a=kiloFarbe][data-v=gold]'); await da('|gold|'); A.match(await p.textContent('.kib'), /Gold bekommst du ab Rang Athlet/); A.equal((await mein()).f, 'blau'); await shot('gold');
    await p.click('[data-a=kiloTab][data-v=zeug]'); await da('|blau|'); await p.click('[data-a=kiloZeug][data-v=krone]'); await da('|blau|krone'); A.match(await p.textContent('.kib'), /Für Krone fehlen dir noch 3000 Münzen/); A.deepEqual((await mein()).k, []);
    // Mittleres Level: anziehen, Stofffarbe, ein Teil je Platz, ausziehen, bleibt nach dem Neuladen
    await setz(60); await p.click('.lvm'); await p.waitForSelector('#meinKilo canvas'); await shot('level'); await p.click('#meinKilo .btn');
    await p.click('[data-a=kiloTab][data-v=farbe]'); await p.click('[data-a=kiloFarbe][data-v=rot]'); await p.click('[data-a=kiloTab][data-v=zeug]'); await p.click('[data-a=kiloZeug][data-v=stirnband]'); await p.click('[data-a=kiloZeug][data-v=tank]'); await p.click('[data-a=kiloStoff][data-v=schwarz]'); await p.click('[data-a=kiloZeug][data-v=cap]'); await da('|rot|cap.weiss,tank.schwarz'); await shot('an');
    A.deepEqual(await mein(), { f: 'rot', k: ['cap.weiss', 'tank.schwarz'] });
    // Filter und Umfärben: ein angezogenes Teil wird erst gewählt, dann umgefärbt, ohne es auszuziehen. Die Farben stehen dabei im Bild
    await p.click('[data-a=kiloArt][data-v=an]'); A.equal(await p.locator('[data-a=kiloZeug]').count(), 2); await p.click('[data-a=kiloArt][data-v=kopf]'); A(await p.locator('[data-a=kiloZeug][data-v=cap]').count()); A.equal(await p.locator('[data-a=kiloZeug][data-v=tank]').count(), 0);
    await p.click('[data-a=kiloArt][data-v=an]'); await p.click('[data-a=kiloZeug][data-v=tank]'); A.deepEqual((await mein()).k, ['cap.weiss', 'tank.schwarz']); await p.evaluate(() => scrollTo(0, 9999)); await p.click('[data-a=kiloStoff][data-v=weiss]'); A.deepEqual((await mein()).k, ['cap.weiss', 'tank.weiss']); await shot('filter');
    A(await p.evaluate(() => { const r = document.querySelector('.kib .kst').getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight * .75; }), 'Farbwahl nicht im Bild');
    await p.click('[data-a=kiloStoff][data-v=schwarz]'); await p.click('[data-a=kiloAus]'); A.deepEqual((await mein()).k, ['cap.weiss']); await p.click('[data-a=kiloArt][data-v=alle]'); await p.click('[data-a=kiloZeug][data-v=tank]'); await p.click('[data-a=kiloStoff][data-v=schwarz]'); await p.click('[data-a=kiloZeug][data-v=cap]'); A.deepEqual((await mein()).k, ['cap.weiss', 'tank.schwarz']);
    // Anzug: Hemd, Weste und Sakko liegen übereinander, Dickes und Handschuhe passen nicht dazu
    A.deepEqual(await p.evaluate(() => [['hemd.weiss', 'anzugweste.navy', 'sakko.navy', 'fliege.rot', 'ansteckblume.weiss', 'anzughose.navy'], ['hoodie.rot', 'sakko.navy', 'anzugweste.rot'], ['sakko.navy', 'handschuhe', 'shirt.rot'], ['hemd.weiss', 'hemd.rot', 'tank.rot', 'gibtsnicht']].map(k => window.EISEN.kiloLook({ k }).k.join())), ['ansteckblume.weiss,anzughose.navy,anzugweste.navy,fliege.rot,hemd.weiss,sakko.navy', 'hoodie.rot', 'sakko.navy,shirt.rot', 'hemd.weiss']);
    await p.click('[data-a=kiloStoff][data-v=lila]'); A.match(await p.textContent('.kib'), /Stoff Lila bekommst du ab/); A.deepEqual((await mein()).k, ['cap.weiss', 'tank.schwarz']);
    await p.click('[data-a=kiloTab][data-v=muskeln]'); A.equal(await p.locator('.mbar').count(), 6); await shot('muskeln'); await p.click('[data-a=kiloTab][data-v=zeug]'); await p.click('[data-a=kiloZeug][data-v=cap]'); A.deepEqual((await mein()).k, ['tank.schwarz']);
    // Nichts über dem eigenen Level und nichts Unbekanntes, auch nicht aus einer Sicherung
    const zeig = async () => { await p.evaluate(() => window.EISEN.A.kiloSeh()); await p.waitForFunction(() => document.querySelector('canvas.mu').dataset.da); return p.evaluate(() => document.querySelector('canvas.mu').dataset.da.split('|').slice(1).join('|')); };
    await setz(5, { f: 'diamant', k: ['krone', 'cap.rot', '<img src=x>', 'stirnband.rot', 7] }); A.equal(await zeig(), 'blau|stirnband.rot');
    for (const x of ['x', null, 3, [], { f: 1, k: 'y' }]) { await setz(5, x); A.equal(await zeig(), 'blau|'); }
    A.deepEqual(await p.evaluate(() => window.EISEN.kiloLook({ f: '"><b>', k: ['krone', 'cap.rot', 'cap.gelb', '__proto__', 'tank.<b>', ['x']] })), { f: 'blau', k: ['krone', 'tank.weiss'] });
    // Freunde: nur mit Freigabe, streng gelesen
    const teil = await p.evaluate(() => { const E = window.EISEN, mit = E.trainingPayload(1e5, new Set(['kilo'])), ohne = E.trainingPayload(1e5, new Set(['level'])), les = kilo => E.readTraining({ v: 1, i: { kilo } }).i.kilo; return [Object.keys(mit.i), Object.keys(ohne.i), Object.keys(E.shareOnly(JSON.parse(JSON.stringify(mit)), new Set(['level'])).i), les({ st: [9, -1, 'x', 2.4, 5, 0], f: 'gold', k: ['krone', '<b>'] }), les({ st: [1], f: 'gold' }), les('x')]; });
    A.deepEqual(teil.slice(0, 3), [['kilo'], ['level'], []]); A.equal(teil[3].f, 'gold'); A.deepEqual(teil[3].k, ['krone']); A(teil[3].st.length === 6 && teil[3].st.every(x => Number.isInteger(x) && x >= 0 && x <= 5)); A.deepEqual(teil.slice(4), [null, null]);
    if (SHOTS && width === 390) {
      await p.evaluate(async () => { const E = window.EISEN, d = document.createElement('div'); d.id = 'alle'; d.style.cssText = 'position:absolute;inset:0;z-index:99;background:#17191D;width:1500px;display:flex;flex-wrap:wrap'; const L = [...E.KILOFARBEN.map(f => `222222|${f[0]}|`), ...['000000|blau|cap.rot,tank.weiss,hose.schwarz', '333333|gold|kette,krone,umhang.rot', '555555|rot|guertel,hose.schwarz,stirnband.weiss', '514253|schwarz|brille,kette,cap.gelb', '250505|gruen|bandagen.rot,muetze.gelb,hose.navy', '143210|pink|kopfhoerer,tank.lila', '555555|galaxie|umhang.navy,krone,guertel', '333333|weiss|tank.navy,hose.rot,guertel,brille', '505050|blau|tank.gelb,hose.schwarz', '050505|lila|tank.weiss,hose.navy,guertel', '444444|lava|bandagen.schwarz,kette']]; for (const k of L) { const c = document.createElement('canvas'); c.width = c.height = 480; c.style.width = '250px'; c.getContext('2d').drawImage((await E.muFigur(k))(5), 0, 0); d.append(c); } document.body.append(d); scrollTo(0, 0); });
      await p.setViewportSize({ width: 1500, height: 1250 }); await p.screenshot({ path: SHOTS + '/kleid-alle.png' });
    }
    await c.close(); console.log(`ok   ${width} px`);
  }));
  A.deepEqual(errs, []); await b.close(); console.log('OK');
})().catch(e => { console.error(process.env.SPUR ? e.stack : e.message); process.exit(1); });
