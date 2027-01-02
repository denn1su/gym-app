// Mitgelieferte Produkte und Suche: Datei in Ordnung, Biere, Tippfehler, fehlende Nährwerte, ohne Internet, Tempo.
// Braucht einen Server für docs/: python3 -m http.server 8098 -d docs
const { chromium } = require('./pw'), B = 'http://localhost:8098/', L = require('../../docs/data/produkte.json');
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FEHLER', n); if (!c) process.exitCode = 1 };
const gz = c => { const s = [...c].reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0); return c + (10 - s % 10) % 10 };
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
  // Gerichte großer Ketten, mit den Kalorien der ganzen Portion
  ok('Ketten in der Liste', ["McDonald's", 'Burger King', 'KFC', 'Subway'].every(m => L.filter(x => x[2] === m && /^x\d{3}$/.test(x[0])).length > 25) && L.filter(x => /^x\d{3}$/.test(x[0]) && x[2] !== 'Nordsee').every(x => x[8] > 10));
  for (const [q, re] of [['big mac', /^Big Mac\n/], ['bigmac', /^Big Mac\n/], ['mc donalds', /McDonald's/], ['mcdonalds cheeseburger', /^Cheeseburger\nMcDonald's/], ["McDonald’s Pommes", /Pommes Frites/], ['mäcces', /McDonald's/], ['whopper', /^Whopper\nBurger King/], ['bk', /Burger King/], ['burgerking nuggets', /Nuggets/], ['kfc', /KFC/], ['hot wings', /Hot Wings/], ['subway teriyaki', /Chicken Teriyaki/], ['mc nuggets', /McNuggets/], ['nuggets 9er', /9er/]]) { const t = await such(q); ok('Fast Food: ' + q, re.test(t)) }
  ok('zeigt die ganze Portion', /545 kcal, 232 g/.test(await such('big mac'))); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/bigmac.png' });
  await p.click('#fres [data-a=fPick] >> nth=0'); ok('Big Mac als Ganzes vorgewählt', await p.inputValue('#fmG') === '1' && await p.inputValue('#fmSg') === '232'); await p.evaluate(() => window.EISEN.closeSheet()); await p.waitForTimeout(400);
  // Im Internet: Produkte ohne Nährwerte stehen am Ende und fragen nach den Zahlen
  ant = { hits: [{ code: '4014086012709', product_name: 'Ohne Werte ' + X, brands: 'Test' }, { code: '4001234567891', product_name: 'Mit Werten', nutriments: { 'energy-kcal_100g': 42, proteins_100g: 1, carbohydrates_100g: 3, fat_100g: 0 } }] };
  await such('werte'); await p.click('[data-a=fNetz]'); await p.waitForSelector('#fres :text("Mit Werten")'); { const t = await p.innerText('#fres'); ok('ohne Nährwerte wird angezeigt, am Ende', t.indexOf('Mit Werten') < t.indexOf('Ohne Werte') && /Nährwerte fehlen noch/.test(t)) }
  await p.click('#fres [data-a=fPick]:has-text("Ohne Werte")'); await p.waitForSelector('#feK'); ok('fragt nach den Werten, Name steht da', (await p.inputValue('#feN')).startsWith('Ohne Werte') && !await p.evaluate(() => window.PWN || document.querySelector('.pwn')));
  await p.fill('#feK', '40'); await p.click('#feOk'); await p.waitForSelector('#fmG'); await p.click('#fmOk'); ok('danach eingetragen', (await p.evaluate(() => JSON.parse(window.__eisenExport()).eaten.length)) === 2);
  // Immer gleich mitsuchen: erst nach Zustimmung, mit Pause, ohne Wiederholung und mit Obergrenze
  await p.click('main [data-a=fAdd] >> nth=0'); const fragen = []; await p.route(/search\.openfoodfacts/, r => { fragen.push(new URL(r.request().url()).searchParams.get('q')); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(ant) }) });
  const nw = { 'energy-kcal_100g': 42, proteins_100g: 1, carbohydrates_100g: 3, fat_100g: 0 };
  ant = { hits: [{ code: gz('400123456001'), product_name: 'Ganz anderes', nutriments: nw }, { code: gz('400123456002'), product_name: 'Quargolini', nutriments: nw }, { code: gz('400123456003'), product_name: 'Quargolini Zimtig ' + X, brands: ['xx:test'], nutriments: nw }] };
  await such('quargolin zimtik'); await p.waitForTimeout(1700); ok('ohne Zustimmung keine Suche von selbst', !fragen.length);
  await p.click('[data-a=fImmer]'); await p.waitForSelector('#fres :text("Quargolini Zimtig")'); { const t = await p.innerText('#fres'); ok('sucht sofort, verzeiht Tippfehler, lässt Unpassendes weg', fragen.join() === 'quargolin~1 OR zimtik~1' && !/Ganz anderes/.test(t) && !/Quargolini\n/.test(t)) }
  if (process.env.SHOTS) { await p.waitForTimeout(2500); await p.screenshot({ path: process.env.SHOTS + '/netz.png', fullPage: true }) }
  for (const x of ['qu', 'qua', 'quar', 'quarg', 'quargo']) { await such(x); await p.waitForTimeout(80) } ok('nicht bei jedem Buchstaben', fragen.length === 1); await p.waitForTimeout(1700); ok('nach der Pause einmal', fragen.length === 2 && fragen[1] === 'quargo~1');
  await such('quargolin zimtik'); await p.waitForTimeout(1700); ok('bekanntes Suchwort nicht noch einmal', fragen.length === 2 && /Zimtig/.test(await p.innerText('#fres')));
  await such('Zimt AND OR "x" (*) brands:y'); await p.press('#fq', 'Enter'); await p.waitForTimeout(300); ok('Sonderzeichen gehen nicht hinaus', fragen.length === 3 && !/[":()*A-NP-QS-Z]/.test(fragen[2]));
  for (let i = 0; i < 12; i++) { await such('wort nummer' + String.fromCharCode(97 + i) + 'x'); await p.press('#fq', 'Enter'); await p.waitForTimeout(60) } ok('höchstens acht von selbst je Minute', fragen.length <= 8);
  ok('bleibt gespeichert', await p.evaluate(() => JSON.parse(window.__eisenExport()).diet.netz) === true);
  await p.click('[data-a=fImmer]'); const vorher = fragen.length; await such('etwas ganz neues'); await p.press('#fq', 'Enter'); await p.waitForTimeout(1700); ok('lässt sich wieder ausschalten', fragen.length === vorher && await p.evaluate(() => JSON.parse(window.__eisenExport()).diet.netz) === false);
  // Scannen: bekannte Flasche ohne Internet, unbekannte Flasche derselben Brauerei, fremder Code
  const scan = async c => { await p.evaluate(c => { window.EISEN.essCode(c) }, c); await p.waitForSelector('#fmG, #cwL, #feK') }, zu = async () => { await p.evaluate(() => window.EISEN.closeSheet()); await p.waitForTimeout(400) };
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
