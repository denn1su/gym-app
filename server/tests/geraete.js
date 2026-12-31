// Geräte-Notizen: Sitzhöhe, Griff und mehr je Übung merken, im Training, im Plan und unter „Mehr“. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch();
  for (const [width, height] of [[320, 568], [375, 667], [390, 844]]) {
    const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'de-DE' });
    const p = await c.newPage(), errs = [], kurz = height < 700;
    p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    const S = () => p.evaluate(() => JSON.parse(window.__eisenExport()));
    const act = (a, d = {}) => p.evaluate(([a, d]) => { EISEN.A[a](d); }, [a, d]);
    const shot = async n => { if (process.env.SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.SHOTS}/${n}-${width}.png` }); } };
    const set = async s => { await p.evaluate(s => { localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, { ...s, updatedAt: Date.now() + 1e6 }); await p.reload(); await p.waitForSelector('#app main'); };
    const ein = async id => (await S()).exercises.find(e => e.id === id).ein;
    const knopf = async () => height < 600 || p.evaluate(() => document.querySelector('.fertig').getBoundingClientRect().bottom + scrollY <= document.querySelector('.wbar').getBoundingClientRect().top);
    const eng = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#bd .sheet')].every(s => s.scrollWidth <= s.clientWidth));
    await p.goto(URL); await act('useTpl', { v: 0 });
    let s = await S(); const plan = s.plans[0], tag = plan.days[0];
    // Maschine an die erste Stelle, Langhantel an die zweite
    s.settings.hintSeen = true; tag.items[0].exId = 'beinstrecker'; tag.items[1].exId = 'bank_lh'; A(s.exercises.some(e => e.id === 'beinstrecker')); if (!s.exercises.some(e => e.id === 'bank_lh')) tag.items[1].exId = s.exercises.find(e => /Langhantel/.test(e.name)).id;
    await set(s);
    await act('startDay', { p: plan.id, d: tag.id }); await p.waitForSelector('main.tr'); await shot('leer');

    // An der Maschine bietet das Training es an, auf kleinen Handys steht es im Menü der Übung
    A.equal(await p.locator('main .ein.leer').count(), 1); A.equal(await p.locator('main .ein.leer').isVisible(), !kurz); A(await knopf(), 'Satz fertig verdeckt');
    if (kurz) { await p.click('[data-a=exMenu]'); await p.click('#bd [data-a=einAuf]'); } else await p.click('main .ein');
    A.equal(await p.locator('#bd [data-k=sitz]').count(), 1); A.equal(await p.locator('#bd [data-k=ablage]').count(), 0);
    const plus = (k, v, n = 1) => p.locator(`#bd .stepper:has([data-k=${k}]) [data-st="${v}"]`).click({ clickCount: n }), wert = k => p.inputValue(`#bd [data-k=${k}]`);
    await plus('sitz', -1); A.equal(await wert('sitz'), ''); for (let i = 0; i < 4; i++) await plus('sitz', 1); A.equal(await wert('sitz'), '4'); await plus('sitz', -1); A.equal(await wert('sitz'), '3');
    await p.fill('#bd [data-k=lehne]', 'B'); await plus('lehne', 1); A.equal(await wert('lehne'), 'C');
    await p.fill('#bd [data-k=polster]', '2,5'); await plus('polster', 1); A.equal(await wert('polster'), '3,5');
    await p.fill('#bd [data-k=kabel]', 'oben'); await plus('kabel', 1); A.equal(await wert('kabel'), 'oben');
    await p.fill('#bd [data-k=griff]', '<b>eng & "tief"'); await p.fill('#bd [data-k=sonst]', 'Gerät am Fenster'); A(await eng()); await shot('fenster');
    // Ungespeichertes geht nicht still verloren
    await p.click('#bd [data-a=close]'); A.match(await p.textContent('#bd'), /noch nicht gespeichert/); await p.click('#bd [data-a=close]'); A.equal(await wert('sitz'), '3');
    await p.click('#einOk'); A.equal(await p.locator('#bd').count(), 0);
    A.deepEqual(await ein('beinstrecker'), { sitz: '3', lehne: 'C', polster: '3,5', kabel: 'oben', griff: '<b>eng & "tief"', sonst: 'Gerät am Fenster' });
    A.match(await p.textContent('main .ein'), /Sitz 3 Lehne C Polster 3,5 Kabel oben Griff <b>eng & "tief" Gerät am Fenster/); A.equal(await p.locator('main .ein').isVisible(), true); A(await eng());
    // Übliche Länge: „Satz fertig“ bleibt zu sehen
    await p.click('main .ein'); for (const k of ['polster', 'kabel', 'sonst']) await p.fill(`#bd [data-k=${k}]`, ''); await p.fill('#bd [data-k=griff]', 'eng'); await p.click('#einOk'); await p.waitForTimeout(2600);
    A.deepEqual(await ein('beinstrecker'), { sitz: '3', lehne: 'C', griff: 'eng' }); A(await knopf(), 'Satz fertig verdeckt'); await shot('voll');

    // Langhantel: kein Angebot auf der Seite, aber im Menü, mit anderen Feldern
    await act('toEx', { e: 1 }); A.equal(await p.locator('main .ein').count(), 0); await p.click('[data-a=exMenu]'); await p.click('#bd [data-a=einAuf]');
    A.equal(await p.locator('#bd [data-k=ablage]').count(), 1); A.equal(await p.locator('#bd [data-k=sitz]').count(), 0); await p.fill('#bd [data-k=ablage]', '11'); await p.click('#einOk'); A.match(await p.textContent('main .ein'), /Ablage 11/);

    // Liste unter „Mehr“
    await act('home'); await p.click('.tabs [data-a=alles]'); await p.click('#bd [data-n="Geräte-Notizen"]'); A.match(await p.textContent('#bd .list'), /Sitz 3, Lehne C, Griff eng/); A(await eng()); await shot('liste');
    await p.locator('#bd .list .li').filter({ hasText: 'Sitz 3' }).click(); await p.fill('#bd [data-k=sitz]', '5'); await p.click('#einOk'); A.match(await p.textContent('#bd .list'), /Sitz 5/);
    await p.click('#bd [data-a=einNeu]'); await p.click('#bd [data-pick=latzug], #bd [data-pick]'); await p.fill('#bd [data-k=griff]', 'breit'); await p.click('#einOk'); A.match(await p.textContent('#bd .list'), /Griff breit/); await act('close');

    // Im Plan: dieselben Angaben, danach steht der Editor wieder da
    s = await S(); s.current = null; await set(s); await act('openPlan', { v: plan.id }).catch(() => {}); await p.evaluate(id => { EISEN.UI.planId = id; EISEN.UI.dayIx = 0; EISEN.go('plan'); }, plan.id);
    await act('editItem', { d: 0, i: 0 }); A.match(await p.textContent('#ieb .ein'), /Sitz 5/); await p.click('#ieb .ein'); await p.fill('#bd [data-k=sitz]', '6'); await p.click('#einOk'); A.match(await p.textContent('#ieb .ein'), /Sitz 6/); A(await eng()); await act('close');
    // Beim nächsten Training steht es da, auch nach dem Neuladen
    await p.reload(); await p.waitForSelector('#app main'); await act('startDay', { p: plan.id, d: tag.id }); A.match(await p.textContent('main .ein'), /Sitz 6/);

    // Nichts davon geht mit einem Plan hinaus
    s = await S(); s.current = null; s.exercises.find(e => e.id === 'beinstrecker').ein.sonst = 'GEHEIMX'; await set(s);
    await act('sharePlan', { v: plan.id }); const raus = await p.evaluate(() => { let t = document.body.innerHTML; document.querySelectorAll('textarea,input').forEach(i => { t += i.value; }); return t.replace(/EISEN1:([\w+/=]+)/g, (m, x) => { try { return decodeURIComponent(escape(atob(x))); } catch (e) { return m; } }); }); A.doesNotMatch(raus, /GEHEIMX/); await act('close');

    // Fremde oder kaputte Sicherung
    s = await S(); const e = s.exercises.find(x => x.id === 'beinstrecker');
    e.ein = { sitz: '<img src=x onerror=window.__x=1>', lehne: 5, griff: 'x'.repeat(400), sonst: '"><script>window.__x=1</script>', 'on click': 'x', neues: '7', fuss: '  ' }; await set(s);
    A.deepEqual(Object.keys(await ein('beinstrecker')), ['sitz', 'griff', 'sonst', 'neues']); A.equal((await ein('beinstrecker')).griff.length, 20);
    await act('startDay', { p: plan.id, d: tag.id }); await act('einListe'); await act('close'); await act('einAuf', { v: 'beinstrecker' }); A.equal(await p.evaluate(() => window.__x), undefined); A.equal(await p.locator('main .ein img, #bd .li img').count(), 0); await act('close');
    for (const q of [null, 'x', [1], {}, { sitz: '' }]) { s = await S(); s.current = null; s.exercises.find(x => x.id === 'beinstrecker').ein = q; await set(s); A.equal(await ein('beinstrecker'), undefined); }
    A.deepEqual(errs, []); await c.close(); console.log('ok  ', width);
  }
  await b.close(); console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
