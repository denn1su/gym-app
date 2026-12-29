// Trainings gehören zum Konto: Übernahme alter Daten, Nachfrage, Abmelden, Löschen. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const { chromium } = require('./pw');
const B = 'http://localhost:8099/', A = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-eisen/accounts:', N = 'http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents';
const own = { authorization: 'Bearer owner' }, PW = 'langes-passwort';
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FEHLER', n); if (!c) process.exitCode = 1; };
const adm = async (fn, b) => (await fetch(A + fn, { method: 'POST', headers: { 'content-type': 'application/json', ...own }, body: JSON.stringify(b) })).json();
const slots = async () => JSON.stringify(((await (await fetch(N + '/plans', { headers: own })).json()).documents || []).map(d => [d.name, d.fields.enc.stringValue]));
(async () => {
  const br = await chromium.launch(), errs = [];
  const mk = async () => {
    const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' }), p = await c.newPage();
    // Die Frage nach der Sicherung prüft sicherung.js.
    await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));
    // Die Einrichtung nach dem Login prüft einrichtung.js, hier fragt sie nur nach dem Benutzernamen.
    await p.addInitScript(() => { const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k !== 'eisen.einrichtung') f.call(this, k, v); }; });
    p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); await p.goto(B); return p;
  };
  const shot = async (p, n) => { if (process.env.SHOTS) { await p.waitForTimeout(2200); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); } };
  const ls = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
  const uid = async p => (await ls(p, 'eisen.session') || {}).uid;
  const v1 = (p, u) => ls(p, 'eisen.v1' + (u ? ':' + u : ''));
  const n = async (p, u) => { const s = await v1(p, u); return s ? s.workouts.map(w => w.id).join() : ''; };
  const zeigt = p => p.evaluate(() => JSON.parse(window.__eisenExport()).workouts.map(w => w.id).join());
  const tab = async (p, v) => { if (v === 'tools') await p.click('.tabs .mitte'); await p.click(`[data-a=tab][data-v=${v}]`); };
  const konto = async p => { await p.evaluate(() => window.EISEN.go('home')); await tab(p, 'tools'); await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]'); };
  const seed = (ids, x = {}) => ({ v: 1, updatedAt: 1, settings: { name: 'Alt', rest: 90 }, exercises: [{ id: 'c_1', name: 'Mein Rudern', muscle: 'Rücken', custom: true }], body: [{ t: 1e12, w: 80 }], me: { h: 180 }, plans: [{ id: 'p', name: 'Alter Plan', days: [] }], activePlanId: 'p', workouts: ids.map((id, i) => ({ id, name: 'Training ' + id, start: Date.now() - (i + 1) * 864e5, end: Date.now() - (i + 1) * 864e5 + 36e5, prs: [], entries: [{ id: 'e' + id, exId: 'bank', sets: [{ type: 'N', w: 80, r: 8, done: true }] }] })), ...x });
  // Schreibt Speicher und lädt neu. Das Speichern beim Verlassen der Seite wird dabei unterdrückt.
  const setze = async (p, o) => { await p.evaluate(o => { for (const [k, v] of Object.entries(o)) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); Storage.prototype.setItem = () => {}; }, o); await p.reload(); };
  const reg = async (p, m, name) => {
    await konto(p); if (await uid(p)) { await p.click('[data-a=koOpen]'); await p.click('[data-a=koNeu]'); }
    await p.click('[data-v=signup]'); await p.fill('#acMail', m); await p.fill('#acPw', PW); await p.fill('#acPw2', PW); await p.check('#acOk'); await p.click('[type=submit]'); await p.waitForSelector('#acCode');
    return async frage => {
      await adm('update', { localId: await uid(p), emailVerified: true, customAttributes: '{"approved":true}' });
      await tab(p, 'tools'); await p.reload(); if (frage) { await p.waitForSelector('.sheet [data-a=zuTo]'); return uid(p); }
      await p.waitForSelector('[data-form=setup] #pfName'); await p.fill('#pfName', name); await p.click('[type=submit]'); await p.click('[data-a=suEnd]'); await konto(p); await p.waitForSelector('text=Angemeldet als'); return uid(p);
    };
  };
  const login = async (p, m) => { await konto(p); await p.fill('#acMail', m); await p.fill('#acPw', PW); await p.click('[type=submit]'); await p.waitForSelector('text=Angemeldet als'); };
  const wechsel = async (p, name) => { await p.evaluate(() => window.EISEN.go('home')); await tab(p, 'tools'); await p.click('main [data-a=sub][data-v=settings]'); await p.click('main [data-a=koOpen]'); await p.click(`.sheet [data-a=koTo]:has-text("${name}")`); await p.waitForSelector(`.toast:has-text("Angemeldet als ${name}")`); };

  await Promise.all([(async () => {
    const a = await mk(), b = await mk();
    await setze(a, { 'eisen.v1': seed(['w1', 'w2']) });
    ok('ohne Konto bleibt alles wie bisher', await zeigt(a) === 'w1,w2' && await ls(a, 'eisen.daten') === null);
    const [fa, fb] = [await reg(a, 'anna@test.de', 'anna'), await reg(b, 'bob@test.de', 'bob')];
    ok('vor der Zulassung gehören die Trainings noch zu keinem Konto', await n(a) === 'w1,w2' && await zeigt(a) === 'w1,w2');
    const ua = await fa(); await fb();
    ok('einziges Konto übernimmt von selbst', await n(a, ua) === 'w2,w1' || await n(a, ua) === 'w1,w2'); ok('danach liegt nichts mehr ohne Konto', await v1(a) === null && await a.locator('#bd').count() === 0);
    // anna gibt bob ihre Trainings frei
    await tab(a, 'friends'); await a.fill('#frName', 'bob'); await a.click('[type=submit]'); await a.waitForSelector('text=Wartet auf Antwort');
    await tab(b, 'friends'); await b.click('[data-a=frAns][data-y="1"]'); await b.waitForSelector('[data-a=frOpen]');
    await tab(a, 'tools'); await a.click('main [data-a=sub][data-v=settings]'); await a.click('main [data-a=shOpen]'); await a.click('[data-a=shTog][data-v=train]'); await a.waitForSelector('.toast:has-text("Gespeichert")');
    const uc = await (await reg(a, 'chef@test.de', 'chef'))();
    ok('zweites Konto startet leer', await zeigt(a) === '' && (await n(a, ua)).length === 5);
    // Stand vor dem Update: alles unter eisen.v1, das zweite Konto ist gerade aktiv, ein Training läuft
    const lauf = { id: 'l', name: 'Läuft', start: Date.now() - 6e5, entries: [{ id: 'x', exId: 'bank', rest: 90, repMin: 5, repMax: 8, sets: [{ type: 'N', w: 90, r: 5, done: true }, { type: 'N', w: 90, r: null, done: false }] }] };
    const alt = { 'eisen.v1': seed(['w1', 'w2', 'w3'], { current: lauf }), 'eisen.daten': null, ['eisen.v1:' + ua]: null, ['eisen.v1:' + uc]: null };
    const vorher = await slots(); await setze(a, alt); await a.waitForSelector('.sheet [data-a=zuTo]');
    ok('zwei Konten: die App fragt und verschiebt nichts', await a.locator('.sheet [data-a=zuTo]').count() === 2 && await n(a) === 'w1,w2,w3' && await zeigt(a) === ''); await shot(a, 'zuordnen');
    await a.click('.sh-h .ib'); await tab(a, 'home'); ok('nach dem Schließen steht die Frage auf der Startseite', /3 Trainings und 1 Plan ohne Konto/.test(await a.textContent('main'))); await shot(a, 'zuordnen-start');
    // Auch im richtigen Konto wird vor der Antwort nichts Leeres an Freunde geschickt
    await wechsel(a, 'anna'); await a.waitForSelector('.sheet [data-a=zuTo]'); await a.waitForTimeout(1500); ok('Freunde behalten solange den alten Stand', await slots() === vorher);
    await a.click('.sh-h .ib'); await wechsel(a, 'chef'); await a.waitForSelector('.sheet [data-a=zuTo]');
    // Speicher voll
    await a.evaluate(() => { const f = Storage.prototype.setItem; window.zurueck = () => { Storage.prototype.setItem = f; }; Storage.prototype.setItem = function (k, v) { if (k.startsWith('eisen.v1:')) throw new Error('voll'); f.call(this, k, v); }; });
    await a.click('.sheet [data-a=zuTo]:has-text("anna")'); await a.waitForSelector('.toast:has-text("nichts verändert")'); ok('voller Speicher: nichts geht verloren', await n(a) === 'w1,w2,w3');
    await a.evaluate(() => window.zurueck()); await tab(a, 'home'); await a.click('[data-a=zuFrag]'); await a.click('.sheet [data-a=zuTo]:has-text("anna")'); await a.waitForSelector('.toast:has-text("anna")');
    ok('Zuordnung zum anderen Konto', await n(a, ua) === 'w1,w2,w3' && await v1(a) === null && await zeigt(a) === '' && !(await a.locator('[data-a=zuFrag]').count()));
    await shot(a, 'admin-leer');
    await wechsel(a, 'anna'); const s = await v1(a, ua); ok('alles ist dort: Trainings, Plan, Übung, Gewicht, laufendes Training', await zeigt(a) === 'w1,w2,w3' && s.plans.length === 1 && s.exercises.some(e => e.id === 'c_1') && s.body.length === 1 && s.me.h === 180 && s.current.id === 'l');
    for (let i = 0; i < 40 && await slots() === vorher; i++) await a.waitForTimeout(150); ok('danach bekommen Freunde den neuen Stand', await slots() !== vorher);
    // Zusammenführen, wenn das Konto schon eigene Daten hat. Zwei laufende Trainings.
    await setze(a, { 'eisen.v1': seed(['w3', 'w4'], { current: { ...lauf, id: 'l2' }, me: { h: 170, sex: 'm' } }) }); await a.waitForSelector('.sheet [data-a=zuTo]'); await a.click('.sheet [data-a=zuTo]:has-text("anna")'); await a.waitForSelector('.toast:has-text("anna")');
    const m = await v1(a, ua); ok('Zusammenführen ohne Verlust und ohne Doppelte', m.workouts.map(w => w.id).sort().join() === 'l2,w1,w2,w3,w4' && m.current.id === 'l' && m.me.h === 180 && m.me.sex === 'm' && m.workouts.find(w => w.id === 'l2').entries[0].sets.length === 1);
    // Zweiter Tab
    const a2 = await a.context().newPage(); a2.setDefaultTimeout(9000); await a2.goto(B); await wechsel(a, 'chef'); await a2.waitForFunction(() => !JSON.parse(window.__eisenExport()).workouts.length); await a2.evaluate(() => window.__eisenSave());
    ok('zweiter Tab wechselt mit und überschreibt nichts', (await v1(a, ua)).workouts.length === 5); await a2.close(); await wechsel(a, 'anna');
    // Abmelden und wieder anmelden
    await konto(a); await a.click('[data-a=acOut]'); await a.waitForSelector('.toast:has-text("Abgemeldet")'); ok('abgemeldet: keine Trainings zu sehen, aber gespeichert', await zeigt(a) === '' && (await v1(a, ua)).workouts.length === 5);
    await a.click(`[data-a=koTo]:has-text("chef")`); await a.waitForSelector('.toast:has-text("Angemeldet als chef")'); ok('das andere Konto sieht sie nicht', await zeigt(a) === '');
    await konto(a); await a.click('[data-a=koOpen]'); await a.click('[data-a=koNeu]'); await a.fill('#acMail', 'anna@test.de'); await a.fill('#acPw', PW); await a.click('[type=submit]'); await a.waitForFunction(() => JSON.parse(window.__eisenExport()).workouts.length); ok('nach dem Anmelden sind sie wieder da', (await zeigt(a)).split(',').length === 5);
    // Ohne Konto lassen
    await setze(a, { 'eisen.v1': seed(['z']) }); await a.click('.sheet [data-a=zuFrei]'); await a.reload(); await a.waitForTimeout(400); ok('„Keinem Konto zuordnen“ fragt nicht noch einmal und behält alles', !(await a.locator('#bd').count()) && await n(a) === 'z');
    await a.evaluate(() => window.EISEN.go('settings')); await a.click('main [data-a=koOpen]'); await a.click('[data-a=zuFrag]'); ok('lässt sich später nachholen', await a.locator('.sheet [data-a=zuTo]').count() === 2); await a.click('.sheet [data-a=zuTo]:has-text("anna")'); await a.waitForSelector('.toast:has-text("anna")');
    // Konto löschen
    await konto(a); await a.evaluate(() => { const u = JSON.parse(localStorage.getItem('eisen.session')).uid; localStorage.setItem('eisen.zurueckgezogen', JSON.stringify({ [u]: ['x'], andere: ['y'] })); }); await a.click('[data-a=acDel]'); await a.fill('#delPw', PW); await a.click('.sheet [type=submit]'); await a.waitForSelector('text=Konto gelöscht'); ok('Konto gelöscht: zurückgezogene Anfragen sind weg', await a.evaluate(() => localStorage.getItem('eisen.zurueckgezogen')) === '{"andere":["y"]}'); ok('Konto gelöscht: Trainings bleiben ohne Konto', (await zeigt(a)).split(',').length === 6 && await v1(a, ua) === null && !await ls(a, 'eisen.daten'));
  })(), (async () => {
    // Anmeldung abgelaufen: Trainings bleiben sichtbar. Konto vom Betreiber gelöscht: Sie gehören danach zu keinem Konto.
    const c = await mk(); await setze(c, { 'eisen.v1': seed(['w1']) }); const u = await (await reg(c, 'cora@test.de', 'cora'))();
    await c.route('**/token?key=*', r => r.fulfill({ status: 400, contentType: 'application/json', body: '{"error":{"message":"TOKEN_EXPIRED"}}' })); const s = await ls(c, 'eisen.session'); await setze(c, { 'eisen.session': { ...s, exp: 0 } });
    await tab(c, 'friends'); await c.waitForFunction(() => !localStorage.getItem('eisen.session')); await c.reload(); ok('abgelaufene Anmeldung versteckt keine Trainings', await zeigt(c) === 'w1' && await n(c, u) === 'w1');
    await c.unroute('**/token?key=*'); await login(c, 'cora@test.de'); ok('nach dem Anmelden unverändert', await zeigt(c) === 'w1');
    await adm('delete', { localId: u }); await c.route('**/token?key=*', r => r.fulfill({ status: 400, contentType: 'application/json', body: '{"error":{"message":"USER_NOT_FOUND"}}' })); await setze(c, { 'eisen.session': { ...await ls(c, 'eisen.session'), exp: 0 } }); await tab(c, 'friends'); await c.waitForFunction(() => !localStorage.getItem('eisen.session')); ok('gelöschtes Konto: Trainings bleiben', await zeigt(c) === 'w1' && await n(c) === 'w1');
    await c.unroute('**/token?key=*'); const v = await (await reg(c, 'cora2@test.de', 'cora2'))(); ok('und gehen ins neue Konto', await n(c, v) === 'w1');
    await setze(c, { 'eisen.session': null }); const w = await (await reg(c, 'cora3@test.de', 'cora3'))(true); ok('neues Konto nach abgelaufener Anmeldung: die App fragt und nimmt nichts mit', await n(c) === 'w1' && await n(c, w) === '' && await zeigt(c) === '');
    await c.click('.sheet [data-a=zuTo]'); await c.waitForSelector('main #pfName'); ok('nach dem Tippen gehören sie dem neuen Konto', await n(c, w) === 'w1' && await v1(c, v) === null);
    // Fremdes Handy mit Trainings ohne Konto: Anmelden nimmt sie nicht einfach mit
    const g = await mk(); await setze(g, { 'eisen.v1': seed(['fremd']) }); await g.reload(); await konto(g); await g.fill('#acMail', 'cora3@test.de'); await g.fill('#acPw', PW); await g.click('[type=submit]'); await g.waitForSelector('.sheet [data-a=zuTo]'); await g.click('.sh-h .ib'); await g.reload(); await g.waitForSelector('.sheet [data-a=zuTo]'); ok('Anmelden auf einem fremden Gerät fragt immer', await n(g) === 'fremd' && await zeigt(g) === '');
  })(), (async () => {
    // Das Konto des Betreibers bekommt nie etwas ungefragt, auch nicht in anderer Schreibweise
    const d = await mk(); await d.context().addInitScript(() => { let o; Object.defineProperty(window, 'EISEN_OWNER', { get: () => o, set: v => { o = { ...v, mail: 'chef.app@gmail.com' }; } }); });
    await setze(d, { 'eisen.v1': seed(['w1']) }); await (await reg(d, 'chefapp@gmail.com', 'boss'))(true); await d.waitForSelector('.sheet [data-a=zuTo]'); ok('Betreiberkonto wird gefragt, auch als einziges', await n(d) === 'w1' && await zeigt(d) === '');
  })()]);
  ok('keine Fehler in der App', !errs.length); if (errs.length) console.log(errs); await br.close();
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
