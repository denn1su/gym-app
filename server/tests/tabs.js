// Tab-Wechsel: Glocke, Zurück-Pfeil und Leiste unten bleiben auf jeder Seite an derselben Stelle, auch mitten in der Bewegung. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
const TABS = ['home', 'plans', 'history', 'friends', 'tools'];
const orte = () => {
  const o = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(' '); };
  return { glocke: o('#app .glo'), bild: o('#app>.pb'), leiste: [...document.querySelectorAll('.tabs button')].map((_, i) => o(`.tabs button:nth-child(${i + 1})`)).join('|') };
};
(async () => {
  const b = await chromium.launch();
  for (const [width, height, st] of [[320, 568, 20], [390, 844, 47], [820, 1180, 24]]) for (const iphone of [true, false]) {
    const c = await b.newContext({ viewport: { width, height }, serviceWorkers: 'block', locale: 'de-DE' });
    const p = await c.newPage(), errs = []; p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    if (iphone) await p.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await p.addInitScript(h => document.addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--st', h + 'px')), iphone ? st : 0);
    const tu = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]);
    await p.goto(URL); await tu('useTpl', { v: 0 }); await tu('tab', { v: 'home' });
    const soll = await p.evaluate(orte); A(soll.glocke && soll.bild);
    await p.evaluate(() => { document.querySelector('.tabs').id = 'dieselbe'; });
    for (const von of TABS) for (const nach of TABS) {
      if (von === nach) continue;
      await tu('tab', { v: von }); await p.evaluate(() => scrollTo(0, 300));
      // Direkt nach dem Wechsel und mitten in der Bewegung messen
      const ist = await p.evaluate(([v, f]) => {
        const g = eval(f), l = []; EISEN.A.tab({ v }); l.push(g());
        document.getAnimations().forEach(a => { a.pause(); a.currentTime = 80; }); l.push(g());
        const an = document.getAnimations().length; document.getAnimations().forEach(a => a.finish()); l.push(g());
        return { l, an, on: [...document.querySelectorAll('.tabs [aria-current=page]')].map(x => x.dataset.v).join() };
      }, [nach, `(${orte})`]);
      ist.l.forEach(x => A.deepEqual(x, nach === 'tools' ? { ...soll, bild: null } : soll, `${width}: ${von} nach ${nach}`)); A(ist.an > 0); A.equal(ist.on, nach === 'tools' ? '' : nach); A.equal(await p.locator('.tabs.ohne').count(), nach === 'tools' ? 1 : 0);
    }
    A(await p.evaluate(() => !!document.querySelector('#dieselbe.tabs')), 'Leiste wurde neu gebaut');
    // Die Markierung steht am Ende genau über dem Tab
    for (const v of TABS.slice(0, 4)) { await tu('tab', { v }); await p.evaluate(() => document.getAnimations().forEach(a => a.finish())); A(await p.evaluate(() => Math.abs(document.querySelector('.stg').getBoundingClientRect().x - document.querySelector('.tabs .on').getBoundingClientRect().x) < 1.5), v); }
    // Untertabs im Verlauf und Zurück-Pfeil
    await tu('tab', { v: 'history' }); const sub = () => p.evaluate(() => Math.round(document.querySelector('.sub').getBoundingClientRect().y)), y = await sub();
    for (const v of ['ex', 'mus', 'body', 'cal']) { await tu('stTab', { v }); A.equal(await sub(), y, v); }
    await tu('tab', { v: 'tools' }); await tu('sub', { v: 'settings' }); A.equal(await p.evaluate(() => { const r = document.querySelector('.top .ib').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(' '); }), soll.glocke);
    // Profilbild auch auf Unterseiten an derselben Stelle, keine Überschrift läuft darunter
    for (const v of Object.keys(await p.evaluate(() => EISEN.SUB)).filter(v => !['plan', 'hdetail', 'wedit', 'dish', 'friend', 'ftrain', 'chat', 'admin'].includes(v))) {
      const q = await p.evaluate(([v, f]) => { scrollTo(0, 0); EISEN.A.sub({ v }); if (EISEN.UI.r !== v) return null; const h = document.querySelector('.top h1,.hero h1'), g = document.createRange(); if (h) g.selectNodeContents(h); return { bild: eval(f)().bild, frei: !h || [...g.getClientRects()].every(r => r.right <= document.querySelector('.pb').getBoundingClientRect().left) }; }, [v, `(${orte})`]);
      if (q) A.deepEqual(q, { bild: soll.bild, frei: true }, v);
    }
    // Schnelles Tippen und Neuaufbau mitten in der Bewegung lassen nichts hängen
    await p.evaluate(() => { for (const v of ['home', 'tools', 'plans', 'friends', 'history']) EISEN.A.tab({ v }); EISEN.render(); }); await p.waitForTimeout(500);
    A.equal(await p.evaluate(() => document.querySelector('#app').className + document.getAnimations().length), '0');
    // Weniger Bewegung eingestellt: keine Animation
    await p.emulateMedia({ reducedMotion: 'reduce' }); A.equal(await p.evaluate(() => { EISEN.A.tab({ v: 'home' }); return document.getAnimations().length; }), 0);
    A.deepEqual(errs, []); await c.close(); console.log(`ok   ${width} px, ${iphone ? 'iPhone' : 'Browser'}: Glocke ${soll.glocke}`);
  }
  await b.close(); console.log('OK');
})().catch(e => { console.error(e.message); process.exit(1); });
