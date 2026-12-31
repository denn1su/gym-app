// Sprachen: Jeder Text im Code hat eine Übersetzung, keiner ist an $t vorbei geschrieben, Umschalten und Mitteilungen klappen. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw'), A = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const D = path.join(__dirname, '../../docs') + '/', URL = process.env.APP || 'http://localhost:8098/';
const { babelParse, traverse } = require(path.join(path.dirname(require.resolve('playwright')), 'lib/transform/babelBundle'));
const html = fs.readFileSync(D + 'index.html', 'utf8'), js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const fehlt = [];

/* 1. Texte im Code */
const LAND = ['en'], datei = +/DATEI='(\d+)'/.exec(html)[1];
// Diese Listen bleiben deutsch gespeichert, na() übersetzt sie beim Anzeigen
const LISTE = /^(MUSCLES|PRE|MUSKELN|GRUPPE|EXA|ALIAS|STICKER_ART|NR|TPL|tpMuskeln|planArt|migrate)$/;
// In jeder Sprache gleich oder kein sichtbarer Text
const GLEICH = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'sprache-gleich.json'), 'utf8')));
const DEUTSCH = /[äöüßÄÖÜ„]|\b(und|oder|nicht|der|die|das|den|dem|ein|eine|einen|mit|von|für|zum|zur|auf|ist|sind|dein|deine|dir|dich|du|noch|heute|kein|keine|wird|wurde|hat|hast|kannst|Satz|Tag|Woche|Pause|Freunde|Trainings|Bitte|Fertig|Weiter|Speichern|Abbrechen)\b/;
for (const l of LAND) {
  const m = {}, lies = o => new Proxy(o, { getOwnPropertyDescriptor(o, k) { const d = Reflect.getOwnPropertyDescriptor(o, k); if (!d) m[k] = 1; return d; } });
  const g = { localStorage: { getItem: () => l, setItem() {} }, navigator: { language: l }, document: new Proxy({}, { get: () => () => {} }), console }; g.window = g; g.document.documentElement = {};
  vm.createContext(g); vm.runInContext(js.find(x => x.includes('const SPRACHEN')), g);
  const alt = g.$t.nimm; let d; g.$t.nimm = x => { d = x; alt({ ...x, texte: lies(x.texte) }); }; vm.runInContext(fs.readFileSync(`${D}sprache/${l}.js`, 'utf8'), g);
  for (const code of js.filter(x => !x.includes('const SPRACHEN'))) {
    const a = babelParse(code, 'x.js', false);
    const zeile = n => n.loc.start.line;
    traverse(a, {
      TaggedTemplateExpression(p) { if (p.node.tag.name === '$t') g.$t(p.node.quasi.quasis.map(q => q.value.cooked), ...p.node.quasi.expressions.map(() => '1')); },
      CallExpression(p) { const [x, k] = p.node.arguments; if (p.node.callee.name === '$t' && x.type === 'StringLiteral') g.$t(x.value, k && k.type === 'StringLiteral' ? k.value : undefined); },
      'StringLiteral|TemplateLiteral'(p) {
        const t = p.isStringLiteral() ? p.node.value : p.node.quasis.map(q => q.value.cooked).join('{}'), e = p.parentPath;
        if (!DEUTSCH.test(t) || GLEICH.has(t) || e.isTaggedTemplateExpression() || e.isCallExpression() && e.node.callee.name === '$t' || e.isObjectProperty() && e.node.key === p.node || p.findParent(x => x.node.id && LISTE.test(x.node.id.name))) return;
        fehlt.push(`${l}, ohne $t: ${t.slice(0, 90).replace(/\n/g, ' ')}`);
      }
    });
  }
  for (const k of Object.keys(m)) if (/[A-Za-zÄÖÜäöü]{2}/.test(k.replace(/\{\d+\}/g, '')) && !GLEICH.has(k)) fehlt.push(`${l}, ohne Übersetzung: ${k.slice(0, 110)}`);
  // Übersetzung und Vorlage setzen dasselbe ein
  const nr = s => [...new Set([...s.matchAll(/\{(\d+)/g)].map(x => x[1]))].sort().join();
  for (const [k, v] of Object.entries(d.texte)) { if (nr(v) && nr(k).split(',').filter(x => nr(v).split(',').includes(x)).join() !== nr(v)) fehlt.push(`${l}, falscher Platzhalter: ${k}`); if (/<(?!\/?(b|i|em|strong|br)>)/.test(v)) fehlt.push(`${l}, HTML in der Übersetzung: ${k}`); }
  A.equal(JSON.parse(fs.readFileSync(`${D}data/lebensmittel.${l}.json`)).length, (x => (x.l || x.foods || x).length)(JSON.parse(fs.readFileSync(D + 'data/lebensmittel.json'))), 'Lebensmittel');
  A(fs.readFileSync(D + 'sw.js', 'utf8').includes(`sprache/${l}.js?${datei}'`), 'Nummer der Sprachdatei in sw.js');
}
if (process.argv[2] === 'liste') { console.log(fehlt.join('\n')); process.exit(); }
A.equal(fehlt.length, 0, fehlt.join('\n'));
console.log('ok   alle Texte übersetzt');

/* 2. In der App */
(async () => {
  const b = await chromium.launch({ channel: 'chromium' }), errs = [];
  const neu = async (o, sprache, vorher) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', ...o });
    await c.addInitScript(([s, v]) => { if (sessionStorage.x) return; sessionStorage.x = 1; localStorage.removeItem('eisen.sprache'); if (!v) localStorage.removeItem('eisen.tour'); if (s) localStorage.setItem('eisen.sprache', s); }, [sprache, vorher]);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL); await p.waitForFunction(() => window.EISEN && document.querySelector('main')); return p;
  };
  const lang = p => p.evaluate(() => $t.s);
  // Wer Eisento schon hat, bleibt bei Deutsch. Neue bekommen die Sprache des Geräts, sonst Englisch.
  for (const [locale, vorher, soll] of [['en-US', true, 'de'], ['de-AT', false, 'de'], ['en-US', false, 'en'], ['fr-FR', false, 'en']]) { const p = await neu({ locale, serviceWorkers: 'block' }, '', vorher); A.equal(await lang(p), soll, locale + vorher); await p.context().close(); }
  for (const s of ['xx', '__proto__', '<b>']) { const p = await neu({ serviceWorkers: 'block' }, s, true); A.equal(await lang(p), 'de', s); await p.context().close(); }

  // Umschalten in den Einstellungen, auch der Hintergrunddienst und ohne Internet
  const p = await neu({}, 'de', true); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
  const stand = () => p.evaluate(() => JSON.parse(EISEN.daten.text()).plans); await p.evaluate(() => EISEN.A.useTpl({ v: 0 })); await p.waitForTimeout(400); const vor = await stand();
  await p.evaluate(() => EISEN.A.sub({ v: 'settings' })); await Promise.all([p.waitForNavigation(), p.click('[data-a=sprache][data-v=en]')]); await p.waitForFunction(() => window.EISEN && $t.s === 'en');
  A.deepEqual(await stand(), vor, 'Umschalten ändert keine Daten'); A.equal(await p.getAttribute('html', 'lang'), 'en');
  await p.waitForFunction(async () => { const r = await (await caches.open('eisensprache')).match('s'); return r && await r.text() === 'en'; });
  await p.reload(); await p.waitForTimeout(800); await p.context().setOffline(true); await p.reload(); await p.waitForFunction(() => window.EISEN); await p.evaluate(() => EISEN.A.tab({ v: 'plans' })); A.equal(await p.textContent('.top h1'), 'Plans', 'ohne Internet'); await p.context().setOffline(false);
  const sw = p.context().serviceWorkers()[0];
  const m = await sw.evaluate(async () => { const o = []; self.registration.showNotification = async (t, x) => { o.push([t, x.body, x.lang]); }; for (const k of Object.keys(ART)) await art(k); return JSON.stringify(o); }); A(!DEUTSCH.test(m), m); A(m.includes('New friend request'));

  // Englische Seiten ohne deutsche Reste und ohne seitliches Schieben
  for (const width of [320, 390]) {
    const q = await neu({ viewport: { width, height: 844 }, serviceWorkers: 'block' }, 'en', true); const rest = new Set();
    const seh = async n => { await q.waitForTimeout(60); const [t, quer] = await q.evaluate(() => [document.body.innerText + '\n' + [...document.querySelectorAll('[aria-label],[placeholder]')].map(e => (e.getAttribute('aria-label') || '') + '\n' + (e.getAttribute('placeholder') || '')).join('\n'), document.documentElement.scrollWidth - innerWidth]); if (quer > 0) rest.add(`${n} ${width}: ${quer} px zu breit`); for (const z of t.split('\n')) if (DEUTSCH.test(z) && !/Bundeslebensmittel|^Deutsch$/.test(z) && !/[“”]/.test(z.replace(/“[^“”]*”/g, '“”')) || /„/.test(z)) rest.add(`${n}: ${z.slice(0, 90)}`); };
    await q.evaluate(() => { EISEN.A.useTpl({ v: 0 }); });
    for (const v of ['home', 'plans', 'history', 'friends', 'tools']) { await q.evaluate(v => EISEN.A.tab({ v }), v); await seh(v); }
    for (const v of ['settings', 'backup', 'plates', 'orm', 'timer', 'me', 'food', 'diet', 'dishes', 'account', 'stats', 'level', 'kilo', 'glocke']) { await q.evaluate(v => { EISEN.A.tab({ v: 'home' }); EISEN.A.sub({ v }); }, v); await seh(v); }
    for (const a of ['alles', 'chooseDay', 'tpNew', 'ntNeu', 'privacy', 'msOpen']) { await q.evaluate(a => { EISEN.A.tab({ v: 'home' }); EISEN.A[a]({}); }, a); await seh(a); await q.evaluate(() => EISEN.closeSheet(true)); }
    await q.evaluate(() => { const l = JSON.parse(EISEN.daten.text()).plans[0]; EISEN.A.startDay({ p: l.id, d: l.days[0].id }); }); await seh('workout');
    for (const x of await q.evaluate(() => EISEN.TOUR.map(x => x.id))) { await q.evaluate(i => EISEN.tourAuf(i), x); await seh('tour ' + x); }
    A.equal(rest.size, 0, [...rest].join('\n')); await q.context().close(); console.log(`ok   Englisch auf ${width} px`);
  }
  A.deepEqual(errs, []); await b.close(); console.log('OK');
})().catch(e => { console.log(e.message); process.exit(1); });
