// Als App installieren: Hinweis auf Android und iPhone nur im Browser, Knopf auf Android, Anleitung je Browser, verschwindet nach dem Installieren. Aufruf wie kalender.js, Anleitung in der README.
const { chromium, devices } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch(), errs = [], { defaultBrowserType, ...pixel } = devices['Pixel 7'], { defaultBrowserType: _, ...iphone } = devices['iPhone 13'];
  const neu = async (o, davor) => { const c = await b.newContext({ locale: 'de-DE', ...o }); if (davor) await c.addInitScript(davor); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL); return p; };
  const tab = async (p, v) => { await p.bringToFront(); if (v === 'tools') await p.click('.tabs .mitte'); await p.click(`[data-a=tab][data-v=${v}]`); }, text = p => p.innerText('main'), da = p => p.locator('main [data-a=sub][data-v=inst]').count();
  const einst = async p => { await tab(p, 'tools'); await p.click('main [data-v=settings]'); };
  const bild = async (p, n) => { if (process.env.SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); } };
  const angebot = (p, outcome) => p.evaluate(o => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.__gefragt = (window.__gefragt || 0) + 1; }; e.userChoice = Promise.resolve({ outcome: o }); dispatchEvent(e); return e.defaultPrevented; }, outcome);
  const app = () => { const alt = window.matchMedia.bind(window); window.matchMedia = q => q === '(display-mode: standalone)' ? { matches: true } : alt(q); };
  const ua = zusatz => ({ ...pixel, userAgent: pixel.userAgent + zusatz });

  // Chrome auf Android ohne Angebot: Anleitung
  const p = await neu(pixel); A.equal(await da(p), 1); await bild(p, 'start');
  await p.click('main [data-v=inst]'); A.match(await text(p), /drei Punkte/); A.match(await text(p), /Daten bleiben erhalten/); A.equal(await p.locator('[data-a=instJa]').count(), 0); await bild(p, 'anleitung');
  // Mit Angebot: ein Knopf. Nach „Nein“ wieder die Anleitung, nach dem Installieren ist der Hinweis weg.
  A.equal(await angebot(p, 'dismissed'), true); await bild(p, 'knopf'); await p.click('[data-a=instJa]'); A.equal(await p.evaluate(() => window.__gefragt), 1); await p.waitForSelector('.schritte');
  await angebot(p, 'accepted'); await p.click('[data-a=instJa]'); await p.evaluate(() => dispatchEvent(new Event('appinstalled'))); A.match(await text(p), /über das neue Symbol/);
  await tab(p, 'home'); A.equal(await da(p), 0); await p.reload(); A.equal(await da(p), 0); await einst(p); A.equal(await da(p), 1);
  // Ausblenden gilt nur für die Startseite, eine Eingabe wird nicht gestört
  const q = await neu(pixel); await q.click('[data-a=instWeg]'); A.equal(await da(q), 0); await q.reload(); A.equal(await da(q), 0); await einst(q); A.equal(await da(q), 1); await bild(q, 'einstellungen');
  // Andere Browser legen nur Verknüpfungen an: erst sichern, dann Chrome
  for (const z of [' EdgA/131.0', ' OPR/86.0', ' Firefox/133.0']) { const f = await neu(ua(z)); await f.click('main [data-v=inst]'); A.match(await text(f), /Sichere hier deine Daten/, z); A.equal(await f.locator('[data-a=instLink]').count(), 1); if (z.includes('Edg')) await bild(f, 'andere'); await f.click('main [data-v=backup]'); A.equal(await f.evaluate(() => EISEN.UI.r), 'backup'); await f.context().close(); }
  // Installiert: kein Hinweis. Eine Verknüpfung ohne Adressleiste bekommt ihn, sobald Chrome das Installieren anbietet.
  const i = await neu(pixel, app); A.equal(await da(i), 0); await einst(i); A.equal(await da(i), 0); await i.evaluate(() => EISEN.go('inst')); A.match(await text(i), /schon als App/); await tab(i, 'home'); await angebot(i, 'accepted'); A.equal(await da(i), 1);
  // iPhone: Hinweis wie auf Android, bebilderte Anleitung. An die Daten erinnert sie nur, wenn schon welche da sind. In der App vom Home-Bildschirm steht nichts.
  const h = await neu(iphone); A.equal(await da(h), 1); await h.click('main [data-v=inst]'); A.match(await text(h), /Zum Home-Bildschirm/); A.equal(await h.locator('.schritte li').count(), 4); A.equal(await h.locator('.tipp').count(), 4); A.equal(await h.locator('[data-v=backup]').count(), 0); await bild(h, 'iphone');
  await h.evaluate(() => { EISEN.tplPlan(0); EISEN.go('inst'); }); A.match(await text(h), /Zuerst deine Daten/); await bild(h, 'iphone-daten'); await h.click('main [data-v=backup]'); A.equal(await h.evaluate(() => EISEN.UI.r), 'backup');
  const cr = await neu({ ...iphone, userAgent: iphone.userAgent.replace(/Version\/[\d.]+/, 'CriOS/131.0') }); await cr.click('main [data-v=inst]'); A.equal(await cr.locator('[data-a=instLink]').count(), 1); A.equal(await cr.locator('.schritte li').count(), 5); await bild(cr, 'iphone-chrome');
  const hi = await neu(iphone, () => Object.defineProperty(navigator, 'standalone', { value: true })); A.equal(await da(hi), 0); await einst(hi); A.equal(await da(hi), 0);
  const kl = await neu({ ...iphone, viewport: { width: 320, height: 568 } }); await kl.evaluate(() => EISEN.go('inst')); A(await kl.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await bild(kl, 'iphone-klein');
  // Rechner: gar nicht, und das Angebot des Browsers bleibt unberührt.
  const r = await neu({ viewport: { width: 1200, height: 800 } }); A.equal(await angebot(r, 'accepted'), false); await einst(r); A.equal(await da(r), 0);
  // Kleines Handy ohne Überlauf
  const k = await neu({ ...pixel, viewport: { width: 320, height: 568 } }); for (const s of ['home', 'inst']) { await k.evaluate(s => EISEN.go(s), s); A(await k.evaluate(() => document.documentElement.scrollWidth <= innerWidth), s); }
  // Chrome hält die App selbst für installierbar
  const cdp = await p.context().newCDPSession(p); await p.evaluate(() => navigator.serviceWorker.ready);
  A.deepEqual((await cdp.send('Page.getAppManifest')).errors, []); A.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter(x => x.errorId !== 'in-incognito'), []);
  A.deepEqual(errs, []); await b.close(); console.log('Installieren: alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
