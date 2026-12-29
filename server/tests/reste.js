// Nichts bleibt beim Falschen: Geteiltes an frühere Freunde wird gelöscht, der Wunschname bleibt bei seinem Konto. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const { chromium } = require('./pw');
const B = 'http://localhost:8099/', A = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-eisen/accounts:', N = 'http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents';
const own = { authorization: 'Bearer owner' }, PW = 'langes-passwort';
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FEHLER', n); if (!c) process.exitCode = 1; };
const adm = (fn, b) => fetch(A + fn, { method: 'POST', headers: { 'content-type': 'application/json', ...own }, body: JSON.stringify(b) });
const docs = async col => ((await (await fetch(`${N}/${col}`, { headers: own })).json()).documents || []).map(d => d.name.split('/').pop());
const setDoc = (path, fields) => fetch(`${N}/${path}`, { method: 'PATCH', headers: { 'content-type': 'application/json', ...own }, body: JSON.stringify({ fields }) });
(async () => {
  const br = await chromium.launch(), errs = [];
  const mk = async () => { const c = await br.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage(); await c.route('**/documents/sicher/**', r => r.fulfill({ status: 403, contentType: 'application/json', body: '{}' })); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); await p.goto(B); return p; };
  const ls = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
  const tab = async (p, v) => { if (v === 'tools') await p.click('.tabs .mitte'); await p.click(`[data-a=tab][data-v=${v}]`); };
  const auf = async (p, m) => {
    await tab(p, 'tools'); await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]'); await p.click('[data-v=signup]'); await p.fill('#acMail', m); await p.fill('#acPw', PW); await p.fill('#acPw2', PW); await p.check('#acOk'); await p.click('[type=submit]'); await p.waitForSelector('#acCode');
    return (await ls(p, 'eisen.session')).uid;
  };
  const frei = async (p, uid, x = { approved: true }) => { await adm('update', { localId: uid, emailVerified: true, customAttributes: JSON.stringify(x) }); await tab(p, 'tools'); await p.reload(); };
  const name = async (p, n) => { await p.waitForSelector('main #pfName'); await p.fill('main #pfName', n); await p.click('main [type=submit]'); await p.click('[data-a=suEnd]'); };

  // Geteiltes an frühere Freunde
  const a = await mk(), ids = [];
  for (const n of ['anna', 'bob', 'carl', 'dora']) { const p = n === 'anna' ? a : await mk(), u = await auf(p, n + '@test.de'); await frei(p, u); await name(p, n); ids.push(u); }
  const [ua, ub, uc, ud] = ids, bund = (u, status) => { const users = [ua, u].sort(); return setDoc('friendships/' + users.join('_'), { users: { arrayValue: { values: users.map(stringValue => ({ stringValue })) } }, from: { stringValue: ua }, status: { stringValue: status }, bio: { mapValue: { fields: {} } } }); };
  const paket = (von, an, i) => setDoc(`plans/${von}_${an}_${i}`, { from: { stringValue: von }, to: { stringValue: an }, enc: { stringValue: 'x' } });
  const brief = an => setDoc(`chats/${ua}_${an}`, { from: { stringValue: ua }, to: { stringValue: an }, enc: { stringValue: 'x' } });
  await bund(uc, 'accepted'); await bund(ud, 'declined');
  await Promise.all([paket(ua, ub, 9), paket(ua, ub, 0), paket(ua, uc, 0), paket(ua, ud, 9), paket(ub, ua, 0), brief(ub), brief(uc)]);
  await tab(a, 'friends'); await a.waitForSelector('#frName'); await a.waitForTimeout(1200);
  const da = await docs('plans');
  ok('ohne Freundschaft wird das eigene Geteilte gelöscht', !da.some(x => x.startsWith(`${ua}_${ub}_`)));
  ok('abgelehnte Anfrage: auch', !da.some(x => x.startsWith(`${ua}_${ud}_`)));
  ok('an bestätigte Freunde Geschicktes bleibt', da.includes(`${ua}_${uc}_0`));
  ok('fremde Pakete bleiben unberührt', da.includes(`${ub}_${ua}_0`));

  const dc = await docs('chats'); ok('Nachrichten ebenso: nur an bestätigte Freunde bleiben sie', !dc.includes(`${ua}_${ub}`) && dc.includes(`${ua}_${uc}`));

  // Wunschname
  const h = await mk(), ue = await auf(h, 'emil@test.de'); await frei(h, ue, {});
  await tab(h, 'tools'); await h.click('main [data-a=sub][data-v=settings]');await h.click('main [data-a=sub][data-v=account]'); await h.waitForSelector('#inMsg'); await h.fill('#pfName', 'emil_geheim'); await h.fill('#inMsg', 'Hallo'); await h.click('main [type=submit]'); await h.waitForSelector('#inMsg', { state: 'detached' });
  const w = await ls(h, 'eisen.wish'); ok('Wunschname ist an das Konto gebunden', w && w.uid === ue && w.name === 'emil_geheim');
  // Die Anmeldung ist weg, jemand anderes legt auf demselben Gerät ein Konto an.
  await h.evaluate(() => localStorage.removeItem('eisen.session')); await h.reload();
  const uf = await auf(h, 'fritz@test.de'); await frei(h, uf); await h.waitForSelector('main #pfName');
  ok('das nächste Konto bekommt ihn nicht', await h.inputValue('main #pfName') === '' && !(await docs('usernames')).includes('emil_geheim'));
  // Stand vor dieser Fassung: nur der Name, ohne Konto
  const g = await mk(), ug = await auf(g, 'gina@test.de'); await g.evaluate(() => localStorage.setItem('eisen.wish', '"gina"')); await frei(g, ug);
  await g.waitForFunction(() => (JSON.parse(localStorage.getItem('eisen.me') || 'null') || {}).username === 'gina'); ok('früher eingegebener Wunschname gilt weiter', true);
  ok('keine Fehler in der App', !errs.length); if (errs.length) console.log(errs); await br.close();
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
