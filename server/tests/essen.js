// Kalorientracker: Einrichten, Suche, Gerichte, Tagebuch, Scanner. Open Food Facts wird nachgestellt, die Kamera ist ein Testbild.
// Braucht einen Server für docs/: python3 -m http.server 8098 -d docs
const { chromium } = require('./pw'), B = 'http://localhost:8098/', fs = require('fs'), os = require('os'), path = require('path');
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FEHLER', n); if (!c) process.exitCode = 1 };
const X = '"\'><img src=x onerror="window.PWN=1"><b class=pwn>';
// Kamerabild mit EAN-13 als Y4M, ein Bild reicht
function kamera(code) {
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  const R = x => [...x].map(b => 1 - b).join(''), G = x => [...R(x)].reverse().join(''), d = [...code].map(Number);
  const bits = '101' + d.slice(1, 7).map((x, i) => P[d[0]][i] === 'L' ? L[x] : G(L[x])).join('') + '01010' + d.slice(7).map(x => R(L[x])).join('') + '101';
  const W = 640, H = 480, y = Buffer.alloc(W * H, 200), x0 = 130;
  for (let r = 150; r < 330; r++) for (let i = 0; i < bits.length * 4; i++) y[r * W + x0 + i] = bits[i >> 2] === '1' ? 25 : 230;
  const bild = Buffer.concat([Buffer.from('FRAME\n'), y, Buffer.alloc(W * H / 2, 128)]), f = path.join(os.tmpdir(), 'eisen-kamera.y4m');
  fs.writeFileSync(f, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`), bild, bild, bild])); return f;
}
(async () => {
  const br = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-video-capture=' + kamera('4001234567891')] }), errs = [], netz = [];
  const mk = async (w = 390, perm = ['camera']) => {
    const c = await br.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', timezoneId: 'Europe/Berlin', locale: 'de-DE', permissions: perm }), p = await c.newPage();
    p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); return p;
  };
  const p = await mk(), S = () => p.evaluate(() => JSON.parse(window.__eisenExport())), shot = async n => { if (process.env.SHOTS) { await p.waitForTimeout(350); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }) } };
  let offen = {}, status = 200;
  await p.route(/openfoodfacts/, r => { netz.push(r.request()); r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(offen) }) });
  const nw = (k, e, c, f) => ({ 'energy-kcal_100g': k, proteins_100g: e, carbohydrates_100g: c, fat_100g: f });
  await p.goto(B);
  ok('Startseite ohne Tracker unverändert', !/kcal/.test(await p.textContent('main')));
  await p.click('[data-a=tab][data-v=home]'); await p.evaluate(() => window.EISEN.A.sub({ v: 'food' })); await shot('1-einstieg');
  await p.click('[data-v=diet]'); ok('ohne Körperdaten kein Vorschlag', /fehlen Geburtstag/.test(await p.textContent('main')));
  const setz = (me, w) => p.evaluate(([me, w]) => { const s = JSON.parse(window.__eisenExport()); Object.assign(s.me, me); s.body = [{ t: Date.now(), w }]; s.updatedAt = Date.now() + 1e6; localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => { }; }, [me, w]);
  const ziel = async () => { await p.click('[data-a=tab][data-v=home]'); await p.evaluate(() => window.EISEN.A.sub({ v: 'food' })); const b = p.locator('main [data-v=diet]').first(); await b.click() };
  // Unter 18: kein Ziel
  const J = new Date().getFullYear();
  await setz({ bday: `${J - 16}-01-01`, sex: 'm', h: 178, aim: 'down' }, 70); await p.reload(); await ziel(); ok('unter 18 kein Kalorienziel', /Unter 18/.test(await p.textContent('main')) && await p.locator('#fK').count() === 0);
  // Untergewicht: kein Abzug, Hinweis
  await setz({ bday: `${J - 30}-01-01`, sex: 'w', h: 175, aim: 'down' }, 50); await p.reload(); await ziel(); await p.click('[data-a=fAlltag][data-v=sitz]');
  { const t = await p.textContent('#fVo'), k = +t.match(/Vorschlag([\d.]+)/)[1].replace('.', ''), b = +t.match(/bei ([\d.]+) kcal/)[1].replace('.', ''); ok('Untergewicht: Vorschlag nicht unter Bedarf, Hinweis', k >= b && /ärztin/i.test(t)); }
  await setz({ bday: `${J - 30}-01-01`, sex: 'm', h: 180, aim: 'down' }, 80); await p.reload(); await ziel(); await p.click('[data-a=fAlltag][data-v=sitz]');
  // 10*80 + 6,25*180 - 5*30 + 5 = 1780, mal 1,4 = 2492, 15 % weniger = 2118
  ok('Vorschlag gerechnet', /Vorschlag2\.100 kcal/.test(await p.textContent('#fVo')) && /2\.500 kcal/.test(await p.textContent('#fVo'))); await shot('2-ziel');
  await p.fill('#fK', '900'); await p.click('[data-a=fZiel]'); ok('Ziel unter 1.200 abgelehnt', !(await S()).diet.on);
  await p.click('[data-a=fVor]'); await p.click('[data-a=fZiel]'); { const d = (await S()).diet; ok('Ziel gespeichert', d.on && d.kcal === 2100 && d.ew === 130) }
  // Suche und Eintragen
  await p.click('main [data-a=fAdd] >> nth=0'); await p.fill('#fq', 'apfel'); await p.waitForFunction(() => /Apfel/.test(document.querySelector('#fres').textContent));
  ok('Suche: Apfel roh zuerst', /^Apfel/.test(await p.textContent('#fres .li b'))); await shot('3-suche'); ok('beim Tippen keine Anfrage ins Internet', !netz.length);
  await p.click('#fres [data-a=fPick] >> nth=0'); await p.click('#fmE [data-e=g]'); await p.fill('#fmG', '200'); await shot('4-menge'); await p.click('#fmM [data-m="0"]'); await p.click('#fmOk');
  { const e = (await S()).eaten; ok('eingetragen', e.length === 1 && e[0].g === 200 && e[0].m === 0 && e[0].kcal > 40) }
  // Produktsuche
  offen = { hits: [{ code: '4001234567891', product_name: 'Skyr ' + X, brands: ['Marke' + X], nutriments: nw(63, 11, 4, .2), serving_quantity: '150' }, { code: X, product_name: 'kaputt', nutriments: nw(1, 1, 1, 1) }, { code: '4006381333931', product_name: 'Zu viel', nutriments: nw(9999, 1, 1, 1) }, null] };
  await p.click('main [data-a=fAdd] >> nth=0'); await p.fill('#fq', 'skyr'); await p.click('[data-a=fNetz]'); await p.waitForSelector('#fres :text("Marke")');
  ok('Produktsuche: nur gültige Treffer, sicher angezeigt', await p.locator('#fres [data-a=fPick]:has-text("Marke")').count() === 1 && !/kaputt|Zu viel/.test(await p.textContent('#fres')) && !await p.evaluate(() => window.PWN || document.querySelector('.pwn')));
  { const r = netz[0], h = r.headers(); ok('Anfrage ohne Herkunftsseite und Cookies', !h.referer && !h.cookie && /q=skyr/.test(r.url())) }
  status = 503; await p.fill('#fq', 'skyr natur'); await p.click('[data-a=fNetz]'); await p.waitForSelector('#fres :text("zu viele")'); ok('Überlastung wird erklärt', true); status = 200;
  // Scanner
  offen = { product: { product_name_de: 'Riegel', nutriments: { energy_100g: 1674, proteins_100g: '30', carbohydrates_100g: 35, fat_100g: 12 }, serving_quantity: 45 } };
  await p.click('[data-a=fScan]'); await p.waitForSelector('#fmG', { timeout: 20000 });
  ok('Barcode gelesen, Portion und Kilojoule übernommen', /product\/4001234567891\.json/.test(netz[netz.length - 1].url()) && await p.inputValue('#fmG') === '1' && await p.inputValue('#fmSg') === '45' && await p.textContent('#fmE .on') === 'Riegel' && /400 kcal je 100 g/.test(await p.textContent('.sheet')));
  await p.click('#fmOk'); let n = netz.length;
  await p.click('main [data-a=fScan]'); await p.waitForSelector('#fmG', { timeout: 20000 }); ok('bekanntes Produkt ohne Internet', netz.length === n); await p.evaluate(() => window.EISEN.closeSheet());
  // Unbekanntes Produkt: selbst eintragen
  offen = { status: 0 }; status = 404; const k = await mk(390, []); await k.route(/openfoodfacts/, r => r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' }));
  await k.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(Error('x'), { name: 'NotAllowedError' })) });
  await k.goto(B); await k.evaluate(() => { window.EISEN.go('diet') }); await k.click('[data-a=fZiel]'); await k.click('[data-a=fScan]'); await k.waitForSelector('#scT:has-text("darf die Kamera nicht")'); ok('ohne Kamera-Erlaubnis bleibt die Nummer', true);
  await k.fill('#scN', '4006381333932'); await k.click('#scOk'); ok('falsche Prüfziffer abgelehnt', await k.locator('#scN').count() === 1); await k.fill('#scN', '4006381333931'); await k.click('#scOk'); await k.waitForSelector('#feN'); await k.fill('#feN', 'Hausriegel'); await k.fill('#feK', '400'); await k.fill('#feE', '80'); await k.fill('#feC', '50'); await k.click('#feOk'); ok('unmögliche Nährwerte abgelehnt', await k.locator('#feN').count() === 1);
  await k.fill('#feC', '10'); await k.click('#feOk'); await k.click('#fmOk'); await k.click('[data-a=fScan]'); await k.waitForSelector('#scN'); await k.fill('#scN', '4006381333931'); await k.click('#scOk'); ok('eigenes Produkt beim nächsten Scan bekannt', /Hausriegel/.test(await k.textContent('.sheet h3')));
  // Gericht
  await p.evaluate(() => window.EISEN.go('dishes')); await p.click('[data-a=fDishNeu]'); await p.fill('#inp', 'Reispfanne'); await p.click('#inpOk');
  for (const [q, g] of [['reis', '300'], ['hähnchen', '400']]) { await p.click('[data-a=fAdd]'); await p.fill('#fq', q); await p.waitForSelector('#fres [data-a=fPick]'); await p.click('#fres [data-a=fPick] >> nth=0'); await p.click('#fmE [data-e=g]'); await p.fill('#fmG', g); await p.click('#fmOk') }
  await p.click('[data-a=fDP][data-v="1"]'); await shot('5-gericht');
  { const s = await S(), g = s.dishes[0]; ok('Gericht mit zwei Zutaten und zwei Portionen', g.items.length === 2 && g.port === 2 && s.eaten.length === 2);
    const soll = g.items.reduce((a, x) => a + x.kcal * x.g / 100, 0) / 2; await p.click('[data-a=fDishEss]'); await p.click('#fmM [data-m="2"]'); await p.click('#fmOk'); const e = (await S()).eaten.pop(); ok('Portion eingetragen', e.por === 1 && Math.abs(e.kcal - soll) < .1 && e.m === 2) }
  await shot('6-tagebuch'); await p.evaluate(() => window.scrollTo(0, 9999)); await shot('7-tagebuch-unten');
  await p.click('main [data-a=fAdd] >> nth=0'); await p.waitForSelector('[data-a=fSchnell]'); await shot('8-zuletzt'); n = (await S()).eaten.length; await p.click('[data-a=fSchnell] >> nth=0'); ok('Zuletzt: ein Tipp trägt ein', (await S()).eaten.length === n + 1);
  await p.click('[data-a=back]'); await p.click('[data-a=fEdit] >> nth=0'); await p.click('#fmX'); ok('Eintrag entfernt', (await S()).eaten.length === n);
  // Tage. Das Mittagessen von heute muss leer sein, sonst fehlt „Wie am Tag davor“ zu Recht. Die Einträge oben landen je nach Uhrzeit dort.
  await p.evaluate(() => { const s = JSON.parse(window.__eisenExport()), z = (t, n) => { const d = new Date(Date.now() - t * 864e5); return { id: 'x' + t + n, d: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, m: 1, name: 'Alt ' + n, g: 200, kcal: 300 + t, ew: 10, kh: 20, fe: 5, ml: 0, por: 0 } }; s.eaten.forEach(x => { if (x.m === 1) x.m = 0 }); for (let i = 1; i < 6; i++)s.eaten.push(z(i, 1), z(i, 2)); s.eaten.push(z(400, 1), z(400, 2)); s.updatedAt = Date.now() + 1e7; localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => { } });
  await p.reload(); { const l = (await S()).eaten.filter(x => x.sum); ok('nach einem Jahr bleibt die Tagessumme', l.length === 1 && l[0].kcal === 2800 && l[0].name === 'Ganzer Tag') }
  await shot('9-start'); ok('Startseite zeigt heute', /kcal/.test(await p.textContent('main')));
  await p.click('main [data-a=fZu]'); await p.click('[data-a=fTag][data-v="-1"]'); ok('gestern', /Gestern/.test(await p.textContent('.hero')) && /1\.204|1\.204 kcal/.test(await p.textContent('.hero')));
  await p.click('[data-a=fTag][data-v="1"]'); const hat = await p.locator('[data-a=fGestern]').count(); if (hat) { n = (await S()).eaten.length; await p.click('[data-a=fGestern]'); ok('wie am Tag davor', (await S()).eaten.length === n + 2) } else ok('wie am Tag davor', false);
  await p.evaluate(() => window.scrollTo(0, 99999)); await shot('10-woche');
  // Getränke, in einem frischen Tagebuch
  const g = await mk(), G = () => g.evaluate(() => JSON.parse(window.__eisenExport())), gs = async n => { if (process.env.SHOTS) { await g.waitForTimeout(350); await g.screenshot({ path: `${process.env.SHOTS}/${n}.png` }) } }; let ant = {};
  await g.route(/openfoodfacts/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(ant) }));
  await g.goto(B); await g.evaluate(() => window.EISEN.go('diet')); await g.click('[data-a=fZiel]');
  await g.click('[data-a=fWasser]'); await g.click('[data-a=fWasser]'); { const e = (await G()).eaten; ok('zwei Gläser Wasser, eine Zeile', e.length === 1 && e[0].g === 400 && e[0].tr === 1 && e[0].m === 3 && /Getränke0,4 l, 0 kcal/.test(await g.textContent('main'))) }
  await g.click('[data-a=fAdd][data-v="4"]'); await g.waitForSelector('#fres :text("Häufig")'); await gs('11-getraenke');
  const erst = async (q, re) => { await g.fill('#fq', q); const t = await g.textContent('#fres .li b'); ok(`Getränk „${q}“: ${t}`, re.test(t)) };
  for (const [q, re] of [['cola', /^Colagetränk koffeinhaltig$/], ['milch', /milch/i], ['kaffee', /^Kaffee \(/], ['tee', /tee/i], ['apfelschorle', /schorle Apfel/], ['orangensaft', /^Orangensaft/], ['bier', /^Pilsner Bier$/], ['rotwein', /^Rotwein trocken/], ['hafermilch', /^Haferdrink/], ['spezi', /Cola-Misch/], ['kakao', /Kakao/], ['wasser', /wasser/i], ['pils', /^Pils/], ['sprudel', /Mineralwasser/]]) await erst(q, re);
  await g.fill('#fq', 'cola'); await g.click('#fres [data-a=fPick] >> nth=0'); await gs('12-groessen'); ok('Größen in ml, Glas vorgewählt', await g.inputValue('#fmG') === '200' && /Dose, 330 ml/.test(await g.textContent('#fmW')) && await g.locator('#fmM .on').textContent() === 'Getränke');
  await g.click('#fmW [data-g="330"]'); await g.click('#fmOk'); { const e = (await G()).eaten.pop(); ok('Dose Cola zählt', e.g === 330 && e.ml === 1 && e.tr === 1 && /135 kcal/.test(await g.textContent('.hero'))) }
  await g.evaluate(() => window.scrollTo(0, 9999)); await gs('13-tagebuch');
  // Ohne Vorwahl landet ein Getränk von selbst bei den Getränken, Essen nicht
  await g.click('main [data-a=fAdd] >> nth=0'); await g.fill('#fq', 'cola'); ok('Cola auch im allgemeinen Feld zuerst', /^Cola/.test(await g.textContent('#fres .li b'))); await g.fill('#fq', 'espresso'); await g.click('#fres [data-a=fPick] >> nth=0'); ok('Espresso: Tasse', await g.inputValue('#fmG') === '40' && await g.locator('#fmM .on').textContent() === 'Getränke');
  await g.click('#fmM [data-m="0"]'); await g.click('#fmOk'); { const e = (await G()).eaten.pop(); ok('auch zum Frühstück möglich', e.m === 0 && e.tr === 0) }
  await g.click('main [data-a=fAdd] >> nth=0'); await g.fill('#fq', 'apfel'); await g.click('#fres [data-a=fPick] >> nth=0'); ok('Essen bleibt bei den Mahlzeiten', await g.locator('#fmM .on').textContent() !== 'Getränke'); await g.evaluate(() => window.EISEN.closeSheet());
  // Produkte: Getränk nur mit passender Kategorie
  const pr = (code, name, kat, ein, port) => ({ code, product_name: name, categories_tags: kat, product_quantity_unit: ein, serving_quantity: port, nutriments: nw(42, 0, 10, 0) });
  ant = { hits: [pr('5449000000996', 'Limo Dose Probe', ['en:beverages'], 'ml', 330), pr('4001234567891', 'Vanilleeis Probe', ['en:ice-creams'], 'ml', 100), pr('4006381333931', 'Kakaopulver Probe', ['en:beverages', 'en:instant-beverages'], undefined, 20), pr('96385074', 'Saft Probe', ['en:beverages', X, 7], undefined, 100)] };
  await g.fill('#fq', 'probe'); await g.click('[data-a=fNetz]'); await g.waitForSelector('#fres :text("Vanilleeis")');
  for (const [n, menge, wo] of [['Limo Dose', '330', true], ['Vanilleeis', '100', false], ['Kakaopulver', '20', false], ['Saft', '200', true]]) { await g.click(`#fres [data-a=fPick]:has-text("${n}")`); ok('Produkt ' + n, await g.inputValue('#fmG') === menge && (await g.locator('#fmM .on').textContent() === 'Getränke') === wo); await g.evaluate(() => window.EISEN.closeSheet()); await g.waitForTimeout(400) }
  // Alte und kaputte Daten
  await g.evaluate(() => { const s = JSON.parse(window.__eisenExport()), h = s.eaten[0].d, e = (id, o) => ({ id, d: h, m: 3, name: id, g: 100, kcal: 10, ew: 0, kh: 0, fe: 0, ml: 1, por: 0, ...o }); s.eaten.push(e('alt', {}), e('komisch', { m: 1, tr: '<b>' }), e('zuviel', { m: 4 })); s.foods.push({ id: 'bM111300', q: 'bls', name: 'Vollmilch frisch', kcal: 62, ew: 3, kh: 5, fe: 3, ml: 0, t: Date.now(), g: 200 }); s.updatedAt = Date.now() + 1e7; localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => { } });
  await g.reload(); { const e = (await G()).eaten, f = i => e.find(x => x.id === i); ok('alte Einträge bleiben, kaputte nicht', f('alt').tr === 0 && f('komisch').tr !== '<b>' && !f('zuviel')) }
  await g.evaluate(() => window.EISEN.go('food')); await g.click('[data-a=fAdd][data-v="4"]'); await g.waitForSelector('#fres :text("Vollmilch frisch")'); ok('früher benutzte Milch jetzt in ml', (await G()).foods.find(x => x.id === 'bM111300').ml === 1);
  await g.setViewportSize({ width: 320, height: 640 }); ok('320 px Getränke', await g.evaluate(() => document.documentElement.scrollWidth <= 320)); await g.click('#fres [data-a=fPick] >> nth=0'); ok('320 px Größen', await g.evaluate(() => document.documentElement.scrollWidth <= 320)); await g.context().close();
  // iPhone: ein Kamerazugriff für mehrere Scans, dazwischen ist die Kamera aus. setCameraActive wird nachgestellt.
  const iph = async aus => {
    const c = await br.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', permissions: ['camera'], userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1' }), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(aus => {
      window.K = { zahl: 0, rufe: [], spur: null, stumm: false, wach: true }; const md = navigator.mediaDevices, alt = md.getUserMedia.bind(md);
      md.getUserMedia = async o => { K.zahl++; const s = await alt(o); K.spur = s.getVideoTracks()[0]; K.stumm = false; Object.defineProperty(K.spur, 'muted', { get: () => K.stumm }); return s };
      navigator.mediaSession.setCameraActive = async an => { K.rufe.push(an); if (an && !K.wach) throw Error('nein'); if (aus) K.stumm = !an };
    }, aus);
    await q.route(/openfoodfacts/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ product: { product_name: 'Riegel', nutriments: nw(400, 30, 35, 12), serving_quantity: 45 } }) }));
    await q.goto(B); await q.evaluate(() => window.EISEN.go('diet')); await q.click('[data-a=fZiel]'); return q;
  }, scan = async q => { await q.click('main [data-a=fScan]'); await q.waitForSelector('#fmG', { timeout: 20000 }); await q.click('#fmOk'); await q.waitForTimeout(1200); return q.evaluate(() => ({ zahl: K.zahl, rufe: K.rufe.join(), stumm: K.stumm, da: K.spur.readyState })) };
  { const [q, r] = await Promise.all([iph(true), iph(false)]); let k = await scan(q); ok('iPhone: Kamera nach dem Scan aus, Zugriff bleibt', k.zahl === 1 && k.stumm && k.da === 'live');
    k = await scan(q); ok('iPhone: zweiter Scan ohne neue Frage', k.zahl === 1 && k.rufe === 'false,true,false' && k.stumm);
    await q.evaluate(() => { K.wach = false }); k = await scan(q); ok('iPhone: lässt sie sich nicht einschalten, fragt die App neu', k.zahl === 2 && k.stumm);
    await q.evaluate(() => { K.wach = true }); await q.click('main [data-a=fScan]'); await q.waitForTimeout(30); await q.evaluate(() => window.EISEN.closeSheet()); await q.waitForTimeout(1300); ok('iPhone: Fenster gleich wieder zu, Kamera aus', await q.evaluate(() => K.stumm && K.zahl === 2));
    await q.evaluate(() => window.EISEN.go('diet')); await q.click('[data-a=fAus]'); ok('Tracker aus: Zugriff endet', await q.evaluate(() => K.spur.readyState) === 'ended');
    k = await scan(r); ok('iPhone: bleibt die Kamera an, endet der Zugriff ganz', k.da === 'ended'); await q.context().close(); await r.context().close() }
  // Schmal und abschalten
  await p.setViewportSize({ width: 320, height: 640 }); for (const v of ['food', 'fadd', 'dishes', 'dish', 'diet', 'home']) { await p.evaluate(v => window.EISEN.go(v), v); ok('320 px ohne Überlauf: ' + v, await p.evaluate(() => document.documentElement.scrollWidth <= 320)) }
  await p.evaluate(() => window.EISEN.go('diet')); await p.click('[data-a=fAus]'); await p.click('[data-a=tab][data-v=home]'); ok('aus: nichts auf der Startseite, Tagebuch bleibt', !/kcal/.test(await p.textContent('main')) && (await S()).eaten.length > 5);
  ok('keine Fehler ' + errs.join(), !errs.length); await br.close();
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1) });
