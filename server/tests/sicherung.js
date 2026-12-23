// Verschlüsselte Sicherung im Konto: Zustimmung, zweites Gerät, Zusammenführen, neues Passwort, Wiederherstellungscode. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const { chromium } = require('playwright');
const B = 'http://localhost:8099/', A = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-eisen/accounts:', N = 'http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents';
const own = { authorization: 'Bearer owner' }, PW = 'langes-passwort', PW2 = 'neues-passwort';
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FEHLER', n); if (!c) process.exitCode = 1; };
const adm = async (fn, b) => (await fetch(A + fn, { method: 'POST', headers: { 'content-type': 'application/json', ...own }, body: JSON.stringify(b) })).json();
const doc = async u => { const r = await fetch(N + '/sicher/' + u, { headers: own }); return r.ok ? r.json() : null; };
(async () => {
  const br = await chromium.launch(), errs = [];
  const mk = async voll => { const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' }), p = await c.newPage(); if (!voll) await p.addInitScript(() => { const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k !== 'eisen.einrichtung') f.call(this, k, v); }; }); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); await p.goto(B); return p; };
  const shot = async (p, n) => { if (process.env.SHOTS) { await p.waitForTimeout(2200); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); } };
  const ls = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k), uid = async p => (await ls(p, 'eisen.session') || {}).uid;
  const go = (p, v) => p.evaluate(v => { window.EISEN.closeSheet(true); window.EISEN.go(v); }, v), S = p => p.evaluate(() => JSON.parse(window.__eisenExport()));
  const ids = async p => (await S(p)).workouts.map(w => w.id).sort().join(), m = async p => (await ls(p, 'eisen.sicher') || {})[await uid(p)] || {};
  const bis = async f => { for (let i = 0; i < 50; i++) { if (await f()) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
  // Ändert die offenen Daten so, wie es die App nach einem Neuladen sieht
  const setze = async (p, f, x) => { await p.evaluate(([f, x]) => { const S = JSON.parse(window.__eisenExport()); new Function('S', 'x', f)(S, x); localStorage.setItem('eisen.v1' + (S.konto ? ':' + S.konto : ''), JSON.stringify(S)); Storage.prototype.setItem = () => {}; }, [f, x]); await p.reload(); };
  const T = (id, d) => ({ id, name: 'Training ' + id, start: 1.79e12 + d * 864e5, end: 1.79e12 + d * 864e5 + 36e5, prs: [], entries: [{ id: 'e' + id, exId: 'bank', sets: [{ type: 'N', w: 80, r: 8, done: true }] }] });
  const plus = 'S.workouts.push(...x)', netz = p => p.evaluate(() => { window.dispatchEvent(new Event('online')); });
  // Abgleich anstoßen und warten, bis beide Seiten gleich sind
  const sync = async p => { const v = await m(p); await netz(p); await p.waitForTimeout(900); return v; };
  const login = async (p, pw) => { await go(p, 'account'); await p.fill('#acMail', 'anna@test.de'); await p.fill('#acPw', pw); await p.click('[type=submit]'); await p.waitForFunction(() => localStorage.getItem('eisen.session')); };

  const a = await mk(); await setze(a, plus + ";S.me.h=181;S.me.bday='1990-05-05';S.plans=[{id:'p',name:'Geheimplan',days:[]}];S.eaten=[{id:'s1',d:new Date().toISOString().slice(0,10),m:0,name:'Geheimkuchen',g:100,por:0,kcal:300,ew:5,kh:40,fe:12}]", [T('w1', 1), T('w2', 2), T('w3', 3)]);
  await go(a, 'account'); await a.click('[data-v=signup]'); await a.fill('#acMail', 'anna@test.de'); await a.fill('#acPw', PW); await a.fill('#acPw2', PW); await a.check('#acOk'); await a.click('[type=submit]'); await a.waitForSelector('#acCode');
  const u = await uid(a); await adm('update', { localId: u, emailVerified: true, customAttributes: '{"approved":true}' });
  // Regeln bei Google noch ohne Sicherung
  await a.route('**/documents/sicher/**', r => r.fulfill({ status: 403, contentType: 'application/json', body: '{"error":{"status":"PERMISSION_DENIED","message":"no"}}' }));
  await go(a, 'tools'); await a.reload(); await a.waitForSelector('[data-form=setup] #pfName'); await a.fill('#pfName', 'anna'); await a.click('[data-form=setup] [type=submit]'); await a.click('[data-a=suEnd]');
  await sync(a); await go(a, 'backup'); ok('vor der Einrichtung bei Google: keine Frage, klarer Hinweis', /wird gerade eingerichtet/.test(await a.textContent('main')) && !(await a.locator('#bd').count()));
  await a.unroute('**/documents/sicher/**');
  // Zustimmung
  await go(a, 'home'); await netz(a); await a.waitForSelector('[data-a=siJa]'); await shot(a, 'sichern-frage'); ok('ohne Zustimmung liegt nichts beim Server', !await doc(u));
  await a.click('.sh-h .ib'); await netz(a); await a.waitForTimeout(700); ok('nach dem Schließen fragt sie heute nicht noch einmal', !(await a.locator('#bd').count()) && !await doc(u));
  await go(a, 'backup'); await a.click('[data-a=siEin]'); await a.waitForSelector('#siC'); const code = (await a.textContent('#siC')).trim(); await shot(a, 'sichern-code'); ok('Wiederherstellungscode mit 20 Zeichen', /^([A-HJ-NP-Z2-9]{4}-){4}[A-HJ-NP-Z2-9]{4}$/.test(code));
  await a.click('.sheet [data-a=close].pri'); await shot(a, 'sichern-seite'); const d1 = JSON.stringify(await doc(u)), roh = d1 + [...d1.matchAll(/[A-Za-z0-9+/=]{40,}/g)].map(x => Buffer.from(x[0], 'base64').toString('latin1')).join();
  ok('auf dem Server nur Verschlüsseltes, ohne Code', !/Geheimplan|Geheimkuchen|Training|1990|bank/.test(roh) && !roh.includes(code) && !roh.includes(code.replace(/-/g, '')) && !roh.includes((await m(a)).dk));
  // Zweites Gerät
  const b = await mk(); await login(b, PW); await bis(async () => await ids(b) === 'w1,w2,w3'); const sb = await S(b); ok('neues Handy: alles ist da', await ids(b) === 'w1,w2,w3' && sb.plans.length === 1 && sb.eaten.length === 1 && sb.eaten[0].name === 'Geheimkuchen' && sb.me.h === 181 && sb.me.bday === '1990-05-05'); await go(b, 'home');
  // Mit Einrichtung nach dem Login: Sie fragt nicht nach dem, was aus der Sicherung kommt
  { const g = await mk(true); await login(g, PW); await g.waitForSelector('[data-form=setup]'); const l = (await ls(g, 'eisen.einrichtung')).list; ok('Einrichtung kommt nach dem Zurückholen', await ids(g) === 'w1,w2,w3' && !l.includes('plan') && !l.includes('training')); await g.context().close(); }
  // Beide ändern offline: löschen, hinzufügen, ändern
  for (const p of [a, b]) await p.context().setOffline(true).catch(() => {}); for (const p of [a, b]) await p.context().setOffline(false);
  await setze(a, "S.workouts=S.workouts.filter(w=>w.id!=='w1');S.workouts.push(...x);S.workouts.find(w=>w.id==='w2').name='geändert';S.settings.setMin=7", [T('a1', 4)]);
  await setze(b, plus + ";S.me.h=182", [T('b1', 5)]);
  await sync(b); await sync(a); await sync(b); await sync(a);
  const [x, y] = [await S(a), await S(b)]; ok('beide Geräte gleich: Neues von beiden da, Gelöschtes weg', await ids(a) === 'a1,b1,w2,w3' && await ids(b) === 'a1,b1,w2,w3'); ok('Änderungen von beiden Seiten', [x, y].every(s => s.workouts.find(w => w.id === 'w2').name === 'geändert' && s.settings.setMin === 7 && s.me.h === 182));
  { const v = await doc(u); await sync(a); await sync(b); ok('ohne Änderung wird nichts geschrieben', (await doc(u)).updateTime === v.updateTime); }
  // Während die Sicherung noch lädt, auf „Freunde“ tippen
  { let da; const los = new Promise(r => da = r); await a.route('**/documents/sicher/**', async r => { da(); await new Promise(x => setTimeout(x, 1200)); r.continue().catch(() => {}); }); await a.reload(); await los; await a.click('[data-a=tab][data-v=friends]'); ok('Freunde laden auch, während die Sicherung läuft', await a.waitForSelector('text=Noch keine Freunde').then(() => true, () => false)); await a.unroute('**/documents/sicher/**'); }
  // Laufendes Training
  await setze(a, "S.current={...x,end:undefined}", T('c1', 6)); await sync(a); await go(a, 'home'); await sync(b); ok('laufendes Training kommt mit', (await S(b)).current.id === 'c1');
  await setze(b, "S.workouts.push({...S.current,end:S.current.start+1});S.current=null"); await sync(b); await sync(a); ok('auf dem anderen Gerät beendet', !(await S(a)).current && (await ids(a)).includes('c1'));
  // Speicher auf dem Gerät verloren: Das ist kein Löschen
  await b.evaluate(k => { localStorage.removeItem(k); Storage.prototype.setItem = () => {}; }, 'eisen.v1:' + u); await b.reload(); await bis(async () => (await ids(b)).length > 5); await sync(a); ok('verlorener Speicher löscht nichts', await ids(a) === 'a1,b1,c1,w2,w3' && await ids(b) === 'a1,b1,c1,w2,w3');
  // Neues Passwort. Gerät a kennt den Schlüssel, Gerät c ist neu.
  await b.context().close(); await adm('update', { localId: u, password: 'x'.repeat(12) });
  const neuesPw = await a.evaluate(async ([e, p]) => { const s = crypto.subtle, t = new TextEncoder(), k = await s.importKey('raw', t.encode(p), 'PBKDF2', false, ['deriveBits']), r = await s.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: t.encode('eisen|' + e) }, k, 256), h = await s.importKey('raw', r, 'HKDF', false, ['deriveBits']); return btoa(String.fromCharCode(...new Uint8Array(await s.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: t.encode('eisen login') }, h, 256)))); }, ['anna@test.de', PW2]);
  await adm('update', { localId: u, password: neuesPw });
  const c = await mk(); await login(c, PW2); await bis(async () => c.evaluate(() => window.EISEN.go('home') || true)); await c.reload(); await c.waitForSelector('#siCode'); await shot(c, 'sichern-zurueck'); ok('neues Handy nach neuem Passwort: fragt nach dem Code und überschreibt nichts', await ids(c) === '');
  await c.fill('#siCode', 'AAAA-AAAA-AAAA-AAAA-AAAA'); await c.click('.sheet [type=submit]'); await c.waitForFunction(() => /stimmt nicht/.test(document.querySelector('.sheet #acErr').textContent)); ok('falscher Code', await ids(c) === '');
  await c.fill('#siCode', code.toLowerCase().replace(/-/g, ' ')); await c.click('.sheet [type=submit]'); await bis(async () => await ids(c) === 'a1,b1,c1,w2,w3'); ok('mit Code ist alles wieder da', await ids(c) === 'a1,b1,c1,w2,w3');
  const e = await mk(); await login(e, PW2); await bis(async () => await ids(e) === 'a1,b1,c1,w2,w3'); ok('danach reicht wieder das Passwort', await ids(e) === 'a1,b1,c1,w2,w3');
  // Altes Handy meldet sich mit neuem Passwort an, ohne Code
  await a.evaluate(() => localStorage.removeItem('eisen.session')); await a.reload(); await login(a, PW2); await setze(a, plus, [T('a2', 7)]); await a.waitForTimeout(700); await go(a, 'home'); await sync(a); await go(e, 'home'); await sync(e); await bis(async () => (await ids(e)).includes('a2')); ok('altes Handy macht ohne Code weiter', (await ids(e)).includes('a2'));
  // Anderswo neu angefangen: Gerät a behält seine Trainings
  await go(e, 'home'); await setze(e, 'S.workouts=[]'); await e.evaluate(() => { window.EISEN.A.siNeu(); }); await e.waitForSelector('#askOk'); { const h = await e.locator('#askOk').boundingBox(); await e.mouse.move(h.x + 40, h.y + 20); await e.mouse.down(); await e.waitForTimeout(1300); await e.mouse.up(); } await e.waitForSelector('#siC'); ok('Neu anfangen gibt einen neuen Code', (await e.textContent('#siC')).trim() !== code);
  await sync(a); ok('ein Neuanfang löscht auf anderen Geräten nichts', (await ids(a)) === 'a1,a2,b1,c1,w2,w3');
  // Beschädigte Sicherung
  { const g = await doc(u), v = await ids(a); await fetch(N + '/sicher/' + u + '?updateMask.fieldPaths=enc', { method: 'PATCH', headers: { ...own, 'content-type': 'application/json' }, body: JSON.stringify({ fields: { enc: { stringValue: 'kaputt' } } }) }); await sync(a); ok('beschädigte Sicherung ändert nichts auf dem Gerät', await ids(a) === v); await fetch(N + '/sicher/' + u, { method: 'PATCH', headers: { ...own, 'content-type': 'application/json' }, body: JSON.stringify({ fields: g.fields }) }); await go(a, 'home'); await sync(a); }
  // Alles löschen und ausschalten
  const hold = async p => { await p.waitForSelector('#askOk'); const h = await p.locator('#askOk').boundingBox(); await p.mouse.move(h.x + 40, h.y + 20); await p.mouse.down(); await p.waitForTimeout(1300); await p.mouse.up(); };
  await go(a, 'backup'); await a.click('[data-a=wipe]'); await hold(a); await sync(a); await go(e, 'home'); await sync(e); ok('„Alle Daten löschen“ gilt auch für die Sicherung', await ids(a) === '' && await ids(e) === '');
  await go(a, 'backup'); await a.click('[data-a=siAus]'); await hold(a); await bis(async () => !await doc(u)); ok('Ausschalten löscht die Sicherung', !await doc(u)); await sync(e); await sync(e); ok('und das andere Gerät legt sie nicht wieder an', !await doc(u) && (await m(e)).an === 0);
  // Konto löschen
  await go(a, 'backup'); await a.click('[data-a=siEin]'); await a.waitForSelector('#siC'); await go(a, 'account'); await a.click('[data-a=acDel]'); await a.fill('#delPw', PW2); await a.click('.sheet [type=submit]'); await a.waitForSelector('text=Konto gelöscht'); ok('Konto gelöscht, Sicherung auch', !await doc(u) && !(await ls(a, 'eisen.sicher') || {})[u]);
  ok('keine Fehler in der App', !errs.length); if (errs.length) console.log(errs); await br.close();
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
