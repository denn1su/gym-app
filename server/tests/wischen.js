// Wischgesten und Zurück-Geste von Android. Aufruf wie kalender.js, Anleitung in der README.
const { chromium, devices } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch();
  await Promise.all(['iPhone 13', 'Pixel 7'].map(async name => {
    const { defaultBrowserType, ...dev } = devices[name], android = name === 'Pixel 7';
    const c = await b.newContext({ ...dev, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    const p = await c.newPage(), errs = [], cdp = await c.newCDPSession(p);
    p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }] });
    // Echte Berührungen in Schritten, "halt" lässt den Finger am Ende stehen, damit kein Schwung zählt
    const zieh = async (x0, y0, x1, y1, { halt = 100, ende = 'touchEnd', mitten, n = 10 } = {}) => {
      await T('touchStart', x0, y0);
      for (let i = 1; i <= n; i++) { await T('touchMove', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await p.waitForTimeout(12); }
      if (mitten) await mitten();
      if (halt) await p.waitForTimeout(halt); await T(ende); await p.waitForTimeout(450);
    };
    const W = p.viewportSize().width, y = 330;
    const rechts = (x = 150, o) => zieh(x, y, x + 180, y + 8, o), links = o => zieh(300, y, 110, y + 8, o);
    const seite = () => p.evaluate(() => window.EISEN.UI.r), geh = r => p.evaluate(r => window.EISEN.go(r), r);
    const ist = async (r, t) => A.equal(await seite(), r, `${name}: ${t}`);
    const glatt = async () => A(await p.evaluate(() => !document.querySelector('#app').className && !document.querySelector('#app').getAttribute('style') && document.documentElement.scrollWidth <= innerWidth), name + ': Rest nach dem Wischen');
    const shot = n => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}-${android ? 'android' : 'iphone'}.png` });

    await p.goto(URL); await p.click('[data-a=useTpl][data-v="0"]'); await ist('plan', 'Plan');

    // Tage im Plan blättern, am ersten Tag und vom Rand aus zurück
    const tag = () => p.evaluate(() => window.EISEN.UI.dayIx);
    await links(); A.equal(await tag(), 1); await rechts(); A.equal(await tag(), 0); await ist('plan', 'geblättert');
    await rechts(); await ist('plans', 'zurück am ersten Tag'); await glatt();
    await p.click('[data-a=editPlan]'); await p.click('[data-a=dayTab][data-v="1"]'); await ist('plan', 'Plan'); await rechts(8); await ist('plans', 'vom Rand zurück');

    // Unterseiten, auch zwei Ebenen tief
    await geh('settings'); await rechts(150, { mitten: () => shot('zurueck') }); await ist('tools', 'zurück'); await glatt();
    await geh('dishes'); await rechts(); await ist('food', 'zurück zu Essen');
    // Zu kurz, zurückgezogen, schräg, abgebrochen, nach links: nichts passiert
    await geh('settings');
    await zieh(100, y, 150, y); await ist('settings', 'zu kurz'); await glatt();
    await zieh(100, y, 220, y + 160); await ist('settings', 'schräg');
    await rechts(150, { ende: 'touchCancel' }); await ist('settings', 'abgebrochen'); await glatt();
    await links(); await ist('settings', 'links');
    await zieh(200, 600, 205, 200); A(await p.evaluate(() => scrollY) > 100, 'Scrollen geht weiter'); await ist('settings', 'gescrollt');
    // Schneller kurzer Wisch reicht
    await p.evaluate(() => scrollTo(0, 0)); await zieh(100, y, 175, y, { halt: 0, n: 2 }); await ist('tools', 'schnell');
    // Baut sich die Seite unter dem Finger neu auf, bleibt nichts verschoben hängen
    await geh('settings'); await rechts(150, { mitten: () => p.evaluate(() => window.EISEN.render()) }); await ist('settings', 'neu aufgebaut'); await glatt();
    // Halb Getipptes geht nicht verloren
    await geh('me'); await p.fill('#meH', '181'); await rechts(8); await ist('me', 'Feld offen'); A.equal(await p.inputValue('#meH'), '181');

    // Hauptseiten haben kein Zurück
    await geh('home'); await rechts(); await links(); await ist('home', 'Start');
    // Kalender
    await geh('history'); const mon = () => p.evaluate(() => window.EISEN.UI.mon);
    await links(); A.equal(await mon(), 1); await rechts(); await rechts(); A.equal(await mon(), -1); await glatt();
    // Essen: Tage, in die Zukunft geht es nicht
    await p.evaluate(() => { const E = window.EISEN; E.A.sub({ v: 'diet' }); }); await p.locator('main input').first().fill('2500'); await p.click('[data-a=fZiel]');
    if (await seite() === 'food' && await p.locator('[data-a=fTag]').count()) {
      const t = () => p.textContent('.blatt b'); A.equal(await t(), 'Heute'); await links(); A.equal(await t(), 'Heute');
      await rechts(); A.equal(await t(), 'Gestern'); await links(); A.equal(await t(), 'Heute'); await rechts(8); await ist('home', 'Essen, vom Rand');
    } else A.fail('Essen nicht eingeschaltet');

    // Fenster nach unten schließen, nicht wenn der Inhalt gescrollt ist
    await geh('plans'); await p.click('[data-a=addMenu]'); await p.waitForSelector('#bd'); await p.waitForTimeout(250);
    const g = await p.locator('.sheet').boundingBox();
    await zieh(200, g.y + 20, 200, g.y + 60); A.equal(await p.locator('#bd').count(), 1); A.equal(await p.locator('.sheet').evaluate(e => e.style.transform), '');
    await shot('fenster'); await rechts(8); await ist('plans', 'Fenster offen, Seite bleibt'); A.equal(await p.locator('#bd').count(), 1);
    await zieh(200, g.y + 20, 200, g.y + 180); A.equal(await p.locator('#bd').count(), 0);
    // Eine Rückfrage gilt dann als Nein
    await p.evaluate(() => { window.antwort = null; window.EISEN.ask('Weg?', 'Löschen', true).then(x => { window.antwort = x; }); }); await p.waitForTimeout(250);
    const q = await p.locator('.sheet').boundingBox(); await zieh(200, q.y + 15, 200, q.y + 170); A.equal(await p.evaluate(() => window.antwort), false);
    await p.evaluate(() => window.EISEN.A.wAddEx && window.EISEN.sheet('Lang', '<div style="height:3000px">x</div>')); await p.waitForTimeout(250);
    await p.locator('.sheet').evaluate(e => { e.scrollTop = 300; }); await zieh(200, 400, 200, 600); A.equal(await p.locator('#bd').count(), 1); await p.click('[data-a=close]');

    // Training: blättern, Eingaben bleiben, der Rand verlässt es nicht
    await geh('home'); await p.click('[data-a=chooseDay]'); await p.click('[data-a=startDay]'); await ist('workout', 'Training');
    const cur = () => p.evaluate(() => JSON.parse(localStorage.getItem('eisen.v1')).current), ue = () => p.evaluate(() => [...document.querySelectorAll('.list [data-a=toEx]')].findIndex(x => x.hasAttribute('aria-current')));
    await p.fill('.win', '42,5'); if (process.env.DEBUG) console.log(await p.evaluate(() => [scrollY, document.elementFromPoint(300, 130).outerHTML.slice(0, 90), document.activeElement.className])); await zieh(300, 130, 110, 135); A.equal(await ue(), 1); A.equal((await cur()).entries[0].sets[0].w, 42.5);
    await zieh(8, 130, 200, 135); A.equal(await ue(), 0); await zieh(8, 130, 200, 135); await ist('workout', 'erste Übung'); A.equal(await p.inputValue('.win'), '42,5'); await glatt();
    const n = (await cur()).entries.length; await zieh(300, 130, 110, 135); A.equal((await cur()).entries.length, n);

    if (android) {
      // Zurück-Taste und Zurück-Geste des Handys
      const zur = async () => { await p.goBack({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(250); };
      await p.waitForTimeout(200); await zur(); await ist('home', 'Android: aus dem Training'); A(await cur());
      await p.click('.tabs .mitte');await p.click('#bd [data-v=tools]'); await p.click('main [data-a=sub][data-v=settings]'); await p.waitForTimeout(200);
      await p.click('[data-a=back]'); await p.waitForTimeout(250); await ist('tools', 'Pfeil');
      A.equal(await p.evaluate(() => history.state.z), 1);
      await p.click('main [data-a=sub][data-v=settings]'); await p.waitForTimeout(200); await zur(); await ist('tools', 'Android'); await zur(); await ist('home', 'Android');
      A(!await p.evaluate(() => history.state && history.state.z), 'Auf der Startseite schließt Zurück die App wie gewohnt');
      await p.click('[data-a=tab][data-v=plans]'); await p.click('[data-a=addMenu]'); await p.waitForTimeout(200); await zur(); A.equal(await p.locator('#bd').count(), 0); await ist('plans', 'Android: Fenster');
      await p.click('.tabs .mitte');await p.click('#bd [data-v=tools]'); await p.click('main [data-a=sub][data-v=settings]'); await p.waitForTimeout(200); await p.reload(); await p.waitForTimeout(400);
      A.equal(await p.evaluate(() => (history.state && history.state.z) || 0), await seite() === 'home' ? 0 : 1);
    } else A.equal(await p.evaluate(() => history.length), 2, 'iPhone: keine eigenen Einträge im Verlauf');
    A.deepEqual(errs, []); await c.close(); console.log('ok', name);
  }));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
