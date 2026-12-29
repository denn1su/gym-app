// Kilo in 3D: Zeichner lädt, Farben, Kleidung, alle Dateien vollständig, Rückfall auf die fertigen Bilder. Braucht WebGL 2, hier in Software. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw'), A = require('assert'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS, ORT = path.join(__dirname, '../../docs/img/kilo/');
const kopf = f => { const b = zlib.gunzipSync(fs.readFileSync(f)); return JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  const seite = async o => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, k3: true, serviceWorkers: 'block', locale: 'de-DE', ...o }), p = await c.newPage(); p.setDefaultTimeout(30000); p.on('pageerror', e => errs.push(e.message)); return p; };
  const p = await seite(); await p.goto(URL); await p.waitForSelector('.tabs');
  // Zu jedem Teil und jedem Sticker gibt es Netz, Bild und Gesichter
  const [zeug, sticker] = await p.evaluate(() => [window.EISEN.KILOZEUG.map(z => z[0]), window.EISEN.STICKER_IDS || []]);
  for (const z of zeug) { A(kopf(`${ORT}3d/z-${z}.bin`).length, z); A(fs.existsSync(`${ORT}figur/t-${z}.webp`), 'Bild ' + z); }
  for (const f of fs.readdirSync(ORT + '3d/st')) for (const g of kopf(ORT + '3d/st/' + f).f) A(fs.existsSync(`${ORT}3d/g/${g.replace(/\//g, '_').replace(/,/g, '-')}.webp`), `${f}: ${g}`);
  for (const s of sticker) A(fs.existsSync(`${ORT}3d/st/${s}.bin`), 'Sticker ' + s);
  // Mittlere Farbe des Bauchs und wie viel gemalt ist
  const mal = async look => { await p.evaluate(l => { const E = window.EISEN, [st, f, k] = l.split('|'); document.querySelector('#probe')?.remove(); const d = document.createElement('div'); d.id = 'probe'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:200px;background:#17191D'; d.innerHTML = E.kiloStark({ st: [...st].map(Number), f, k: k ? k.split(',') : [] }); document.body.append(d); }, look); await p.waitForFunction(l => document.querySelector('#probe canvas')?.dataset.da === l, look);
    return p.evaluate(() => { const c = document.querySelector('#probe canvas'), n = c.width, x = c.getContext('2d'), q = x.getImageData(0, 0, n, n).data, bei = (a, b) => { const i = ((b * n | 0) * n + (a * n | 0)) * 4; return [...q.slice(i, i + 4)]; }; let voll = 0; for (let i = 3; i < q.length; i += 4) voll += q[i] > 128; return { n, d3: c.dataset.k3, voll: voll / n / n, kopf: bei(.5, .22), brust: bei(.5, .62), bauch: bei(.5, .8) }; }); };
  const blau = await mal('000000|blau|'); A(blau.d3, 'nicht in 3D gezeichnet'); A(blau.voll > .3 && blau.voll < .8, 'Fläche ' + blau.voll); A(blau.kopf[2] > blau.kopf[0] + 50, 'blau: ' + blau.kopf); A(Math.min(...blau.bauch) > 120, 'Bauch: ' + blau.bauch);
  const rot = await mal('333333|rot|tank.gelb'); A(rot.kopf[0] > rot.kopf[2] + 50, 'rot: ' + rot.kopf); A(rot.brust[0] > 90 && rot.brust[2] < rot.brust[0] - 40, 'gelb: ' + rot.brust);
  const stark = await mal('555555|blau|'); A(Math.abs(stark.voll - blau.voll) > .004, 'Muskeln ändern den Umriss');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/k3-probe.png' });
  await p.close();
  // Startseite: zu jedem Hantelbild Weg und Tiefe, Kilo steht im Bild, und ein Tipp wechselt das Motiv samt Kilo
  const h = await seite({ reducedMotion: 'reduce' }); await h.goto(URL); await h.waitForSelector('.hero.bild>canvas.da');
  const heim = () => h.evaluate(() => { const c = document.querySelector('.hero.bild>canvas'), q = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < q.length; i += 4) n += q[i] > 200; return { voll: n / (q.length / 4), img: document.querySelector('.hero.bild>img').getAttribute('src'), nr: c.dataset.nr }; });
  const gesehen = new Set(); for (let i = 0; i < 5; i++) { await h.waitForFunction(() => { const c = document.querySelector('.hero.bild>canvas'); return c.dataset.da === c.dataset.nr && c.classList.contains('da'); }); const x = await heim(); A(x.voll > .01 && x.voll < .2, `${x.img}: ${x.voll}`); A(x.nr.startsWith(x.img.match(/start\/(\w+)\.webp/)[1])); gesehen.add(x.img); if (SHOTS) await h.screenshot({ path: `${SHOTS}/k3-heim${i}.png` }); await h.locator('.hero.bild>img').click({ position: { x: 300, y: 60 } }); }
  A.equal(gesehen.size, 5); await h.close();
  // Fehlen die Dateien, kommt das fertige Bild
  const q = await seite(); await q.route('**/img/kilo/3d/**', r => r.abort()); await q.goto(URL); await q.waitForSelector('.tabs'); await q.evaluate(() => window.EISEN.A.kiloSeh()); await q.waitForFunction(() => document.querySelector('canvas.mu')?.dataset.da); A.equal(await q.evaluate(() => document.querySelector('canvas.mu').dataset.k3 || ''), '');
  await q.close();
  // Ruhige Bewegungen: ein Bild, das steht
  const r = await seite({ reducedMotion: 'reduce' }); await r.goto(URL); await r.waitForSelector('.tabs'); await r.evaluate(() => window.EISEN.A.kiloSeh()); await r.waitForFunction(() => document.querySelector('canvas.mu')?.dataset.da); const bild = () => r.evaluate(() => document.querySelector('canvas.mu').toDataURL()), eins = await bild(); await r.waitForTimeout(500); A.equal(await bild(), eins);
  A.deepEqual(errs, []); await b.close(); console.log('OK');
})().catch(e => { console.error(process.env.SPUR ? e.stack : e.message); process.exit(1); });
