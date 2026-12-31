// Freunde-Seite: Kacheln, Anfragen, Suche und leere Seite auf allen Handybreiten. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert'), fs = require('fs');
const URL = process.env.APP || 'http://localhost:8098/';
(async () => {
  const b = await chromium.launch(), D = 864e5, JETZT = new Date('2026-12-23T17:00:00+01:00').getTime(), boese = '<img src=x onerror=window.__x=1>"\'';
  await Promise.all([320, 390, 430, 768].map(async width => {
    const c = await b.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: process.env.SHOTS ? 2 : 1, serviceWorkers: 'block', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    const p = await c.newPage(), errs = [];
    p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(JETZT);
    // Ein Konto ohne Server: Der Stand kommt aus dem Test, jede Anfrage ins Internet schlägt fehl.
    await c.route(u => !u.href.startsWith(URL), r => r.abort());
    await p.route(URL, async r => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace(/\nconst X = \{ step/, '\nconst X = window.__X = { step') }); });
    await p.goto(URL); const leer = await p.evaluate(() => JSON.parse(window.__eisenExport()));
    await p.evaluate(([leer, t]) => {
      localStorage.setItem('eisen.session', JSON.stringify({ uid: 'ich', email: 'a@b.de', at: 'x', rt: 'x', exp: 9e15, key: 'A'.repeat(43) + '=' })); localStorage.setItem('eisen.me', '{"username":"dennis"}');
      localStorage.setItem('eisen.v1:ich', JSON.stringify({ ...leer, updatedAt: t, planned: [{ id: 'x', t: t + 2 * 864e5 + 36e5, min: 60, name: 'Push', mit: ['lena'], ja: ['lena'] }] }));
    }, [leer, JETZT]);
    await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => EISEN.daten.oeffne('ich'));
    const foto = process.env.BILD ? fs.readFileSync(process.env.BILD).toString('base64') : await p.evaluate(() => { const k = document.createElement('canvas'); k.width = k.height = 200; const x = k.getContext('2d'); x.fillStyle = '#bbb'; x.fillRect(0, 0, 200, 200); return k.toDataURL('image/jpeg').split(',')[1]; });
    const f = (id, x = {}) => ({ id, username: id, status: 'accepted', bio: '', pic: '', big: '', tr: null, pub: 'p', neu: false, key: {}, cin: { u: '', l: [], d: [], e: [] }, cout: { u: '', l: [], d: [], e: [] }, ...x });
    const tr = (...tage) => ({ i: {}, w: tage.map(n => ({ start: JETZT - n * D - 36e5, end: JETZT - n * D, name: 'Push', entries: [] })) }), msg = (t, i = 'aaaaaaaa') => ({ i, t, k: 'text', x: 'hi' });
    const zeige = async (friends, x = {}, name = '') => {
      await p.evaluate(([friends, x]) => { const X = window.__X; Object.assign(X, { state: 'ok', prof: { shares: [] }, pub: { username: 'dennis' }, chat: true, err: '', inbox: x.inbox || [], fr: { friends, incoming: x.incoming || [], outgoing: x.outgoing || [] } }); EISEN.go('friends'); }, [friends, x]);
      A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf ' + name);
      if (process.env.SHOTS) { await p.waitForTimeout(600); await p.screenshot({ path: `${process.env.SHOTS}/${name}-${width}.png`, fullPage: true }); }
      return (await p.textContent('main')).replace(/\s+/g, ' ');
    };
    const lang = 'mmmmmmmmmmmmmmmmmmmm', on = { u: new Date(JETZT - 6e4).toISOString(), o: 1, d: [], e: [] };
    let t = await zeige([f('max', { pic: foto, big: foto, tr: { ...tr(3, 2, 0), i: { level: 127 } }, cin: { ...on, l: [msg(JETZT - 6e4), msg(JETZT - 5e4, 'bbbbbbbb')] } }), f('lena', { tr: { ...tr(1), i: { level: 8 } } }), f('tom_mit_foto', { pic: foto, tr: { ...tr(2, 1.9), i: { level: 45 } } }), f(lang, { tr: tr(20), pic: foto, big: foto }), f('neuling')], {}, 'kacheln');
    // Wer zuletzt geschrieben hat, steht vorn und ist bei ungerader Zahl breit
    A.deepEqual(await p.locator('.fk .d').allTextContents(), ['max', 'lena', 'tom_mit_foto', lang, 'neuling']);
    A.match(t, /Heute trainiert/); A.match(t, /Zusammen Fr, 18:00/); A.match(t, /2× diese Woche/); A.match(t, /Zuletzt 3\. Dez/); A.match(t, /Befreundet/);
    const mass = await p.evaluate(() => [...document.querySelectorAll('.fk')].map(k => { const d = k.querySelector('.d'), q = k.getBoundingClientRect(), s = d.firstChild, r = document.createRange(); r.selectNodeContents(d); const z = r.getBoundingClientRect(), c = k.querySelector('.zuchat').getBoundingClientRect(); const m = k.querySelector('small'); return { b: Math.round(q.width), ganz: m.scrollHeight <= m.clientHeight + 1, ok: z.right <= q.right - 8 && r.getClientRects().length === 1, chat: c.height >= 44 && c.width === q.width }; }));
    A(mass.every(m => m.ok), 'Name passt nicht in eine Zeile: ' + JSON.stringify(mass)); A(mass.every(m => m.chat)); A(mass.every(m => m.ganz), 'Zeile abgeschnitten: ' + JSON.stringify(mass)); A(mass[0].b > mass[1].b * 1.9); A.equal(mass[1].b, mass[4].b);
    A.equal(await p.locator('.fk .med').count(), 3, 'Medaille nur mit freigegebenem Level');
    A.equal(await p.locator('.fk .on').count(), 1); A.equal(await p.locator('.fk .hg').count(), 1, 'nur das kleine Bild bleibt klein'); A.equal(await p.locator('.fk .zuchat.neu').count(), 1); A.equal(await p.textContent('.fk .nz'), '2');
    // Suche: ganz oben, der Knopf kommt erst mit der Eingabe
    A(await p.evaluate(() => document.querySelector('main').firstElementChild.matches('form[data-form=add]'))); A(!await p.isVisible('main [type=submit]')); await p.fill('#frName', 'bob'); A(await p.isVisible('main [type=submit]')); await p.fill('#frName', '');
    // Ein Tipp öffnet den Chat, ein Tipp das Profil
    await p.click('[data-a=chOpen][data-v=max]'); A.equal(await p.locator('#chTx').count(), 1); await p.click('[data-a=back]'); await p.click('[data-a=frOpen][data-v=lena]'); A.equal(await p.locator('[data-a=frDel]').count(), 1);
    // Seite eines Freundes: Chat und Planen oben, dann Geplantes, Kalender, Rekorde und Pläne als Kacheln
    const satz = q => [q, 10], alles = { v: 1, x: ['Bankdrücken (Langhantel)', 'Kniebeuge'], i: { level: 127, kilo: { st: [3, 2, 1, 2, 0, 3], f: 'gold', k: ['cap.rot'] }, age: 29, h: 182, kg: 82.5, goal: 'kraft' },
      w: [0, 2, 4, 7, 9, 15, 20].map(n => [Math.round((JETZT - n * D - 36e5) / 6e4), 62, n % 4 ? 'Beine' : 'Push', '', [[n % 4 ? 1 : 0, [['N', ...satz(90 - n)], ['N', ...satz(85 - n)]]]]]).concat([[Math.round((JETZT - 2 * D - 8 * 36e5) / 6e4), 20, 'Frühsport', '', [[0, [['N', 20, 10]]]]]]),
      e: [58, 21, 9, [['Bankdrücken (Langhantel)', '100 kg'], ['Kniebeuge', '140 kg'], ['Klimmzüge mit Zusatzgewicht', '12 Wdh.'], ['Kreuzheben', '162,5 kg'], ['Schulterdrücken', '60 kg'], ['Rudern', '80 kg']].map(([n, t], i) => [n, t, Math.round((JETZT - i * 5 * D) / 6e4)])],
      t: [1, 3, 5, 6, 12].map(n => [Math.round((JETZT + n * D) / 6e4), 60, n % 2 ? 'Push' : 'Beine', n % 3, n % 2 ? 'brust' : 'beine']),
      p: ['Push', [['Tag A', [[0, 4, 6, 8], [1, 3, 8, 12]]], ['Tag B', []]], [['Beine und Po', [['Unten', [['Kniebeuge', 3, 8, 10]]]]]]] };
    const profil = async (x, name, o) => { await p.evaluate(([x, o]) => { const X = window.__X; X.fr = { friends: [{ ...x, tr: o ? EISEN.readTraining(o) : null }], incoming: [], outgoing: [] }; EISEN.A.frOpen({ v: x.id }); scrollTo(0, 0); }, [x, o]);
      A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Überlauf ' + name); if (process.env.SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.SHOTS}/${name}-${width}.png`, fullPage: true }); } return (await p.textContent('main')).replace(/\s+/g, ' '); };
    t = await profil(f('lena', { pic: foto, big: foto, bio: 'Montag ist Brusttag' }), 'profil', alles);
    A.match(t, /Chat.*Planen.*Geplant/); A.deepEqual(await p.locator('main h2.lbl').allTextContents(), ['Ferrito', 'Geplant', 'Dezember', 'Rekorde21 insgesamt', 'Aktuelle Pläne']);
    A.equal(await p.locator('.rk2').count(), 4); A.equal(await p.locator('main .kachel').count(), 2); A.equal(await p.locator('main .li[data-a=frTr]').count(), 1, 'zweites Training am selben Tag');
    await p.click('[data-a=frRek]'); A.equal(await p.locator('.sheet .pz').count(), 6); await p.click('.sh-h .ib'); await p.click('[data-a=frPlan][data-v="0"]'); A.match(await p.textContent('.sheet'), /Tag A.*Bankdrücken.*4 × 6.*Tag B.*Noch leer/); await p.click('.sh-h .ib');
    await p.click('main [data-a=tpNew]'); await p.waitForSelector('#tpT'); A.equal(await p.locator('#tpB .chip.on').textContent(), 'lena', 'Freund ist beim Planen schon gewählt'); await p.click('.sh-h .ib');
    await profil(f('lena'), 'profil-leer');
    const x = boese.repeat(2); await profil(f('f', { username: boese, bio: boese }), 'profil-fremd', { v: 1, x: [x], i: {}, e: [1, 1, 1, [[x, x, JETZT / 6e4], [x, x, JETZT / 6e4]]], p: [x, [[x, [[0, 1, 1, 1]]]]] });
    await p.click('[data-a=frPlan]'); A.equal(await p.evaluate(() => [window.__x, document.querySelectorAll('main img[src=x], .sheet img[src=x]').length].join()), ',0'); await p.click('.sh-h .ib');
    // Wartendes steht über den Freunden, mit beschrifteten Knöpfen
    const termin = { id: 'e1', von: 'max', from: 'max', name: 'Rücken', payload: { k: 'termin', i: 'abcdefgh' }, termin: { t: JETZT + D, name: 'Rücken' } };
    t = await zeige([f('max', { pic: foto, big: foto }), f('lena', { neu: true, key: null })], { inbox: [termin, { id: 'e2', von: 'max', from: 'max', name: 'Winterplan', payload: { k: 'plan' }, termin: null }], incoming: [f('carl')], outgoing: [f('paul', { status: 'pending', mine: true })] }, 'wartend');
    A.match(t, /carl möchte mit dir befreundet sein.*Ablehnen.*Annehmen.*max lädt dich zum Training ein.*Rücken.*Bin dabei.*max schickt dir einen Plan.*Winterplan.*Übernehmen.*Neuer Schlüssel.*Prüfen.*Angefragt.*paul.*Wartet auf Antwort/);
    A.equal(await p.locator('[data-a=frPin]').count(), 1); A.equal(await p.locator('[data-a=chOpen]').count(), 1);
    // Ein einzelner Freund und eine leere Seite
    await zeige([f('max', { tr: tr(0) })], {}, 'einer');
    t = await zeige([], {}, 'leer'); A.match(t, /Noch keine Freunde.*Du heißt hier dennis/); A.equal(await p.locator('main .kilo').count(), 1);
    // Fremder Text bleibt Text
    await zeige([f('f', { username: boese, bio: boese, pic: '"><b id=x>' })], { inbox: [{ ...termin, id: boese, from: boese, name: boese }], incoming: [f(boese)], outgoing: [f(boese)] }, 'fremd');
    await p.waitForTimeout(100); A.equal(await p.evaluate(() => [window.__x, document.querySelectorAll('main img[src=x], main #x').length].join()), ',0');
    A.deepEqual(errs, []); await c.close(); console.log('ok  ', width);
  }));
  await b.close();
})().catch(e => { console.error('FEHLER', e); process.exit(1); });
