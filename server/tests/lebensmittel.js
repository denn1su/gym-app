// Mitgelieferte Produkte und Suche: Datei in Ordnung, Biere, Tippfehler, fehlende Nährwerte, ohne Internet, Tempo.
// Braucht einen Server für docs/: python3 -m http.server 8098 -d docs
const { chromium } = require('./pw'), B = 'http://localhost:8098/', L = require('../../docs/data/produkte.json');
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FEHLER', n); if (!c) process.exitCode = 1 };
const X = '<img class="pwn" src=x onerror="window.PWN=1">';
(async () => {
  const z = (v, m) => typeof v === 'number' && v >= 0 && v <= m;
  ok(`${L.length} Produkte in festen Grenzen`, L.length > 10000 && L.every(x => x.length === 9 && /^(\d{8,13}|x\d+)$/.test(x[0]) && x[1].length > 1 && x[1].length <= 60 && x[2].length <= 30 && !/[<>]/.test(x[1] + x[2]) && z(x[3], 950) && z(x[4], 100) && z(x[5], 100) && z(x[6], 100) && x[4] + x[5] + x[6] <= 105 && z(x[7], 15) && z(x[8], 1000)));
  ok('jede Kennung einmal', new Set(L.map(x => x[0])).size === L.length);
  const br = await chromium.launch(), errs = [];
  const mk = async (sprache = 'de') => {
    const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'de-DE' }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(l => localStorage.setItem('eisen.sprache', l), sprache); await p.goto(B); await p.evaluate(() => window.EISEN.go('diet')); await p.click('[data-a=fZiel]'); await p.click('main [data-a=fAdd] >> nth=0'); await p.fill('#fq', 'nutella'); await p.waitForSelector('#fres :text("Nutella")'); return p;
  };
  const p = await mk(), netz = []; let ant = { hits: [] };
  await p.route(/openfoodfacts/, r => { netz.push(1); return ant ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(ant) }) : r.abort() });
  const such = async q => { await p.fill('#fq', q); return p.innerText('#fres') };
  for (const q of ['karmeliten', 'Karmeliten Bier', 'karmeliten urtyp', 'karmeliten weizen']) ok(q, /^Karmeliten/.test(await such(q)) && /Richtwert/.test(await such(q)));
  if (process.env.SHOTS) { await such('karmeliten bier'); await p.screenshot({ path: process.env.SHOTS + '/karmeliten.png' }) }
  for (const q of ['karmelitten bier', 'karmeliter bier', 'karmalitten']) ok('Tippfehler: ' + q, /Meinst du das/i.test(await such(q)) && /Karmeliten/.test(await such(q)));
  for (const [q, re] of [['nutela', /Nutella/], ['augustiner', /Augustiner/], ['skyr', /Skyr/i], ['red bull', /Red Bull/i], ['paulaner', /Paulaner/], ['haribo', /Haribo/i], ['banane', /^Banane/], ['bier', /^Pilsner Bier/], ['butter', /^Butter/], ['joghurt', /Joghurt/i]]) ok('Suche ' + q, re.test(await such(q)));
  ok('Unsinn findet nichts', /Nichts Passendes/.test(await such('qwxyzk'))); ok('beim Tippen keine Anfrage', !netz.length);
  const ms = await p.evaluate(async () => { const f = document.querySelector('#fq'), t = performance.now(); for (const q of ['b', 'bi', 'bie', 'bier', 'karmelitten bier x']) { f.value = q; f.dispatchEvent(new Event('input', { bubbles: true })) } return (performance.now() - t) / 5 }); ok(`Suche je Buchstabe ${Math.round(ms)} ms`, ms < 200);
  await such('karmeliten bier'); await p.click('#fres [data-a=fPick] >> nth=0'); ok('Flasche mit 500 ml vorgewählt', await p.inputValue('#fmG') === '500'); await p.click('#fmOk');
  const S = await p.evaluate(() => JSON.parse(window.__eisenExport())); ok('eingetragen als Getränk', S.eaten.length === 1 && S.eaten[0].tr === 1 && S.eaten[0].ml === 1 && S.eaten[0].kcal >= 27 && S.eaten[0].kcal < 80);
  await p.click('main [data-a=fAdd] >> nth=0'); ok('danach weiter unter „bier“ zu finden', (await such('karmeliten bier')).startsWith(S.eaten[0].name) && await p.locator(`#fres b:text-is("${S.eaten[0].name}")`).count() === 1);
  // Im Internet: Produkte ohne Nährwerte stehen am Ende und fragen nach den Zahlen
  ant = { hits: [{ code: '4014086012709', product_name: 'Ohne Werte ' + X, brands: 'Test' }, { code: '4001234567891', product_name: 'Mit Werten', nutriments: { 'energy-kcal_100g': 42, proteins_100g: 1, carbohydrates_100g: 3, fat_100g: 0 } }] };
  await such('zzzz'); await p.click('[data-a=fNetz]'); await p.waitForSelector('#fres :text("Mit Werten")'); { const t = await p.innerText('#fres'); ok('ohne Nährwerte wird angezeigt, am Ende', t.indexOf('Mit Werten') < t.indexOf('Ohne Werte') && /Nährwerte fehlen noch/.test(t)) }
  await p.click('#fres [data-a=fPick]:has-text("Ohne Werte")'); await p.waitForSelector('#feK'); ok('fragt nach den Werten, Name steht da', (await p.inputValue('#feN')).startsWith('Ohne Werte') && !await p.evaluate(() => window.PWN || document.querySelector('.pwn')));
  await p.fill('#feK', '40'); await p.click('#feOk'); await p.waitForSelector('#fmG'); await p.click('#fmOk'); ok('danach eingetragen', (await p.evaluate(() => JSON.parse(window.__eisenExport()).eaten.length)) === 2);
  // Scannen: bekannte Flasche ohne Internet, unbekannte Flasche derselben Brauerei, fremder Code
  const scan = async c => { await p.evaluate(c => { window.EISEN.essCode(c) }, c); await p.waitForSelector('#fmG, #cwL, #feK') }, zu = async () => { await p.evaluate(() => window.EISEN.closeSheet()); await p.waitForTimeout(400) }, gz = c => { const s = [...c].reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0); return c + (10 - s % 10) % 10 };
  netz.length = 0; await scan('4029261001454'); ok('Flasche Bio Bier erkannt, ohne Internet', !netz.length && /Karmeliten Bio Bier/i.test(await p.innerText('.sheet')) && await p.inputValue('#fmG') === '500'); await zu();
  const neu = gz('402926100777');
  for (const [n, a] of [['nirgends bekannt', { status: 0 }], ['ohne Nährwerte', { product: { product_name: 'Karmeliten ' + X, brands: 'Sturm' } }], ['ohne Internet', null]]) {
    ant = a; await scan(neu); const t = await p.innerText('.sheet'); ok('neue Karmeliten-Flasche, ' + n, /Welches ist es/i.test(t) && ['Kloster Urtyp', 'Weizen Hell', 'Pils', 'Dunkel', 'alkoholfrei', 'Radler'].every(x => t.includes('Karmeliten ' + x) || t.includes('Karmeliten Kloster ' + x)) && await p.locator('#cwL [data-i]').count() === 16);
    if (process.env.SHOTS && a) { await p.waitForTimeout(400); await p.screenshot({ path: process.env.SHOTS + '/scan.png' }) } if (a) await zu();
  }
  await p.click('#cwL :text("Kloster Urtyp")'); await p.waitForSelector('#fmG'); await p.click('#fmOk'); await scan(neu); ok('nächster Scan erkennt sie sofort', /Kloster Urtyp/i.test(await p.innerText('.sheet')) && await p.locator('#cwL').count() === 0); await zu();
  ant = { status: 0 }; await scan(gz('402926100778')); await p.click('#cwX'); await p.waitForSelector('#feK'); ok('„Nichts davon“ führt zum Selbsteingeben', true); await zu();
  await scan(gz('406145899999')); ok('Handelsmarken werden nicht geraten', await p.locator('#feK').count() === 1); await zu();
  ok('fremde Namen harmlos', !await p.evaluate(() => window.PWN || document.querySelector('.pwn')));
  const e = await mk('en'); await e.fill('#fq', 'karmeliten beer'); { const t = await e.innerText('#fres'); ok('Englisch', /Karmeliten/.test(t) && /estimate/i.test(t) && !/Richtwert/.test(t)) }
  ok('keine Fehler ' + errs.join(), !errs.length); await br.close();
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1) });
