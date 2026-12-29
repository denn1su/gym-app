// Vorlagen und Benachrichtigungen nach links wegwischen. Aufruf wie wischen.js, Anleitung in der README.
const { chromium, devices } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch();
  await Promise.all(['iPhone 13', 'Pixel 7', 'Desktop'].map(async name => {
    const { defaultBrowserType, ...dev } = devices[name] || { viewport: { width: 1000, height: 800 } };
    const c = await b.newContext({ ...dev, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    const p = await c.newPage(), errs = [], cdp = await c.newCDPSession(p);
    p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const zieh = async (l, x0, x1, { dy = 0, mitten } = {}) => {
      await l.scrollIntoViewIfNeeded(); const r = await l.boundingBox(), y = r.y + r.height / 2;
      await T('touchStart', x0, y); for (let i = 1; i <= 8; i++) await T('touchMove', x0 + (x1 - x0) * i / 8, y + dy * i / 8);
      if (mitten) await mitten(); await p.waitForTimeout(100); await T('touchEnd'); await p.waitForTimeout(650);
    };
    const W = p.viewportSize().width, wr = p.locator('main .wr'), seite = () => p.evaluate(() => window.EISEN.UI.r), n = () => wr.count();
    const weg = () => p.evaluate(() => JSON.parse(localStorage.getItem('eisen.v1')).settings.tplWeg), plaene = () => p.evaluate(() => JSON.parse(localStorage.getItem('eisen.v1') || '{"plans":[]}').plans.length);
    const shot = x => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${x}-${name.split(' ')[0]}.png` });
    await p.goto(URL); await p.evaluate(() => { window.EISEN.tplPlan(0); window.EISEN.go('plans'); }); A.equal(await n(), 3);

    if (name === 'Desktop') {
      // Mit Maus und Tastatur steht der Knopf daneben
      await shot('vorlagen'); await p.click('main [data-a=tplDel][data-v=ppl]'); A.equal(await n(), 2); A.deepEqual(await weg(), ['ppl']); A.deepEqual(errs, []); await c.close(); return console.log('ok', name);
    }
    // Kurz wischen: Knopf erscheint, ein Tipp auf die Zeile schließt nur, ein Tipp auf „Löschen“ löscht
    const x0 = W - 60;
    await zieh(wr.nth(0), x0, x0 - 30); A.equal(await p.locator('.wr.auf').count(), 0, 'zu kurz');
    await zieh(wr.nth(0), x0, x0 - 110); A.equal(await p.locator('.wr.auf').count(), 1); A.equal(await n(), 3); await shot('vorlagen');
    A((await p.locator('.wr.auf .rd').boundingBox()).width >= 95);
    await wr.nth(0).tap({ position: { x: 60, y: 20 } }); await p.waitForTimeout(300); A.equal(await p.locator('.wr.auf').count(), 0); A.equal(await seite(), 'plans'); A.equal(await plaene(), 1, 'kein Plan angelegt');
    await zieh(wr.nth(0), x0, x0 - 110); await zieh(wr.nth(1), x0, x0 - 110); A.equal(await p.locator('.wr.auf').count(), 1, 'nur eine offen');
    await zieh(wr.nth(1), 150, 270); A.equal(await p.locator('.wr.auf').count(), 0, 'nach rechts wieder zu');
    await zieh(wr.nth(0), x0, x0 - 110); await p.tap('.wr.auf .rd'); A.equal(await n(), 2); A.deepEqual(await weg(), ['ppl']);
    // Senkrecht scrollt, schräg löscht nicht
    await zieh(wr.nth(0), x0, x0 - 60, { dy: -200 }); A.equal(await n(), 2);
    // Ganz durchziehen löscht sofort, auch nach einem Neuladen bleibt sie weg
    await zieh(wr.nth(0), W - 8, 20, { mitten: () => shot('durch') }); A.equal(await n(), 1); A.deepEqual(await weg(), ['ppl', 'okuk']);
    await p.reload(); await p.evaluate(() => window.EISEN.go('plans')); A.equal(await n(), 1); A.equal(await plaene(), 1, 'eigener Plan bleibt');
    // Im Fenster, auch die letzte, und alle zurückholen
    await p.click('[data-a=addMenu]'); await p.click('[data-a=tplMenu]'); await p.waitForTimeout(250); const s = p.locator('#bd .wr'); A.equal(await s.count(), 1);
    await zieh(s.first(), W - 8, 20); A.equal(await s.count(), 0); A.equal(await p.locator('#bd').count(), 1); A(!/VORLAGEN/i.test(await p.innerText('main')), 'Überschrift ist weg');
    A(await p.evaluate(() => window.EISEN.tplList('suTpl').includes('suTpl')), 'Einrichtung zeigt trotzdem welche');
    await shot('fenster-leer'); await p.click('[data-a=tplAlle]'); A.equal(await s.count(), 3); A.equal(await n(), 3); await p.click('#bd [data-a=close]');
    // Unbrauchbares aus einer Sicherung stört nicht
    A.deepEqual(await p.evaluate(() => { const o = JSON.parse(window.__eisenExport()), D = window.EISEN.daten; return [[{}, 5, '<b>', 'gk3'], 'gk3', null].map(x => { o.settings.tplWeg = x; return D.lese(JSON.parse(JSON.stringify(o))).settings.tplWeg; }); }), [['b', 'gk3'], [], []]);

    // Benachrichtigungen
    await p.evaluate(() => { const E = window.EISEN; for (let i = 0; i < 3; i++) E.melde({ k: 't' + i, i: 'users', x: 'Eintrag ' + i + ' <img src=x>', b: 'Text', g: 'freunde', t: Date.now() - i * 1000 }); E.go('home'); E.A.glocke(); });
    const text = () => p.innerText('main'), e = i => p.locator('main .wr', { hasText: 'Eintrag ' + i });
    A.equal(await p.locator('main .wr img').count(), 0);
    await zieh(e(1), x0, x0 - 110); await shot('neues'); await p.tap('.wr.auf .rd'); A(!/Eintrag 1/.test(await text()) && /Eintrag 0/.test(await text()));
    await zieh(e(0), W - 8, 20); A(!/Eintrag 0/.test(await text())); A(/Eintrag 2/.test(await text())); A.equal(await seite(), 'glocke');
    await p.reload(); await p.evaluate(() => window.EISEN.A.glocke()); A(!/Eintrag [01]/.test(await text()));
    // Baut sich die Seite beim Ziehen neu auf, wird nichts gelöscht
    await zieh(e(2), x0, 20, { mitten: () => p.evaluate(() => window.EISEN.render()) }); A(/Eintrag 2/.test(await text()));
    // Nach rechts geht es weiterhin zurück
    await zieh(e(2), 120, 300); A.notEqual(await seite(), 'glocke');
    A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); A.deepEqual(errs, []); await c.close(); console.log('ok', name);
  }));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
