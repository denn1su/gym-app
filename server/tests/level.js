// Level: Punkte und Obergrenzen, Aufstieg nach dem Training, Startseite, Profil, Freigabe, manipulierte Angaben. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), D = 864e5, MI = new Date('2026-12-23T18:00:00+01:00').getTime();
  let nr = 0;
  const wo = (tage, saetze, prs = 0, art = 'N') => ({ id: 'w' + ++nr, planId: null, dayId: null, name: 'Push', planName: '', start: MI - tage * D, end: MI - tage * D + 36e5, prs: Array.from({ length: prs }, () => ({ exId: 'bank', kind: 'Gewicht', v: 60, txt: '60 kg' })), entries: [{ id: 'e' + nr, exId: 'bank', repMin: 8, repMax: 12, rest: 90, note: '', sets: Array.from({ length: saetze }, () => ({ w: 60, r: 10, type: art, rpe: null, done: true })) }] });
  for (const width of [390, 320]) {
    const c = await b.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    await c.addInitScript(() => { const s = sessionStorage.getItem('stand'); if (s) { localStorage.setItem('eisen.v1', s); sessionStorage.removeItem('stand'); } });
    const p = await c.newPage(), errs = []; p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(MI);
    await p.goto(URL); const leer = await p.evaluate(() => JSON.parse(window.__eisenExport()));
    const setz = async x => { await p.evaluate(s => sessionStorage.setItem('stand', JSON.stringify(s)), { ...leer, ...x, updatedAt: MI + 1e9 }); await p.reload(); await p.waitForSelector('.tabs'); };
    const text = async () => (await p.textContent('main')).replace(/\s+/g, ' ');
    const passt = async n => { A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zu breit: ' + n); if (SHOTS) { await p.waitForTimeout(1400); await p.screenshot({ path: `${SHOTS}/level-${n}-${width}.png`, fullPage: true }); } };
    // [Level im Rang, fehlende Punkte, Rang, Zwischenschritt]
    const stand = async l => { await setz({ workouts: l }); await p.evaluate(() => window.EISEN.A.level()); const t = await p.locator('.lvg text').allTextContents(); return [+t[2], +(await text()).match(/nächsten Level fehlen dir (\d+) Punkte?\./)[1], t[0], t[1]]; };
    // Ohne Plan und Training stört nichts
    A.equal(await p.locator('.lvm').count(), 0);
    const zahl = async l => (await stand(l)).slice(0, 2);
    A.deepEqual(await stand([]), [1, 101, 'Neuling', 'Roheisen']);
    A.deepEqual(await zahl([wo(0, 4)]), [2, 83]);                                   // 120 Punkte
    A.deepEqual(await zahl([wo(0, 4, 1)]), [2, 58]);                                // und ein Rekord
    A.deepEqual(await zahl([wo(0, 5, 0, 'W')]), [1, 101], 'nur Aufwärmen zählt nicht');
    A.deepEqual(await zahl([wo(0, 90, 20)]), [4, 35], 'Obergrenze am Tag');         // 375
    A.deepEqual(await zahl([wo(0, 45, 9), wo(0, 45, 9)]), [4, 35], 'zweimal am Tag bringt nicht mehr');
    A.deepEqual(await zahl([wo(7, 4), wo(0, 4)]), [3, 16], 'zwei Wochen in Folge'); // 290
    A.deepEqual(await zahl([wo(14, 4), wo(0, 4)]), [3, 66], 'Lücke kostet nichts, bringt nichts');
    // Sommerzeit: Wochen in Folge über die Umstellung hinweg
    const som = [0, 7].map(d => { const w = wo(0, 4); w.start = new Date('2026-03-25T18:00:00+01:00').getTime() + d * D; w.end = w.start + 36e5; return w; });
    A.deepEqual(await zahl(som), [3, 16]);
    // Viel Verlauf: Startseite, Seite, Profil
    const viel = n => Array.from({ length: n }, (_, i) => wo(i * 2 + 1, 16)).reverse(), s = await stand(viel(30)); A.deepEqual(s.slice(2), ['Neuling', 'Stahl']);
    A.equal(await p.locator('.rge').count(), 2); A.equal(await p.locator('.rge').first().locator('> button').count(), 7); A.equal(await p.locator('.rge').last().locator('> button').count(), 10); A.equal(await p.locator('.rge .jetzt').count(), 2); A.match(await text(), /Noch \d+ Level ?bis Edelstahl/); await passt('seite');
    // Durch alle Scheiben blättern: Pfeile, Tippen, Wischen, auch noch nicht erreichte
    const oben = async () => { const t = await p.locator('.lvg text').allTextContents(); return `${t[0]} ${t[1]} ${t[2]}`; }, eigene = await oben(), weiter = p.locator('[data-a=lvSeh][data-r="1"]'), vor = p.locator('[data-a=lvSeh][data-r="-1"]');
    A.equal(await p.locator('.link.aus').count(), 1); await weiter.click(); A.equal(await oben(), 'Neuling Edelstahl 55'); A.match(await text(), /Noch \d+ Level ?bis Edelstahl im Rang Neuling/);
    await vor.click(); A.equal(await oben(), eigene, 'die eigene Scheibe zeigt das eigene Level'); await vor.click(); A.match(await text(), /Geschafft ?Schmiedeeisen, Neuling ab Level 25/);
    await p.locator('.rge').last().locator('button').nth(4).click(); A.equal(await oben(), 'Gladiator Roheisen 1'); await p.locator('.rge').first().locator('button').nth(6).click(); A.equal(await oben(), 'Gladiator Wolfram 85'); A.equal(await p.locator('.rge .an').count(), 2); await passt('blaettern');
    const wisch = d => p.evaluate(async d => { const el = document.querySelector('.lvg'), r = el.getBoundingClientRect(), y = r.y + r.height / 2, x = r.x + r.width / 2, T = (t, x) => el.dispatchEvent(new TouchEvent(t, { bubbles: true, cancelable: true, touches: t === 'touchend' ? [] : [new Touch({ identifier: 1, target: el, clientX: x, clientY: y })], changedTouches: [new Touch({ identifier: 1, target: el, clientX: x, clientY: y })] })); T('touchstart', x); for (let i = 1; i < 8; i++) T('touchmove', x + d * i * 25); T('touchend', x + d * 175); }, d);
    await wisch(-1); await p.waitForFunction(() => document.querySelector('.lvg text').textContent === 'Champion'); A.equal(await oben(), 'Champion Roheisen 1'); await p.clock.setFixedTime(MI + 2000); await p.waitForTimeout(400); await wisch(1); await p.waitForFunction(() => document.querySelector('.lvg text').textContent === 'Gladiator'); await p.clock.setFixedTime(MI); await p.waitForTimeout(400);
    await p.click('.lvt .link'); A.equal(await oben(), eigene);
    const alle = []; await p.locator('.rge').last().locator('button').first().click(); while (await vor.isEnabled()) await vor.click(); for (;;) { alle.push(await oben()); if (!await weiter.isEnabled()) break; await weiter.evaluate(k => k.click()); } A.equal(new Set(alle).size, 70, 'jede Scheibe kommt genau einmal'); A.match(alle[69], /^Mythos Wolfram/);
    // Als Medaille am Profilbild: ohne Angabe die eigene mit Ring, ohne freigegebenes Level leer
    A.deepEqual(await p.evaluate(() => [window.EISEN.lvMedaille(0), window.EISEN.lvMedaille(212).includes('>12<'), window.EISEN.lvMedaille(212).includes('class="ri"'), window.EISEN.lvMedaille().includes('class="ri"')]), ['', true, false, true]);
    await p.click('[data-a=back]'); await p.click('.lvm'); A.equal(await oben(), eigene, 'öffnet immer mit der eigenen'); await p.click('[data-a=back]'); A.equal(await p.textContent('.lvm .lvs > text'), String(s[0])); await p.click('.lvm'); A.equal(await p.textContent('.top h1'), 'Level'); await p.click('[data-a=back]'); await passt('start');
    await p.click('.tabs .mitte');await p.click('#bd [data-v=tools]'); A.equal(await p.textContent('.prof .marke .lvs > text'), String(s[0])); await passt('profil');
    await p.click('.prof .marke[data-a=level]'); await p.click('[data-a=back]'); A.equal(await p.evaluate(() => window.EISEN.UI.r), 'tools');
    // Nach Level 100 kommt der nächste Rang mit Level 1, nach dem zehnten Mythos 2 und so weiter
    const txt = g => p.evaluate(g => window.EISEN.levelTxt(g), g);
    for (const [g, t] of [[1, 'Neuling, Level 1'], [100, 'Neuling, Level 100'], [101, 'Athlet, Level 1'], [1000, 'Mythos, Level 100'], [1001, 'Mythos 2, Level 1'], [9999, 'Mythos 91, Level 99']]) A.equal(await txt(g), t);
    A.equal((await stand(viel(100)))[2], 'Athlet'); await passt('athlet');
    // Alle Namen stehen ganz auf der Scheibe
    A.deepEqual(await p.evaluate(() => { const E = window.EISEN, zu = [], d = document.createElement('div'); d.style.width = '290px'; document.body.append(d); for (let g = 1; g <= 1101; g += 5) { d.innerHTML = E.lvScheibe(g, { gross: true, ring: 50 }); d.querySelectorAll('textPath').forEach(t => { if (t.getComputedTextLength() > document.querySelector(t.getAttribute('href')).getTotalLength() * .85) zu.push(t.textContent); }); } d.remove(); return [...new Set(zu)]; }), []);
    // Jeder Rang hat einen eigenen Rahmen, jeder Schritt eine eigene Scheibe, alle Bilder sind da und liegen auch offline bereit
    const bilder = await p.evaluate(async () => { const E = window.EISEN, n = new Set(), lies = h => [...h.matchAll(/href="(img\/level\/[a-z0-9]+\.webp)"/g)].forEach(m => n.add(m[1])); for (let g = 1; g <= 2001; g += 3) { lies(E.lvScheibe(g, { gross: true })); lies(E.lvMedaille(g)); } lies(E.lvScheibe(1, { zahl: '' })); const sw = await (await fetch('sw.js')).text(), da = await Promise.all([...n].map(async b => { const i = new Image(); i.src = b; try { await i.decode(); return ''; } catch (e) { return b; } })); return [n.size, da.filter(Boolean), [...n].filter(b => !/\/r\d/.test(b) && !sw.includes(`'${b.slice(10, -5)}'`))]; });
    A.deepEqual(bilder, [35, [], []]);
    // Training beenden: Punkte, Aufstieg und Rang
    const trainiere = async () => { await p.evaluate(() => { window.EISEN.tplPlan(0); const s = JSON.parse(window.__eisenExport()); window.EISEN.A.startDay({ p: s.plans[0].id, d: s.plans[0].days[0].id }); }); await p.fill('.win', '40'); await p.fill('.rin', '8'); await p.click('.fertig'); await p.click('.wtop [data-a=finish]'); await p.click('#bd .btn:not(.ghost)'); await p.waitForSelector('.hero.ende'); return text(); };
    await setz({}); A.match(await trainiere(), /Level 2 erreicht ?Noch 8 Level bis Gusseisen/); await passt('aufstieg');
    await setz({ workouts: [wo(56, 20), wo(42, 20), wo(28, 20), wo(14, 6)] }); let t = await trainiere(); A.match(t, /\+105 Punkte ?Noch \d+ Level bis Gusseisen/); A.doesNotMatch(t, /erreicht/); await passt('plus');
    // Neue Scheibe und neuer Rang: ein Verlauf, der knapp davor endet
    for (const [ziel, re, name] of [[10, /Level 10 erreicht ?Neue Scheibe: Gusseisen/, 'scheibe'], [101, /Neuer Rang ?Athlet, Level 1/, 'rang']]) {
      // Punkte bis kurz vor das Ziel: Tage mit 20 Sätzen (200) und einer mit passendem Rest, alles in getrennten Wochen
      const soll = Array.from({ length: ziel - 1 }, (_, i) => 101 + i).reduce((a, x) => a + x, 0) - 50, l = []; let rest = soll, d = 14;
      while (rest >= 300) { l.push(wo(d, 20)); d += 14; rest -= 200; }
      l.push(wo(d, Math.floor((rest - 100) / 5) > 30 ? 30 : Math.floor((rest - 100) / 5))); l.reverse();
      await setz({ workouts: l }); A.match(await trainiere(), re); await passt(name);
    }
    // Freunde: nur mit eigener Freigabe, und nur die Zahl
    const teil = has => p.evaluate(h => window.EISEN.trainingPayload(1e6, new Set(h)), has);
    A.deepEqual((await teil(['level'])).i, { level: 101 }); A.equal(JSON.stringify(await teil(['level'])).includes('"w"'), false);
    for (const h of [[], ['erfolge', 'train', 'plan', 'termine', 'age', 'h', 'kg']]) A.equal('level' in (await teil(h)).i, false);
    A.deepEqual(await p.evaluate(() => window.EISEN.shareOnly({ v: 1, x: [], i: { level: 5, age: 30 } }, new Set(['age'])).i), { age: 30 }, 'zurückgenommen heißt gelöscht');
    const lies = v => p.evaluate(v => { const t = window.EISEN.readTraining({ v: 1, i: { level: v } }); return [t.i.level, t.i.level ? window.EISEN.lvScheibe(t.i.level) : window.EISEN.freundKopf(t)]; }, v);
    A.match((await lies(12))[1], /Neuling.*>12</); A.match((await lies(312))[1], /Maschine.*>12</);
    for (const v of ['<img src=x>', -3, 0, null, {}, [7], 1e300, '9']) { const [n, h] = await lies(v); A(n === 0 || (Number.isInteger(n) && n >= 1 && n <= 9999), String(v)); A.doesNotMatch(h, /<img|undefined|NaN/); }
    A.deepEqual(errs, []); await c.close();
  }
  await b.close(); console.log('Level: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
