// Ferrito in der App: Pause, Übung geschafft, Rekord, letzter Satz, Planen, Eiweißziel, leere Seiten, nie bei Fehlern. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const w of [390, 320]) {
    const c = await b.newContext({ viewport: { width: w, height: w === 390 ? 844 : 640 }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    // Neuer Stand erst beim Laden, sonst überschreibt ihn die App beim Verlassen
    await c.addInitScript(() => { const s = sessionStorage.getItem('stand'); if (s) { localStorage.setItem('eisen.v1', s); sessionStorage.removeItem('stand'); } localStorage.setItem('eisen.tour', '1'); });
    const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    const shot = async n => { if (SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: `${SHOTS}/kilo-${n}-${w}.png` }); } };
    // Hinweis mit Ferrito: Bild geladen, ganz im Bild, Text dabei
    const meldung = async (t, k) => {
      await p.waitForFunction(k => { const i = document.querySelector('.toast.mit .kilo'); return i && i.src.includes(k) && i.complete && i.naturalWidth; }, k);
      A.match(await p.textContent('.toast'), t); await p.waitForTimeout(400);
      const r = await p.evaluate(() => { const r = document.querySelector('.toast').getBoundingClientRect(); return [r.left, innerWidth - r.right, r.top, innerHeight - r.bottom]; }); A(r.every(x => x >= 0), 'Hinweis ragt hinaus ' + r);
    };
    const passt = async n => A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zu breit: ' + n);
    const zeigt = async (k, n) => { await p.waitForFunction(k => [...document.querySelectorAll('.kilo')].some(i => i.src.includes(k) && i.complete && i.naturalWidth), k); await passt(n); await shot(n); };
    await p.goto(URL);
    const geh = v => p.evaluate(v => window.EISEN.A.tab({ v }), v), sub = v => p.evaluate(v => window.EISEN.A.sub({ v }), v);
    await geh('plans'); await zeigt('/dabei.webp', 'plaene'); await geh('tools'); await zeigt('/heben.webp', 'profil');
    await sub('food'); await zeigt('/shake.webp', 'essen-aus'); await sub('timer'); await zeigt('/shake.webp', 'timer');
    // Früheres Training mit 40 kg, heute zwei Übungen
    await p.evaluate(() => {
      const E = window.EISEN; E.tplPlan(0); const s = JSON.parse(window.__eisenExport()), t = Date.now() - 7 * 864e5, d = s.plans[0].days[0]; d.items = d.items.slice(0, 2).map(i => ({ ...i, sets: 2 }));
      s.workouts = [{ id: 'alt', planId: s.plans[0].id, dayId: d.id, name: 'Push', planName: '', start: t, end: t + 36e5, prs: [], entries: d.items.map((i, k) => ({ id: 'e' + k, itemId: i.id, exId: i.exId, repMin: 8, repMax: 12, rest: 90, note: '', sets: [1, 2].map(() => ({ w: 40, r: 8, type: 'N', rpe: null, done: true })) })) }];
      sessionStorage.setItem('stand', JSON.stringify(s));
    });
    await p.goto(URL);
    await p.evaluate(() => { const s = JSON.parse(window.__eisenExport()); window.EISEN.A.startDay({ p: s.plans[0].id, d: s.plans[0].days[0].id }); });
    const fertig = async (kg, wdh) => { await p.fill('.win', String(kg)); await p.fill('.rin', String(wdh)); await p.click('.fertig'); };
    await fertig(40, 8); await zeigt('/shake.webp', 'pause'); A.equal(await p.locator('.toast.mit').count(), 0, 'nach einem gewöhnlichen Satz stört nichts');
    const fest = () => p.evaluate(() => { scrollTo(0, 0); return document.querySelector('.rest .kilo').getBoundingClientRect().top - document.querySelector('.fertig').getBoundingClientRect().bottom; });
    if (w === 390) A(await fest() >= -8, 'Ferrito verdeckt „Satz fertig“: ' + await fest());
    await fertig(40, 8); await meldung(/^Übung geschafft$/, '/stark.webp'); await shot('uebung');
    await p.click('.fertig'); await fertig(50, 8); await meldung(/^Neuer Rekord: 50 kg$/, '/heben.webp'); await shot('rekord');
    await p.waitForSelector('.toast', { state: 'detached' }); await fertig(50, 7); await meldung(/^Alles geschafft$/, '/klatsch.webp'); await shot('alles');
    await p.evaluate(() => window.EISEN.A.tAdd({ v: -9999 })); await zeigt('/heben.webp', 'weiter');
    // Fehler und gewöhnliche Hinweise bleiben ohne Ferrito
    await p.evaluate(() => window.EISEN.toast('<b>x</b>')); A.equal(await p.locator('.toast .kilo').count(), 0); A.equal(await p.textContent('.toast'), '<b>x</b>');
    await p.evaluate(() => window.EISEN.toast('<i>x</i>', 'hi')); A.equal(await p.locator('.toast i').count(), 0, 'Text wird maskiert');
    await p.click('.wtop [data-a=finish]'); await p.click('#bd .btn:not(.ghost)'); await zeigt('/jubel.webp', 'ende');
    await geh('home'); await p.evaluate(() => window.EISEN.A.tpNew({ t: Date.now() + 864e5 })); await p.click('#tpOk'); await meldung(/^Training geplant$/, '/dabei.webp'); await shot('geplant'); await p.click('#bd [data-a=close]');
    // Eiweißziel: einmal beim Erreichen, danach wieder gewöhnlich
    await p.evaluate(() => { const s = JSON.parse(window.__eisenExport()); s.diet = { ...s.diet, on: true, kcal: 2500, ew: 30 }; s.foods = [{ id: 'e_t', q: 'own', name: 'Quark', marke: '', code: '', kcal: 67, ew: 12, kh: 4, fe: 0.2, ml: 0, tr: 0, port: null, g: 200, t: Date.now() }]; sessionStorage.setItem('stand', JSON.stringify(s)); });
    await p.goto(URL); await sub('food'); await zeigt('/shake.webp', 'essen-leer');
    const iss = async () => { await p.click('main [data-a=fAdd]'); await p.click('#fres [data-a=fPick]'); await p.click('#fmOk'); };
    await iss(); A.equal(await p.textContent('.toast'), 'Eingetragen'); A.equal(await p.locator('main .kilo').count(), 0);
    await iss(); await meldung(/^Eiweißziel geschafft$/, '/stark.webp'); await shot('eiweiss'); await iss(); A.equal(await p.textContent('.toast'), 'Eingetragen');
    await c.close();
  }
  A.deepEqual(errs, []); await b.close(); console.log('Ferrito: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
