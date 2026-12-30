// Abstand oben: Auf dem iPhone liegt alles unter der Weichzeichnung von iOS, anderswo kommt nichts dazu. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
// Höhe der Statusleiste: iPhone SE, 14, 17 Pro
const HANDYS = [[375, 667, 20], [390, 844, 47], [402, 874, 62]];
const oberkante = () => {
  const min = [], voll = document.querySelector('.bd') || document.querySelector('.uhr.voll') || document.querySelector('#app');
  const w = document.createTreeWalker(voll, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const e = w.currentNode.parentElement; if (!w.currentNode.data.trim() || e.closest('.vh,script,style')) continue;
    const r = document.createRange(); r.selectNodeContents(w.currentNode); const q = r.getBoundingClientRect(); if (!q.width || !q.height) continue;
    // Oberkante der Buchstaben selbst, nicht die der Zeile
    const s = getComputedStyle(e), k = document.createElement('canvas').getContext('2d'); k.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    let d = w.currentNode.data.trim(); if (s.textTransform === 'uppercase') d = d.toUpperCase();
    const m = k.measureText(d); min.push([s.writingMode === 'horizontal-tb' ? q.top + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent : q.top, d.slice(0, 20)]);
  }
  voll.querySelectorAll('svg.i,.hero.chk .ava').forEach(e => { const q = e.getBoundingClientRect(); if (q.width) min.push([q.top, 'Symbol ' + (e.closest('button') || e).className]); });
  return min.sort((a, b) => a[0] - b[0])[0];
};
(async () => {
  const b = await chromium.launch();
  for (const [width, height, st] of HANDYS) for (const iphone of [true, false]) {
    const c = await b.newContext({ viewport: { width, height }, serviceWorkers: 'block', locale: 'de-DE' });
    const p = await c.newPage(), errs = [], orte = {}; p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    if (iphone) await p.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await p.addInitScript(h => document.addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--st', h + 'px')), iphone ? st : 0);
    const sieh = async n => { await p.waitForTimeout(260); await p.evaluate(() => scrollTo(0, 0)); orte[n] = await p.evaluate(oberkante); if (process.env.BILD) await p.screenshot({ path: `${process.env.BILD}/${width}-${iphone ? 'iphone' : 'sonst'}-${n}.png` }); };
    const tu = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]);
    await p.goto(URL); A.equal(await p.evaluate(() => document.documentElement.classList.contains('weich')), iphone);
    await sieh('start'); await tu('useTpl', { v: 0 });
    for (const v of ['home', 'plans', 'history', 'friends', 'tools']) { await tu('tab', { v }); await sieh('tab-' + v); }
    for (const v of ['me', 'account', 'plates', 'orm', 'timer', 'settings', 'backup']) { await tu('tab', { v: 'tools' }); await tu('sub', { v }); await sieh('profil-' + v); }
    await tu('tab', { v: 'home' }); await p.click('[data-a=back],[data-a=sub]', { timeout: 300 }).catch(() => {});
    // Fenster und Köpfe, die es sonst nur mit Konto gibt
    await tu('tab', { v: 'home' }); await p.evaluate(() => EISEN.sheet('denn1su', '<span class="ava voll"></span>').classList.add('foto')); await sieh('foto'); await p.evaluate(() => EISEN.closeSheet());
    await p.evaluate(() => { document.querySelector('main').innerHTML = '<section class="hero chk"><button class="ib">' + EISEN.ic('left') + '</button><button class="row grow"><span class="ava s">H</span><span>hansi</span></button></section><div style="height:3000px"></div>'; document.querySelector('.pb').classList.add('fest'); }); await sieh('chat');
    if (iphone) { await p.evaluate(() => scrollTo(0, 900)); orte['chat, gescrollt'] = await p.evaluate(oberkante); }
    await tu('tab', { v: 'home' }); await tu('chooseDay'); await tu('startFree'); await tu('wAddEx'); await p.click('[data-pick]'); await sieh('training');
    await tu('uVoll'); await sieh('stoppuhr'); await tu('uVoll');
    await p.click('.btn.pri[data-a=done]'); await tu('finish'); await p.click('#askOk'); await sieh('ende');
    const oben = Object.entries(orte).filter(([, o]) => o);
    if (iphone) for (const [n, [y, t]] of oben) A(y >= st * 1.75, `${width}: ${n} „${t}“ bei ${y}`);
    A.equal(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ob').trim() === '0px'), !iphone);
    console.log(`ok   ${width} px, ${iphone ? 'iPhone' : 'Browser'}: ${oben.length} Seiten und Fenster, oberste Stelle ${Math.round(Math.min(...oben.map(o => o[1][0])))}`);
    if (process.env.ORTE) console.log(JSON.stringify(orte)); A.deepEqual(errs, []); await c.close();
  }
  await b.close(); console.log('OK');
})().catch(e => { console.error(e.message); process.exit(1); });
