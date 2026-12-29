// Mehrere aktive Pläne: umschalten, auswählen, löschen, Freigabe für Freunde. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch();
  const plan = (id, name, tage) => ({ id, name, days: tage.map((n, i) => ({ id: id + i, name: n, items: [{ id: id + i + 'i', exId: ['bank', 'scott', 'kh_rudern'][i], sets: 3, repMin: 8, repMax: 10, rest: 90, weight: null }] })) });
  const drei = [plan('p', 'Winterplan', ['Push', 'Pull', 'Beine']), plan('q', 'Bauch und <b>Rumpf</b>', ['Core']), plan('r', 'Oberkörper zu Hause', ['Arme', 'Rücken'])];
  for (const width of [320, 390]) {
    const c = await b.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'de-DE' }), p = await c.newPage(), errs = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    const lade = async x => { await p.route(URL, r => r.fulfill({ contentType: 'text/html', body: '' }), { times: 1 }); await p.goto(URL); await p.evaluate(x => localStorage.setItem('eisen.v1', JSON.stringify({ v: 1, updatedAt: 1, workouts: [], ...x })), x); await p.goto(URL); };
    const S = () => p.evaluate(() => JSON.parse(window.__eisenExport())), tab = async v => { if (v === 'tools') await p.click('.tabs .mitte'); await p.click(`[data-a=tab][data-v=${v}]`); }, text = async s => (await p.textContent(s)).replace(/\s+/g, ' ');
    const aktiv = async () => { const s = await S(); return [s.activePlanId, s.plans.filter(x => x.aktiv).map(x => x.id).join('')]; };
    const breit = async n => { A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf ' + n); if (process.env.SHOTS) { await p.waitForTimeout(2300); await p.screenshot({ path: `${process.env.SHOTS}/${n}-${width}.png` }); } };
    // Nach dem Update: derselbe Plan aktiv, an den Daten ändert sich nichts
    await lade({ plans: drei, activePlanId: 'p' });
    A.deepEqual((await S()).plans, drei); await tab('plans'); A.match(await text('main'), /Winterplan.*Nicht aktivBauch und <b>Rumpf<\/b>Oberkörper/); A.equal(await p.locator('.kachel b').count(), 0);
    const um = async v => { await tab('plans'); await p.click(`main [data-a=editPlan][data-v=${v}]`); await p.click('main .toggle'); }; await um('q'); A.deepEqual(await aktiv(), ['p', 'pq']); await p.click('[data-a=back]');
    A.match(await text('main'), /^WinterplanBauch und <b>Rumpf<\/b>Nicht aktivOberkörper/); await breit('plaene');
    // Jetzt trainieren: Tage aus beiden Plänen, der richtige startet
    await tab('home'); await p.click('[data-a=chooseDay]'); A.equal(await p.locator('.sheet [data-a=startDay]').count(), 4); A.match(await text('.sheet'), /WinterplanPush.*Bauch und <b>Rumpf<\/b>C?Core/); A.equal(await p.locator('.sheet h4 b').count(), 0); await breit('auswahl');
    await p.click('.sheet [data-a=startDay][data-p=q]'); A.deepEqual(await S().then(s => [s.current.planId, s.current.dayId]), ['q', 'q0']);
    // Planen: Vorauswahl ist der aktive Plan, nach dem zuletzt trainiert wurde. Aktive stehen vorn.
    await lade({ plans: [drei[2], { ...drei[0], aktiv: 1 }, { ...drei[1], aktiv: 1 }], activePlanId: 'p', workouts: [{ id: 'w', planId: 'q', dayId: 'q0', name: 'Core', start: Date.now() - 864e5, end: Date.now() - 86e6, entries: [] }] });
    await p.click('[data-a=tpNew]'); A.equal(await p.inputValue('#tpP'), 'q'); A.deepEqual(await p.locator('#tpP option').evaluateAll(l => l.map(x => x.value)), ['p', 'q', 'r', '']); await p.click('.sh-h .ib');
    // Freunde sehen alle aktiven, sonst keinen. Zurücknehmen entfernt alle, auch auf einem zweiten Gerät.
    const teil = (has, max = 1e6) => p.evaluate(([has, max]) => { const E = window.EISEN, o = JSON.parse(JSON.stringify(E.trainingPayload(max, new Set(has)))); return { o, l: E.readTraining(o), nur: E.shareOnly(JSON.parse(JSON.stringify(o)), new Set(['train'])) }; }, [has, max]);
    let t = await teil(['train', 'plan']); A.deepEqual(t.l.p.map(x => x.name), ['Winterplan', 'Bauch und <b>Rumpf</b>']); A.equal(t.l.p[1].days[0].items[0].name, t.l.p[0].days[0].items[0].name); A.doesNotMatch(JSON.stringify(t.o), /zu Hause/); A.doesNotMatch(JSON.stringify(t.nur), /Winterplan|Rumpf|Bankdr/);
    A.equal((await teil(['train'])).o.p, undefined); A.equal((await teil(['plan'], 10)).l.p.length, 1);
    // Manipulierte weitere Pläne und das Format älterer Fassungen
    const boese = '"><img src=x onerror=window.__pwn=1>';
    A.equal(await p.evaluate(b => { const E = window.EISEN, r = E.readTraining({ v: 1, x: ['A'], p: ['P', [['T', [[0, 3, 8, 10]]]], [[b, [[b, [[b, b, b, b], [{}, 1, 1, 1], 5]], 7]], 'x', null, ...Array(50).fill([b, b])]] }), d = document.createElement('div'); d.innerHTML = E.freundTraining(r, 0); return [r.p.length, d.querySelectorAll('img').length, window.__pwn || 0].join(); }, boese), '8,0,0');
    A.equal(await p.evaluate(() => window.EISEN.readTraining({ v: 1, x: ['A'], p: ['P', [['T', [[0, 3, 8, 10]]]]] }).p[0].days[0].items[0].name), 'A');
    // Abschalten geht bis auf den letzten, auch im Plan selbst
    await tab('plans'); await p.click('main [data-a=editPlan][data-v=p]'); await p.click('[data-a=planMenu]'); await p.click('.sheet [data-a=deactivate]'); A.deepEqual(await aktiv(), ['q', '']); A.equal(await p.locator('.sheet').count(), 0);
    await p.click('[data-a=back]'); await p.click('main [data-a=editPlan][data-v=q]'); await p.click('[data-a=deactivate]'); A.deepEqual(await aktiv(), ['q', '']); A.match(await text('.toast'), /bleibt immer aktiv/); await breit('plan');
    await um('r'); A.deepEqual(await aktiv(), ['q', 'rq']);
    // Kopie ist nicht aktiv, Löschen lässt den anderen aktiv
    const menu = async v => { await tab('plans'); await p.click(`main [data-a=editPlan][data-v=${v}]`); await p.click('[data-a=planMenu]'); };
    await menu('q'); await p.click('.sheet [data-a=dupPlan]'); A.deepEqual(await aktiv(), ['q', 'rq']);
    await menu('q'); await p.click('.sheet [data-a=delPlan]'); await p.click('#askOk', { delay: 1200 }); A.equal((await aktiv())[0], 'r'); A.equal(await p.textContent('h1'), 'Pläne');
    // Eine Vorlage kommt dazu, statt den bisherigen abzulösen
    await tab('plans'); await p.click('main [data-a=useTpl][data-v="0"]'); await tab('plans'); A.equal(await p.locator('.kachel:not(.aus)').count(), 2);
    // Neuer Plan: Icon folgt dem Namen, Farbe und Icon wählbar, „Tag 1“ steht nirgends
    await p.click('[data-a=addMenu]'); await p.click('.sheet [data-a=newPlan]'); await p.click('#pfOk'); A.equal(await p.locator('#pfOk').count(), 1);
    const an = async s => p.locator(s + ' [aria-pressed=true]').getAttribute('data-i');
    await p.fill('#pfN', 'Rücken'); A.equal(await an('#pfI'), 'ruecken'); await p.click('#pfF [data-i="2"]'); A.equal(await an('#pfF'), '2'); await breit('neu'); await p.click('#pfOk');
    let n = (await S()).plans.pop(); A.deepEqual([n.name, n.ton, n.icon], ['Rücken', 2, undefined]); A.doesNotMatch(await text('main'), /Tag 1/); A.equal(await p.locator('[data-a=dayTab]').count(), 0); await breit('eintag');
    await p.click('main [data-a=renamePlan]'); await p.click('#pfI [data-i=blitz]'); await p.fill('#pfN', 'Arme'); A.equal(await an('#pfI'), 'blitz'); await p.click('#pfOk'); n = (await S()).plans.pop(); A.deepEqual([n.name, n.ton, n.icon, n.days[0].name], ['Arme', 2, 'blitz', 'Tag 1']);
    await p.click('[data-a=back]'); A.doesNotMatch(await text('main'), /Tag 1/); A.match(await p.locator('.kachel', { hasText: 'Arme' }).getAttribute('style'), /#1C7544/);
    // Als Code geteilt: Format wie bisher
    A.deepEqual(await p.evaluate(id => Object.keys(window.EISEN.planPayload(id)), n.id), ['n', 'd', 'x']);
    // Zweiter Tag: dann gibt es wieder eine Auswahl
    await p.click(`main [data-a=editPlan][data-v="${n.id}"]`); await p.click('main [data-a=addDay]'); await p.fill('#inp', 'Arme schwer'); await p.click('#inpOk'); A.equal(await p.locator('[data-a=dayTab]').count(), 2);
    // Farbe und Icon aus einer manipulierten Sicherung
    const x = '"><img src=x onerror=window.__pwn=1>'; await lade({ activePlanId: 'p', plans: [{ ...drei[0], ton: x, icon: x }, { ...drei[1], ton: 99, icon: 'constructor' }, { ...drei[2], ton: -1, icon: { a: 1 } }] });
    await tab('plans'); A.equal(await p.locator('.kachel').count(), 3); A.equal(await p.locator('.kachel path').count() >= 3, true); A.equal(await p.locator('.kachel img').count(), 0); A.equal(await p.evaluate(() => window.__pwn), undefined);
    A.deepEqual(errs, []); await c.close();
  }
  console.log('ok   mehrere aktive Pläne'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
