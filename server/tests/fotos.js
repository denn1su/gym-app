// Fortschrittsfotos: aufnehmen, vergleichen, ändern, löschen, teilen, als Datei mitnehmen. Liegen nur verschlüsselt auf dem Gerät, stehen in keiner Sicherung, bleiben beim Kontowechsel getrennt. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw'), A = require('assert'), fs = require('fs');
const URL = process.env.APP || 'http://localhost:8098/', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const [width, height] of [[390, 844], [320, 568]]) {
    const netz = [], neu = async (o = {}) => {
      const c = await b.newContext({ viewport: { width, height }, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin', acceptDownloads: true, ...o });
      await c.addInitScript(() => { navigator.canShare = o => !!(o && o.files) && !window.OHNE; navigator.share = async o => { window.TEIL = await Promise.all(o.files.map(async f => [f.name, f.type, [...new Uint8Array(await f.slice(0, 2).arrayBuffer())]])); }; });
      const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { if (r.method() !== 'GET' || (!r.url().startsWith(URL) && !/^(blob|data):/.test(r.url()))) netz.push(r.method() + ' ' + r.url()); });
      await p.goto(URL); await p.waitForSelector('.tabs'); return p;
    };
    const p = await neu();
    const passt = async (n, q = p) => { A(await q.evaluate(() => { const s = document.querySelector('#bd .sheet'); return document.documentElement.scrollWidth <= innerWidth && (!s || s.scrollWidth <= s.clientWidth); }), 'zu breit: ' + n); if (SHOTS) { await q.waitForTimeout(350); await q.screenshot({ path: `${SHOTS}/fotos-${n}-${width}.png`, fullPage: !await q.locator('#bd').count() }); } };
    // Testbild mit einem Vermerk in den Kameradaten, der nicht gespeichert werden darf
    const bild = async (farbe, w = 900, h = 1200) => { const l = await p.evaluate(([f, w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h * .25, w * .1, 0, 7); g.fill(); g.fillRect(w * .33, h * .36, w * .34, h * .5); return c.toDataURL('image/jpeg', .9).split(',')[1]; }, [farbe, w, h]), j = Buffer.from(l, 'base64'), x = Buffer.from('GEHEIMORT'); return Buffer.concat([j.subarray(0, 2), Buffer.from([0xFF, 0xFE, 0, x.length + 2]), x, j.subarray(2)]); };
    const auf = async (q = p) => { await q.evaluate(() => { EISEN.closeSheet(true); EISEN.go('home'); }); await q.click('.tabs .mitte'); await q.click('#bd [data-n=Fotos]'); await q.waitForSelector('[data-a=foKam]'); };
    const waehle = async (knopf, name, buffer, q = p) => { const [f] = await Promise.all([q.waitForEvent('filechooser'), q.click(knopf)]); await f.setFiles({ name, mimeType: 'image/jpeg', buffer }); return f; };
    const dazu = async (farbe, tag, p2 = 'v', w, h) => { await waehle('[data-a=foAus]', 'x.jpg', await bild(farbe, w, h)); await p.waitForSelector('#foCv'); await p.fill('#foD', tag); await p.click(`#bd [data-a=foP][data-v=${p2}]`); await p.click('#foSp'); await p.waitForSelector('#bd', { state: 'detached' }); await p.waitForSelector('[data-a=foKam]'); };
    const zahl = (q = p) => q.locator('.fog button').count(), db = (q = p) => q.evaluate(() => new Promise(ok => { const r = indexedDB.open('eisen-fotos', 1); r.onsuccess = () => { const t = r.result.transaction(['klein', 'gross']), a = t.objectStore('klein').getAll(), g = t.objectStore('gross').getAll(); t.oncomplete = async () => { const text = new TextDecoder('latin1'); let ex = 0; for (const x of a.result) try { await crypto.subtle.exportKey('raw', x.key); ex++; } catch (e) {} r.result.close(); ok({ n: a.result.length, g: g.result.length, o: a.result.map(x => x.o), felder: [...new Set(a.result.concat(g.result).flatMap(Object.keys))].sort(), ex, roh: a.result.concat(g.result).map(x => text.decode(x.d)).some(s => /JFIF|GEHEIMORT|"t":/.test(s)) }); }; }; }));

    // Leer: Hinweis und beide Wege. „Kamera“ öffnet die Kamera, etwas anderes als ein Bild wird abgelehnt
    await auf(); A.match(await p.textContent('main'), /nur auf diesem Handy/); await passt('leer');
    await waehle('[data-a=foKam]', 'x.jpg', Buffer.from('kein Bild')); await p.waitForSelector('.toast'); A.match(await p.textContent('.toast'), /nicht öffnen/); A.equal(await p.locator('#bd').count(), 0);
    A.equal(await p.evaluate(() => { let c; const k = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { c = this.getAttribute('capture'); }; EISEN.A.foKam(); HTMLInputElement.prototype.click = k; return c; }), 'environment');
    // Erstes Foto: Ausschnitt, Schließen fragt nach
    await waehle('[data-a=foAus]', 'x.jpg', await bild('#a33')); await p.waitForSelector('#foCv'); A.equal(await p.locator('#foR').isVisible(), false); await passt('neu'); await p.click('#bd [data-a=close]'); A.match(await p.textContent('#bd'), /nicht gespeichert/); await p.click('#bd [data-a=close]'); await p.waitForSelector('#foCv'); await p.click('#foSp'); await p.waitForSelector('.fog'); A.equal(await zahl(), 1); A.equal(await p.locator('.fon').count(), 0); await p.click('.fog button'); await p.click('[data-a=foDel]'); await p.waitForFunction(() => !document.querySelector('.fog') && document.querySelector('[data-a=foKam]'));
    // Zukunft geht nicht, Querformat wird beschnitten
    await waehle('[data-a=foAus]', 'x.jpg', await bild('#a33')); await p.waitForSelector('#foCv'); await p.fill('#foD', '2999-01-01'); await p.click('#foSp'); A.match(await p.textContent('.toast'), /Tag/); await p.evaluate(() => EISEN.closeSheet(true));
    await p.evaluate(() => { EISEN.closeSheet(true); });
    const t = n => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    await dazu('#a33', t(90)); await dazu('#3a3', t(1), 'v', 1600, 900); await dazu('#33a', t(45)); await dazu('#aa3', t(20), 's');
    A.equal(await zahl(), 1, 'Ansicht Seite'); await p.click('[data-a=foAns][data-v=v]'); A.equal(await zahl(), 3);
    // Vergleich: erstes und neuestes, mittlere Farbe der Bilder stimmt
    const farbe = i => p.evaluate(async i => { const g = document.querySelectorAll('.fon img')[i]; for (let n = 0; n < 60 && g.naturalWidth < 1200; n++) await new Promise(r => setTimeout(r, 50)); await g.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const k = c.getContext('2d'); k.drawImage(g, 20, 20, 5, 5, 0, 0, 1, 1); const [r, gr, bl] = k.getImageData(0, 0, 1, 1).data; return g.naturalWidth + 'x' + g.naturalHeight + (r > gr && r > bl ? 'rot' : gr > bl ? 'gruen' : 'blau'); }, i);
    A.equal(await farbe(0), '1200x1600rot'); A.equal(await farbe(1), '1200x1600gruen'); A.match(await p.textContent('main'), /3 Monate/); await passt('neben');
    await p.selectOption('#foB', { index: 1 }); A.equal(await farbe(1), '1200x1600blau'); await p.selectOption('#foA', { index: 2 }); A.equal(await farbe(0), '1200x1600blau'); A.equal(await farbe(1), '1200x1600gruen');
    await p.selectOption('#foA', { index: 0 });
    await p.click('[data-a=foArt][data-v=schieb]'); const r = await p.locator('.fos').boundingBox(); await p.mouse.move(r.x + r.width * .8, r.y + 40); await p.mouse.down(); await p.mouse.move(r.x + r.width * .25, r.y + 60, { steps: 4 }); await p.mouse.up(); await p.mouse.move(r.x + r.width * .9, r.y + 60); const s = await p.evaluate(() => parseFloat(document.querySelector('.fos').style.getPropertyValue('--s'))); A(s > 15 && s < 35, 'Schieber ' + s); await passt('schieber');
    // Am letzten Foto ausrichten
    await waehle('[data-a=foAus]', 'x.jpg', await bild('#777')); await p.waitForSelector('#foCv'); await p.click('#foR'); A.equal(await p.locator('#foG').isVisible(), true); await passt('ausrichten'); await p.click('#bd [data-a=foP][data-v=h]'); A.equal(await p.locator('#foG').isVisible(), false); await p.evaluate(() => EISEN.closeSheet(true));
    // Auf dem Gerät ist nichts lesbar, die Schlüssel lassen sich nicht herausholen, sonst kennt nichts die Fotos
    let d = await db(); A.deepEqual([d.n, d.g, d.ex, d.roh], [4, 4, 0, false]); A.deepEqual(d.felder, ['d', 'id', 'iv', 'key', 'o']);
    const alles = await p.evaluate(() => JSON.stringify({ ...localStorage }) + window.__eisenExport()); A(!/jpeg|data:image|blob:/.test(alles)); A.equal(await p.evaluate(async () => { let n = 0; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) if (/blob|foto/.test(r.url)) n++; return n; }), 0);
    // Beim Verlassen der Seite sind die entschlüsselten Bilder weg
    const u = await p.getAttribute('.fog img', 'src'); await p.click('[data-a=back]'); A.equal(await p.evaluate(u => fetch(u).then(() => 1, () => 0), u).catch(() => 0), 0);
    await p.reload(); await p.waitForSelector('.tabs'); await auf(); A.equal(await zahl(), 3);
    // Ansehen, ändern, löschen, zurückholen
    await p.click('.fog button'); await p.waitForSelector('.fol img'); await passt('ansehen'); await p.click('[data-a=foAend]'); await p.click('#bd [data-a=foP][data-v=h]'); await p.fill('#foD', t(5)); await p.click('#foSp'); await p.waitForSelector('#bd', { state: 'detached' }); await p.waitForSelector('.fog'); A.equal(await p.getAttribute('[data-v=h]', 'aria-pressed'), 'true'); A.equal(await zahl(), 1);
    await p.click('.fog button'); await p.click('[data-a=foDel]'); await p.waitForSelector('.toast button'); d = await db(); A.deepEqual([d.n, d.g], [3, 3]); await p.click('.toast button'); await p.waitForSelector('.fog'); A.equal((await db()).n, 4);
    // Teilen: erst der Hinweis, dann der Knopf, dann genau dieses Bild
    await p.click('.fog button'); await p.click('[data-a=foTeil]'); await p.waitForSelector('#foJa'); A.match(await p.textContent('#bd'), /nicht mehr verschlüsselt/); A.equal(await p.evaluate(() => window.TEIL), undefined); await p.click('#foJa'); await p.waitForFunction(() => window.TEIL); A.deepEqual(await p.evaluate(() => window.TEIL), [[`Eisento-${t(5)}.jpg`, 'image/jpeg', [255, 216]]]);
    await p.click('[data-a=foAns][data-v=v]'); await p.evaluate(() => { window.OHNE = 1; }); await p.click('[data-a=foVgl]'); await p.waitForSelector('.foh'); await passt('teilen'); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#foJa')]); A.equal(dl.suggestedFilename(), 'Eisento-Vergleich.jpg'); if (SHOTS) await dl.saveAs(`${SHOTS}/vergleich.jpg`); await p.evaluate(() => EISEN.closeSheet(true));
    // Datei zum Mitnehmen
    await p.click('[data-a=foSich]'); await p.fill('#foW', 'kurz'); await p.click('#foJa'); A.match(await p.textContent('.toast'), /8 Zeichen/); await p.fill('#foW', 'Hantel-Bank-7'); await p.fill('#foW2', 'anders-8'); await p.click('#foJa'); A.match(await p.textContent('.toast'), /verschieden/); await passt('sichern'); await p.fill('#foW2', 'Hantel-Bank-7'); await p.click('#foJa'); await p.waitForSelector('#bd h3:text("Datei ist fertig")');
    const [df] = await Promise.all([p.waitForEvent('download'), p.click('#foJa')]), datei = fs.readFileSync(await df.path()); A.match(df.suggestedFilename(), /\.eisento$/); A(!/JFIF|"t":/.test(datei.toString('latin1'))); await p.evaluate(() => EISEN.closeSheet(true));
    const q = await neu(); await auf(q);
    const hol = async (x, pw) => { await waehle('[data-a=foHol]', 'x.eisento', x, q); await q.fill('#foW', pw); await q.evaluate(() => { const t = document.querySelector('.toast'); if (t) t.remove(); }); await q.click('#foJa'); await q.waitForSelector('.toast'); const m = await q.textContent('.toast'); await q.evaluate(() => EISEN.closeSheet(true)); return m; };
    A.match(await hol(datei, 'falsch-123'), /Passwort/); A.match(await hol(Buffer.from('irgendwas'), 'x'), /keine Fotodatei/); A.equal((await db(q)).n, 0);
    const krumm = Buffer.from(datei); krumm[krumm.length - 9] ^= 1; A.match(await hol(krumm, 'Hantel-Bank-7'), /beschädigt/); A.match(await hol(datei.subarray(0, datei.length - 50), 'Hantel-Bank-7'), /beschädigt/);
    A.match(await hol(datei, 'Hantel-Bank-7'), /1 Foto zurückgeholt/); A.match(await hol(datei, 'Hantel-Bank-7'), /schon da/); A.equal((await db(q)).n, 4); await q.waitForSelector('.fog'); A.equal(await zahl(q), 2);
    // Kontowechsel: jedes Konto sieht nur seine Fotos. Beim Zuordnen ziehen sie mit um, auch wenn die App gleich danach neu lädt
    await p.evaluate(() => EISEN.daten.oeffne('konto-b')); await auf(); A.equal(await zahl(), 0); A.equal(await p.locator('.fob').count(), 0); A.equal(await p.evaluate(() => !!EISEN.daten.stand('')), true); await dazu('#a3a', t(3));
    await p.evaluate(() => { EISEN.daten.oeffne(''); EISEN.go('fotos'); }); await p.waitForSelector('.fog'); A.equal(await zahl(), 2);
    await p.evaluate(() => { EISEN.daten.oeffne('konto-b'); EISEN.daten.verschiebe('', 'konto-b'); location.reload(); }); await p.waitForLoadState(); await p.waitForSelector('.tabs'); await auf(); await p.waitForSelector('.fog'); A.equal(await zahl(), 3); d = await db(); A.deepEqual(d.o, Array(5).fill('konto-b')); A.equal(await p.evaluate(() => !!EISEN.daten.stand('')), false);
    // Konto gelöscht: Die Fotos bleiben, dann ohne Konto
    await p.evaluate(() => { EISEN.daten.oeffne(''); EISEN.daten.verschiebe('konto-b', ''); }); await auf(); await p.waitForSelector('.fog'); A.equal(await zahl(), 3);
    // Alle Daten löschen löscht auch die Fotos, aber nur die eigenen
    await p.evaluate(() => { EISEN.daten.oeffne('konto-c'); EISEN.go('fotos'); }); await p.waitForSelector('[data-a=foKam]'); await dazu('#aaa', t(2));
    await p.evaluate(() => { EISEN.daten.oeffne(''); EISEN.A.sub({ v: 'backup' }); }); await p.click('[data-a=wipe]'); const h = await p.locator('#askOk').boundingBox(); await p.mouse.move(h.x + 40, h.y + 20); await p.mouse.down(); await p.waitForTimeout(1200); await p.mouse.up(); await p.waitForTimeout(300); d = await db(); A.deepEqual([d.o, d.g], [['konto-c'], 1]);
    // Verdeckt im Hintergrund
    await p.evaluate(() => { EISEN.daten.oeffne('konto-c'); EISEN.go('fotos'); }); await p.waitForSelector('.fog'); await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); A.equal(await p.locator('.fog img').isVisible(), false); await p.evaluate(() => { delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); }); A.equal(await p.locator('.fog img').isVisible(), true);
    // Ohne Datenbank bleibt die App heil. Der Weg vom Körper führt auch hin
    await p.evaluate(() => { EISEN.UI.statTab = 'body'; EISEN.go('stats'); }); await p.click('main [data-v=fotos]'); await p.waitForSelector('.fog'); await p.click('[data-a=back]'); A.equal(await p.evaluate(() => EISEN.UI.r), 'stats');
    const o = await b.newContext({ serviceWorkers: 'block' }); await o.addInitScript(() => Object.defineProperty(window, 'indexedDB', { get() { throw Error('gesperrt'); } })); const op = await o.newPage(); op.on('pageerror', e => errs.push(e.message)); await op.goto(URL); await op.evaluate(() => EISEN.go('fotos')); await op.waitForSelector('.empty:has-text("privaten Modus")'); await o.close();
    // Englisch
    await q.evaluate(() => localStorage.setItem('eisen.sprache', 'en')); await q.reload(); await q.waitForSelector('.tabs'); await q.evaluate(() => EISEN.go('fotos')); await q.waitForSelector('.fog'); A.match(await q.textContent('main'), /Side by side/); await passt('en', q);
    A.deepEqual(netz, [], 'etwas ging ins Netz'); console.log(`ok   ${width} px`); await p.context().close(); await q.context().close();
  }
  A.deepEqual(errs, []); await b.close(); console.log('OK');
})().catch(e => { console.error(process.env.SPUR ? e.stack : e.message); process.exit(1); });
