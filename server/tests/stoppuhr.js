// Stoppuhr und Timer im Training. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch();
  for (const width of [320, 390]) {
    const c = await b.newContext({ viewport: { width, height: width === 320 ? 568 : 844 }, serviceWorkers: 'block' });
    const p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.install();
    const go = (a, v) => p.click(`[data-a=${a}]${v != null ? `[data-v="${v}"]` : ''}`);
    const shot = n => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}-${width}.png` });
    const t = () => p.textContent('#uhr .t');
    // Die Uhr der Seite läuft beim Test nebenher weiter, deshalb eine Sekunde Spielraum
    const near = async n => { const [m, x] = (await t()).split(':'); A(Math.abs(m * 60 + +x - n) <= 1, `${m}:${x} statt ${n} s`); };
    const mode = m => p.waitForSelector(`#uhr[data-mode=${m}]`);
    const fits = async () => A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.wbar *')].every(e => e.getBoundingClientRect().right <= innerWidth + 1)));

    await p.goto(URL); await go('useTpl', 0);
    await go('tab', 'home'); await go('chooseDay'); await go('startFree'); await go('wAddEx'); await p.click('[data-pick]');

    // Hochzählen, anhalten, weiter, bleibt beim Bedienen der Übung und nach Neuladen
    await mode('idle'); A.equal(await t(), '0:00'); await fits(); await shot('bereit');
    await go('uStart'); await p.clock.runFor(42000); await near(42);
    await p.click('.btn.pri[data-a=done]'); await p.clock.runFor(1000);
    await near(43); await p.waitForSelector('#rest[data-mode=run]'); await fits(); await shot('laeuft');
    // Vollbild und zurück, die Uhr läuft dabei weiter
    const full = () => p.evaluate(() => { const r = document.querySelector('#uhr').getBoundingClientRect(), t = document.querySelector('#uhr .t').getBoundingClientRect(); return r.top === 0 && r.width === innerWidth && r.height === innerHeight && t.left >= 0 && t.right <= innerWidth; });
    const small = await p.locator('#uhr').boundingBox();
    await go('uVoll'); A(await full()); await near(43); await fits(); await shot('voll');
    await go('uStop'); await mode('halt'); A(await full()); await go('uStart'); await mode('run');
    await p.setViewportSize({ width: 844, height: 390 }); A(await full()); await shot('voll-quer');
    await p.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await go('uVoll'); A.deepEqual(await p.locator('#uhr').boundingBox(), small); await near(43);

    const sets = () => p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('eisen.v1')).current));
    const before = await sets();
    await p.reload(); A.equal(await sets(), before); await p.clock.runFor(1000); await near(45);
    await go('home'); await p.click('.tabs .mitte');await p.click('#bd [data-v=tools]'); await p.click('[data-a=resume]');
    await go('uStop'); const held = await t(); await p.clock.runFor(5000); A.equal(await t(), held); await fits(); await shot('angehalten');
    await go('uStart'); await p.clock.runFor(2000); A.notEqual(await t(), held);
    await go('uStop'); await go('uNull'); A.equal(await t(), '0:00');

    // Herunterzählen mit eigener Zeit, Meldung am Ende, danach wieder startbereit
    await go('uMenu'); await go('uDur', 60); await p.click('[aria-label="5 Sekunden mehr"]');
    A.equal(await p.inputValue('.sheet input'), '1:05'); await p.clock.runFor(500); await new Promise(r => setTimeout(r, 400)); await shot('einstellen');
    await p.click('.sheet [data-a=uStart]'); await p.clock.runFor(5000); await near(60);
    await p.clock.runFor(60500); await mode('alarm'); A.equal(await t(), 'Zeit um'); await go('uVoll'); A(await full()); await shot('voll-um'); await go('uVoll'); await fits(); await shot('um');
    await p.clock.runFor(7000); await mode('idle'); A.equal(await t(), '1:05'); await fits();

    // Unterster Knopf bleibt über der Leiste erreichbar
    A(await p.evaluate(() => { scrollTo(0, 1e6); return document.querySelector('main [data-a=wAddEx]').getBoundingClientRect().bottom <= document.querySelector('.wbar').getBoundingClientRect().top; }));

    // Auch ohne Pausentimer da
    await p.evaluate(() => { EISEN.A.setTog({ v: 'timer' }); });
    A.equal(await p.locator('#rest').count(), 0); A.equal(await p.locator('#uhr .t').count(), 1); await shot('ohne-pause');

    // Training zu Ende: Uhr steht
    await go('uStart'); await go('finish'); await p.click('#askOk'); await p.clock.runFor(500);
    A.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('eisen.uhr')).start), 0);
    A.deepEqual(errs, []); await c.close();
  }
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
