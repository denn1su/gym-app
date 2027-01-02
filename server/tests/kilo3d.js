// Ferrito in 3D: Zeichner lädt, Farben, Kleidung, alle Dateien vollständig, Rückfall auf die fertigen Bilder. Braucht WebGL 2, hier in Software. Aufruf wie kalender.js, Anleitung in der README.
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
    return p.evaluate(() => { const c = document.querySelector('#probe canvas'), n = c.width, x = c.getContext('2d'), q = x.getImageData(0, 0, n, n).data, bei = (a, b) => { const i = ((b * n | 0) * n + (a * n | 0)) * 4; return [...q.slice(i, i + 4)]; }; let voll = 0; for (let i = 3; i < q.length; i += 4) voll += q[i] > 128; return { n, d3: c.dataset.k3, voll: voll / n / n, kopf: bei(.5, .22), brust: bei(.5, .55), maul: bei(.45, .38) }; }); };
  const blau = await mal('000000|blau|'); A(blau.d3, 'nicht in 3D gezeichnet'); A(blau.voll > .2 && blau.voll < .8, 'Fläche ' + blau.voll); A(blau.kopf[2] > blau.kopf[0] + 50, 'blau: ' + blau.kopf); A(Math.max(...blau.maul.slice(0, 3)) - Math.min(...blau.maul.slice(0, 3)) < 60, 'Maul: ' + blau.maul);
  const rot = await mal('333333|rot|tank.gelb'); A(rot.kopf[0] > rot.kopf[2] + 50, 'rot: ' + rot.kopf); A(rot.brust[0] > 90 && rot.brust[2] < rot.brust[0] - 40, 'gelb: ' + rot.brust);
  const stark = await mal('555555|blau|'); A(Math.abs(stark.voll - blau.voll) > .004, 'Muskeln ändern den Umriss');
  if (SHOTS) await p.screenshot({ path: SHOTS + '/k3-probe.png' });
  await p.close();
  // Startseite: zu jedem Hantelbild Weg und Tiefe, Ferrito steht im Bild, und ein Tipp wechselt das Motiv samt Ferrito
  const h = await seite({ reducedMotion: 'reduce' }); await h.goto(URL); await h.waitForSelector('.hero.bild>canvas.da');
  const heim = () => h.evaluate(() => { const c = document.querySelector('.hero.bild>canvas'), q = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < q.length; i += 4) n += q[i] > 200; return { voll: n / (q.length / 4), img: document.querySelector('.hero.bild>img').getAttribute('src'), nr: c.dataset.nr }; });
  const gesehen = new Set(); for (let i = 0; i < 5; i++) { await h.waitForFunction(() => { const c = document.querySelector('.hero.bild>canvas'); return c.dataset.da === c.dataset.nr && c.classList.contains('da'); }); const x = await heim(); A(x.voll > .01 && x.voll < .2, `${x.img}: ${x.voll}`); A(x.nr.startsWith(x.img.match(/start\/(\w+)\.webp/)[1])); gesehen.add(x.img); if (SHOTS) await h.screenshot({ path: `${SHOTS}/k3-heim${i}.png` }); await h.locator('.hero.bild>img').click({ position: { x: 300, y: 60 } }); }
  A.equal(gesehen.size, 5); await h.close();
  // Drehbuch der Startseite: Ferrito ist zuerst draußen, kommt herein (gehen, joggen, springen), trägt beim Boxen rote Handschuhe und ist nach dem Abgang wieder weg
  const d = await seite(); await d.goto(URL); await d.waitForSelector('.tabs');
  const gemalt = (start, plan, t, rot_) => d.evaluate(async ({ start, plan, t, rot_ }) => { const m = await import('./kilo3d.js?14'); await m.bereit(); for (const a of plan) if (a[0] === 'akt') await m.ladeAkt(a[1]);
    const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:200px'; document.body.append(c); await new Promise((dann, schief) => m.zeig(c, { bew: 'heim', start, look: '000000|blau|', hoch: .65, gr: 300, fest: t, einmal: true, dreh: { plan, akte: [], zuletzt: [], seit: 0 }, dann, schief }));
    const q = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, rot = 0; for (let i = 3; i < q.length; i += 4) { n += q[i] > 200; rot += q[i] > 200 && q[i - 3] > 150 && q[i - 1] < 90; } c.remove(); return rot_ ? rot : n / (q.length / 4); }, { start, plan, t, rot_ });
  for (const [start, ein] of [['liegend', ['ein', 'gehen', 38]], ['kugel', ['ein', 'joggen', 0]], ['scheiben', ['ein', 'sprung']], ['stapel', ['ein', 'gehen', -30]], ['langhantel', ['ein', 'sprung']]]) {
    A.equal(await gemalt(start, [ein], .02), 0, start + ': am Anfang draußen'); const da = await gemalt(start, [ein, ['warte', 9]], 12); A(da > .01 && da < .2, `${start}: steht im Bild, ${da}`); }
  const ohne = await gemalt('kugel', [['warte', 1]], .5, 1), mit = await gemalt('kugel', [['warte', .1], ['akt', 'boxen']], 2, 1); A(ohne < 5 && mit > 40, `rote Boxhandschuhe: ${ohne} ${mit}`);
  A.equal(await gemalt('kugel', [['warte', .1], ['aus', 'gehen', 0], ['weg', 5]], 9), 0, 'nach dem Abgang weg'); A.equal(await gemalt('scheiben', [['warte', .1], ['aus', 'sprung'], ['weg', 5]], 5), 0, 'abgesprungen');
  await d.close();
  // Fehlen die Dateien, kommt das fertige Bild
  const q = await seite(); await q.route('**/img/kilo/3d/**', r => r.abort()); await q.goto(URL); await q.waitForSelector('.tabs'); await q.evaluate(() => window.EISEN.A.kiloSeh()); await q.waitForFunction(() => document.querySelector('canvas.mu')?.dataset.da); A.equal(await q.evaluate(() => document.querySelector('canvas.mu').dataset.k3 || ''), '');
  await q.close();
  // Ruhige Bewegungen: ein Bild, das steht
  const r = await seite({ reducedMotion: 'reduce' }); await r.goto(URL); await r.waitForSelector('.tabs'); await r.evaluate(() => window.EISEN.A.kiloSeh()); await r.waitForFunction(() => document.querySelector('canvas.mu')?.dataset.da); const bild = () => r.evaluate(() => document.querySelector('canvas.mu').toDataURL()), eins = await bild(); await r.waitForTimeout(500); A.equal(await bild(), eins);
  await r.close();
  // Übungen: zu jeder aus der Auswahl eine Bewegung, alle Zahlen heil, Hände an der Stange, alle Netze gültig
  const u = await seite(); await u.addInitScript(() => { const s = sessionStorage.getItem('stand'); if (s) { localStorage.setItem('eisen.v1', s); sessionStorage.removeItem('stand'); } });
  await u.goto(URL); await u.waitForSelector('.tabs');
  const fehlt = await u.evaluate(async () => {
    const U = await import('./uebung.js?7'), E = window.EISEN, aus = [];
    for (const id of E.UEBUNGEN) {
      if (!U.kennt(id)) { aus.push(id + ' fehlt'); continue; }
      const da = new Set();
      for (let i = 0; i < 24; i++) { const H = U.haltung(id, i / 24 * U.DAUER), z = [H.M, ...H.B.flat(), ...H.hand], l = U.sachen(id, H); l.forEach(([n]) => da.add(n)); if (![...z, ...l.map(x => x[1])].every(m => [...m].every(Number.isFinite))) { aus.push(id + ' Zahl'); break; } }
      for (const n of da) for (const pl of [[], [20], [25, 25, 25, 25, 10, 2.5, 1.25]]) { const m = U.netz(id, n, { pl, kh: 1.3 }), k = m.v.length / 3; if (![...m.v, ...m.n].every(Number.isFinite) || m.i.some(x => x >= k) || m.C.length !== k * 4 || k > 65535) aus.push(`${id} ${n}`); }
      const K = U.kamera(id, .62); if (![K.mm, ...K.ort, ...K.ziel].every(Number.isFinite)) aus.push(id + ' Kamera');
    }
    return aus;
  }); A.deepEqual(fehlt, []);
  // Hände: jede Übung hat zwei Fäuste, und keine Stange geht durch den Kopf
  A.deepEqual(await u.evaluate(async () => { const U = await import('./uebung.js?7'), aus = [];
    for (const id of window.EISEN.UEBUNGEN) for (let i = 0; i < 12; i++) { const H = U.haltung(id, i / 24 * U.DAUER); if (H.B.length !== 7) aus.push(id + ' Fäuste'); if (!['lh', 'sz', 'zug'].includes(H.u.st)) continue;
      const p = H.p.bar || H.hand[0].map((x, k) => (x + H.hand[1][k]) / 2), fu = H.p.fu.length > 1 ? H.p.fu : [H.p.fu[0], [-H.p.fu[0][0], H.p.fu[0][1], H.p.fu[0][2]]], stoss = U.koerperform(H.p, H.M, fu);
      if (!H.p.S) for (let x = -.8; x <= .8; x += .2) if (Math.hypot(...stoss([x, p[1], p[2]], .03)) > .02) { aus.push(id + ' Stange im Körper'); break; } }
    return [...new Set(aus)]; }), []);
  // Im Training macht Ferrito die Übung vor, die Scheiben folgen dem Gewicht. Eigene Übungen zeigen weiter die Gewichte
  const stand = JSON.parse(await u.evaluate(() => window.__eisenExport())), ein = (i, exId) => ({ id: 'e' + i, exId, repMin: 8, repMax: 12, rest: 90, note: '', sets: [{ w: 60, r: 8, type: 'N', rpe: null, done: false }] });
  stand.exercises.push({ id: 'eigen1', name: 'Mein Langhanteldrücken', muscle: 'Brust', custom: true }); stand.settings.hintSeen = true; stand.updatedAt = Date.now() + 1e9; stand.current = { id: 'c1', planId: null, dayId: null, name: 'Test', planName: '', start: Date.now() - 6e4, prs: [], entries: [ein(1, 'squat'), ein(2, 'eigen1')] };
  await u.evaluate(s => sessionStorage.setItem('stand', JSON.stringify(s)), stand); await u.reload(); await u.waitForFunction(() => window.EISEN); await u.evaluate(() => window.EISEN.go('workout'));
  await u.waitForFunction(() => document.querySelector('#rod .ueb')?.dataset.k3); const pl = () => u.evaluate(() => document.querySelector('#rod .ueb').dataset.pl); A.equal(await pl(), '20');
  const voll = await u.evaluate(() => { const c = document.querySelector('#rod .ueb'), q = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < q.length; i += 4) n += q[i] > 200; return n / (q.length / 4); }); A(voll > .08 && voll < .9, 'Übung gemalt: ' + voll); if (SHOTS) await u.screenshot({ path: SHOTS + '/k3-uebung.png' });
  // Kleines Handy: Ferrito bleibt erkennbar, „Satz fertig“ bleibt über der Leiste. Ganz kleines: Gewichte wie bisher
  const gross = u.viewportSize(), neu = h => u.setViewportSize({ width: 375, height: h }).then(() => u.evaluate(() => { window.EISEN.go('home'); window.EISEN.go('workout'); }));
  await neu(667); await u.waitForFunction(() => document.querySelector('#rod .ueb')?.dataset.k3); const eng = await u.evaluate(() => [document.querySelector('#rod .ueb').offsetHeight, document.querySelector('.wbar').getBoundingClientRect().top - document.querySelector('.fertig').getBoundingClientRect().bottom]); A(eng[0] >= 126 && eng[1] >= 0, 'kleines Handy: ' + eng);
  await neu(568); A.equal(await u.locator('#rod .ueb').count(), 0); await u.setViewportSize(gross); await neu(gross.height); await u.waitForFunction(() => document.querySelector('#rod .ueb')?.dataset.k3);
  await u.evaluate(() => { window.c0 = document.querySelector('#rod .ueb'); document.querySelector('[data-a=rStep][data-v="1"]').click(); }); A(await u.evaluate(() => window.c0 === document.querySelector('#rod .ueb')), 'Ferrito beginnt bei jedem Tipp neu');
  await u.evaluate(() => document.querySelector('[data-a=wStep][data-v="1"]').click()); A.equal(await pl(), '20,1.25');
  await u.evaluate(() => document.querySelector('[data-a=toEx][data-e="1"]').click()); await u.waitForSelector('#rod .raum'); A.equal(await u.locator('#rod .ueb').count(), 0); if (SHOTS) await u.screenshot({ path: SHOTS + '/k3-eigen.png' }); await u.close();
  // Geht 3D nicht, bleiben auch bei den Übungen aus der Auswahl die Gewichte
  const f = await seite({ k3: false }); await f.addInitScript(() => { const s = sessionStorage.getItem('stand'); if (s) { localStorage.setItem('eisen.v1', s); sessionStorage.removeItem('stand'); } }); await f.goto(URL); await f.waitForSelector('.tabs'); await f.evaluate(s => sessionStorage.setItem('stand', JSON.stringify(s)), stand); await f.reload(); await f.waitForFunction(() => window.EISEN); await f.evaluate(() => window.EISEN.go('workout')); await f.waitForSelector('#rod .raum'); A.equal(await f.locator('#rod .ueb').count(), 0); await f.close();
  // Häufige Fehler: zu jeder Übung zwei mit Text, Ferrito macht jeden vor (alle Zahlen heil, andere Haltung als richtig), und der Ausschnitt fasst richtig und falsch
  const t = await seite(); await t.goto(URL); await t.waitForSelector('.tabs');
  A.deepEqual(await t.evaluate(async () => { const U = await import('./uebung.js?7'), E = window.EISEN, aus = [];
    for (const id of E.UEBUNGEN) { const F = E.FEHLER[id] || [];
      if (F.length !== 2 || U.fehlerDa(id) !== 2 || F.some(x => x.length !== 2 || x.some(y => typeof y !== 'string' || y.length < 5 || y.length > 90))) { aus.push(id + ' Fehler'); continue; }
      for (const fe of [0, 1]) { let anders = 0;
        for (let i = 0; i < 24; i++) { const z = i / 24 * U.DAUER, H = U.haltung(id, z, fe), R = U.haltung(id, z), l = U.sachen(id, H), zahl = m => [H.M, ...H.B.flat(), ...H.hand, ...l.map(x => x[1])].every(m => [...m].every(Number.isFinite));
          if (!zahl()) { aus.push(`${id} ${fe} Zahl`); break; } anders = Math.max(anders, ...[H.M, ...H.B.flat()].flatMap((m, k) => [...m].map((x, j) => Math.abs(x - [R.M, ...R.B.flat()][k][j])))); }
        if (anders < .05) aus.push(`${id} ${fe} wie richtig`); const s = U.standbild(id, fe); if (!(s >= 0 && s < 1)) aus.push(`${id} ${fe} Standbild`); }
      const K = U.kamera(id, .62, 1), K0 = U.kamera(id, .62); if (![K.mm, ...K.ort, ...K.ziel].every(Number.isFinite) || K.mm > K0.mm * 1.001) aus.push(id + ' Kamera'); }
    return aus; }), []);
  // Fenster „So geht die Übung“: Richtig, Fehler 1, Fehler 2. Ein Tipp wechselt Text, Marke und Ferritos Bewegung, die Knöpfe springen nicht. Zu finden unter „Mehr“
  await t.evaluate(() => { const E = window.EISEN; E.A.alles(); }); await t.click('.alles button:has-text("Technik-Tipps")'); await t.click('[data-a=exTech][data-v=squat]');
  await t.waitForFunction(() => document.querySelector('.sheet .ueb')?.dataset.k3); A.equal(await t.locator('.sheet .fe .chip').count(), 3); A.equal(await t.textContent('.sheet .marke'), 'Richtig');
  const gemaltF = () => t.evaluate(() => { const c = document.querySelector('.sheet .ueb'), q = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < q.length; i += 4) n += q[i] > 200; return n / (q.length / 4); });
  const lageF = () => t.evaluate(() => document.querySelector('.sheet .fe').getBoundingClientRect().top), obenF = await lageF(), feT = await t.evaluate(() => window.EISEN.FEHLER.squat);
  await t.click('.sheet .fe .chip:nth-child(2)'); A.equal(await t.textContent('.sheet .marke'), 'So nicht'); A((await t.textContent('.sheet .tt')).includes(feT[0][0]) && (await t.textContent('.sheet .tt')).includes(feT[0][1]));
  A.equal(await t.evaluate(() => document.querySelector('.sheet .ueb').dataset.fe), '0'); A.equal(await lageF(), obenF, 'Knöpfe springen'); A.equal(await t.locator('.sheet .fe .chip.on').count(), 1);
  await t.waitForTimeout(400); const vF = await gemaltF(); A(vF > .05 && vF < .9, 'Fehler gemalt: ' + vF); if (SHOTS) await t.screenshot({ path: SHOTS + '/k3-fehler.png' });
  await t.click('.sheet .fe .chip:nth-child(3)'); A((await t.textContent('.sheet .tt')).includes(feT[1][0])); await t.click('.sheet .fe .chip:nth-child(1)'); A.equal(await t.textContent('.sheet .marke'), 'Richtig'); A((await t.textContent('.sheet .tt')).includes('Bewegung')); A.equal(await lageF(), obenF);
  await t.close();
  // Ohne 3D bleiben die Fehler als Text
  const oh = await seite({ k3: false }); await oh.goto(URL); await oh.waitForSelector('.tabs'); await oh.evaluate(() => window.EISEN.A.exTech({ v: 'bank' })); await oh.waitForSelector('.sheet .fe'); await oh.click('.sheet .fe .chip:nth-child(3)'); A((await oh.textContent('.sheet .tt')).includes('Besser so')); await oh.close();
  A.deepEqual(errs, []); await b.close(); console.log('OK');
})().catch(e => { console.error(process.env.SPUR ? e.stack : e.message); process.exit(1); });
