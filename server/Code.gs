// EISEN: verschickt Codes und Freigabe-Mails und löscht Konten. Läuft als Google Apps Script
// im Google-Konto der App. Hier stehen keine Geheimnisse, die Rechte kommen vom Konto selbst.
//
// Funktionen ohne "_" am Ende kann jeder Besucher der Freigabe-Seite aufrufen.
// Deshalb enden alle internen Funktionen auf "_".

const PROJECT = 'FIREBASE_PROJEKT_ID';
const API_KEY = 'FIREBASE_API_KEY';
const AUTH = 'https://identitytoolkit.googleapis.com';
const DB = 'https://firestore.googleapis.com';
const CODE_SEC = 600, MAX_TRIES = 5, MAX_CODES = 5, WAIT_DAYS = 7;

// Einmal im Editor ausführen: richtet das tägliche Aufräumen ein und prüft die Verbindung.
// Das Ergebnis steht im Ausführungsprotokoll.
function setup() {
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'cleanup')) {
    ScriptApp.newTrigger('cleanup').timeBased().everyDays(1).atHour(4).create();
  }
  const why = r => 'FEHLER ' + r.code + ' ' + String(r.data.error && r.data.error.message || '').slice(0, 200);
  const auth = http_('GET', AUTH + '/v1/projects/' + PROJECT + '/accounts:batchGet?maxResults=1', null, true);
  console.log('Anmeldung: ' + (auth.code === 200 ? 'OK' : why(auth)));
  const db = http_('GET', DB + '/v1/projects/' + PROJECT + '/databases/(default)', null, true);
  console.log('Datenbank: ' + (db.code === 200 ? 'OK, Standort ' + db.data.locationId : why(db)));
  // Ein erfundenes Token: Ist der Schlüssel richtig, lehnt Google nur das Token ab.
  const key = http_('POST', AUTH + '/v1/accounts:lookup?key=' + API_KEY, { idToken: 'x' });
  console.log('Schlüssel: ' + (/INVALID_ID_TOKEN/.test(JSON.stringify(key.data)) ? 'OK' : why(key)));
}

// ---------- Eingang aus der App ----------

function doPost(e) {
  let r;
  try {
    const q = JSON.parse(e.postData.contents);
    const f = { sendCode: sendCode_, checkCode: checkCode_, request: request_, state: state_, sendReset: sendReset_, checkReset: checkReset_, deleteAccount: deleteAccount_ };
    r = Object.prototype.hasOwnProperty.call(f, q.do) ? f[q.do](q) : { error: 'error' };
  } catch (err) {
    r = { error: err && err.app || 'error' };
    if (!(err && err.app)) console.error(err && err.stack || err);
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function fail_(code) { const e = new Error(code); e.app = code; throw e; }

function sendCode_(q) {
  const u = user_(q);
  if (u.emailVerified) return { ok: true };
  mailCode_('c_' + u.localId, u.email, 'Dein Code für EISEN');
  return { ok: true };
}
function checkCode_(q) {
  const u = user_(q);
  if (!u.emailVerified) {
    useCode_('c_' + u.localId, q.code);
    admin_('accounts:update', { localId: u.localId, emailVerified: true });
  }
  return { ok: true };
}

// Bitte um Freigabe: geht als Mail an das App-Konto. Name und Nachricht liegen bis zur Entscheidung nur hier.
function request_(q) {
  const u = user_(q);
  if (!u.emailVerified) fail_('email_not_confirmed');
  if (approved_(u)) return { ok: true };
  const name = String(q.name || '').toLowerCase(), msg = String(q.msg || '').trim().slice(0, 300);
  if (!/^[a-z0-9_]{3,20}$/.test(name)) fail_('username_invalid');
  if (msg.length < 3) fail_('msg_missing');
  const P = PropertiesService.getScriptProperties();
  locked_(() => {
    if (P.getProperty('u_' + u.localId)) return;
    const token = random_(), h = hash_(token);
    mail_(Session.getEffectiveUser().getEmail(), 'EISEN: ' + name + ' möchte beitreten',
      'E-Mail: ' + u.email + '\nWunschname: ' + name + '\nNachricht: ' + msg +
      '\n\nZulassen oder ablehnen:\n' + ScriptApp.getService().getUrl() + '?a=' + token +
      '\n\nDas Öffnen des Links entscheidet noch nichts. Ohne Antwort wird das Konto nach ' + WAIT_DAYS + ' Tagen gelöscht.' +
      '\nLeite diese Mail nicht weiter: Wer den Link hat, kann entscheiden.');
    P.setProperty('r_' + h, JSON.stringify({ uid: u.localId, email: u.email, name: name, msg: msg }));
    P.setProperty('u_' + u.localId, h);
  });
  return { ok: true };
}
function state_(q) {
  const u = user_(q);
  return { ok: true, waiting: !!PropertiesService.getScriptProperties().getProperty('u_' + u.localId) };
}

// Passwort vergessen. Die Antwort verrät nicht, ob es das Konto gibt.
function sendReset_(q) {
  const u = byEmail_(q.email);
  if (u) { try { mailCode_('p_' + u.localId, u.email, 'EISEN: Code für dein neues Passwort'); } catch (e) { if (e.app !== 'wait') throw e; } }
  return { ok: true };
}
// Gibt nach richtigem Code einen Einmal-Schlüssel zurück. Das neue Passwort geht direkt an Google, nie hierher.
function checkReset_(q) {
  const u = byEmail_(q.email);
  if (!u) fail_('otp_expired');
  useCode_('p_' + u.localId, q.code);
  admin_('accounts:update', { localId: u.localId, emailVerified: true });
  const r = admin_('accounts:sendOobCode', { requestType: 'PASSWORD_RESET', email: u.email, returnOobLink: true });
  return { ok: true, oob: r.oobCode || decodeURIComponent(/[?&]oobCode=([^&]+)/.exec(r.oobLink)[1]) };
}

// Nur mit einer Anmeldung per Passwort in den letzten 5 Minuten.
function deleteAccount_(q) {
  const u = user_(q);
  const c = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(q.token.split('.')[1])).getDataAsString());
  if (!(c.auth_time > Date.now() / 1000 - 300)) fail_('reauth_required');
  erase_(u.localId);
  return { ok: true };
}

// ---------- Freigabe-Seite ----------

function doGet(e) {
  const r = read_(e.parameter.a);
  const t = HtmlService.createTemplate(
    '<!doctype html><html lang="de"><head><base target="_top"><style>body{font:18px system-ui;max-width:460px;margin:32px auto;padding:0 16px}' +
    'button{font:600 18px system-ui;width:100%;padding:16px;margin-top:12px;border-radius:8px;border:2px solid #111;background:#fff}' +
    '#y{background:#111;color:#fff}dt{color:#666;margin-top:14px}dd{margin:0;overflow-wrap:anywhere}</style></head><body>' +
    '<? if (r) { ?><h1>Neue Anmeldung</h1><dl><dt>E-Mail</dt><dd><?= r.email ?></dd><dt>Wunschname</dt><dd><?= r.name ?></dd><dt>Nachricht</dt><dd><?= r.msg ?></dd></dl>' +
    '<div id="b"><button id="y">Zulassen</button><button id="n">Ablehnen und Daten löschen</button></div><p id="s" role="status"></p>' +
    '<script>const T=<?!= token ?>;function go(ja){document.querySelectorAll("button").forEach(b=>b.disabled=true);document.getElementById("s").textContent="Moment …";' +
    'google.script.run.withSuccessHandler(m=>{document.getElementById("b").remove();document.getElementById("s").textContent=m})' +
    '.withFailureHandler(()=>{document.querySelectorAll("button").forEach(b=>b.disabled=false);document.getElementById("s").textContent="Das hat nicht geklappt. Bitte noch einmal."}).decide(T,ja)}' +
    'document.getElementById("y").onclick=()=>go(true);document.getElementById("n").onclick=()=>go(false)</script>' +
    '<? } else { ?><h1>EISEN</h1><p>Hier ist nichts offen. Der Link wurde schon benutzt oder ist abgelaufen.</p><? } ?></body></html>');
  t.r = r;
  t.token = r ? JSON.stringify(e.parameter.a) : '""';
  return t.evaluate().setTitle('EISEN').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
// Von der Freigabe-Seite aufgerufen. Der geheime Link aus der Mail ist die Berechtigung und gilt einmal.
function decide(token, yes) {
  return locked_(() => {
    const r = read_(token);
    if (!r) return 'Darüber wurde schon entschieden.';
    if (yes === true) {
      admin_('accounts:update', { localId: r.uid, customAttributes: JSON.stringify({ approved: true }) });
      forget_(r.uid);
      try { mail_(r.email, 'Willkommen bei EISEN', 'Dein Konto wurde zugelassen. Öffne die App und lege dein Profil an.'); } catch (e) {}
      return r.name + ' ist zugelassen.';
    }
    if (yes !== false) fail_('error');
    erase_(r.uid);
    try { mail_(r.email, 'Deine Anmeldung bei EISEN', 'Deine Anmeldung wurde nicht zugelassen. Deine Daten wurden gelöscht.'); } catch (e) {}
    return 'Abgelehnt. Die Daten sind gelöscht.';
  });
}
function read_(token) {
  if (!/^[0-9a-f]{64}$/.test(String(token || ''))) return null;
  const s = PropertiesService.getScriptProperties().getProperty('r_' + hash_(token));
  return s ? JSON.parse(s) : null;
}
function forget_(uid) {
  const P = PropertiesService.getScriptProperties(), h = P.getProperty('u_' + uid);
  if (h) { P.deleteProperty('r_' + h); P.deleteProperty('u_' + uid); }
}

// ---------- Löschen ----------

// Löscht erst alle Daten, dann das Konto. Bricht etwas ab, lässt es sich gefahrlos wiederholen.
function erase_(uid) {
  const root = 'projects/' + PROJECT + '/databases/(default)/documents';
  const del = {};
  const pub = db_('GET', '/' + root + '/public/' + uid);
  if (pub && pub.fields) {
    const n = root + '/usernames/' + pub.fields.username.stringValue, d = db_('GET', '/' + n);
    if (d && d.fields && d.fields.uid.stringValue === uid) del[n] = 1;
  }
  const find = (col, field, op) => (db_('POST', '/' + root + ':runQuery', { structuredQuery: {
    from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op: op, value: { stringValue: uid } } } } }) || [])
    .forEach(x => { if (x.document) del[x.document.name] = 1; });
  find('friendships', 'users', 'ARRAY_CONTAINS'); find('plans', 'from', 'EQUAL'); find('plans', 'to', 'EQUAL');
  del[root + '/users/' + uid] = 1; del[root + '/public/' + uid] = 1;
  const all = Object.keys(del);
  for (let i = 0; i < all.length; i += 400) db_('POST', '/' + root + ':commit', { writes: all.slice(i, i + 400).map(n => ({ delete: n })) });
  forget_(uid);
  admin_('accounts:delete', { localId: uid });
}

// Täglich: Konten löschen, die nach 7 Tagen nicht bestätigt oder nicht zugelassen sind.
function cleanup() {
  const limit = Date.now() - WAIT_DAYS * 864e5;
  let next = '';
  const old = [];
  do {
    const r = admin_('accounts:batchGet?maxResults=500' + (next ? '&nextPageToken=' + encodeURIComponent(next) : ''));
    (r.users || []).forEach(u => { if (!approved_(u) && +u.createdAt < limit) old.push(u.localId); });
    next = (r.users || []).length ? r.nextPageToken : '';
  } while (next);
  old.forEach(erase_);
}

// ---------- Hilfen ----------

function approved_(u) { return !!(u.customAttributes && JSON.parse(u.customAttributes).approved === true); }

function http_(method, url, body, bearer) {
  const o = { method: method.toLowerCase(), muteHttpExceptions: true, headers: {} };
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  if (bearer) o.headers = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT };
  const r = UrlFetchApp.fetch(url, o), s = r.getContentText();
  return { code: r.getResponseCode(), data: s ? JSON.parse(s) : {} };
}
function admin_(path, body) {
  const r = http_(body ? 'POST' : 'GET', AUTH + '/v1/projects/' + PROJECT + '/' + path, body, true);
  if (r.code !== 200) throw new Error('Auth ' + path.split('?')[0] + ' ' + r.code + ' ' + JSON.stringify(r.data.error || ''));
  return r.data;
}
function db_(method, path, body) {
  const r = http_(method, DB + '/v1' + path, body, true);
  if (r.code === 404) return null;
  if (r.code !== 200) throw new Error('Firestore ' + r.code + ' ' + JSON.stringify(r.data));
  return r.data;
}
// Prüft das Anmelde-Token bei Google und gibt das Konto zurück.
function user_(q) {
  const r = http_('POST', AUTH + '/v1/accounts:lookup?key=' + API_KEY, { idToken: String(q.token || '') });
  if (r.code !== 200 || !r.data.users) fail_('not_signed_in');
  return r.data.users[0];
}
function byEmail_(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) fail_('email_address_invalid');
  const r = admin_('accounts:lookup', { email: [e] });
  return r.users ? r.users[0] : null;
}
function locked_(fn) {
  const l = LockService.getScriptLock(); l.waitLock(20000);
  try { return fn(); } finally { l.releaseLock(); }
}
function hex_(bytes) { return bytes.map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join(''); }
function hash_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)); }
// getUuid nutzt einen sicheren Zufallsgenerator, Math.random nicht.
function random_() { return hash_(Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()); }

function mail_(to, subject, text) {
  if (MailApp.getRemainingDailyQuota() < 1) fail_('mail_limit');
  MailApp.sendEmail({ to: to, subject: subject, body: text, name: 'EISEN' });
}
function mailCode_(key, to, subject) {
  const C = CacheService.getScriptCache();
  const code = String(parseInt(random_().slice(0, 12), 16) % 1000000).padStart(6, '0');
  locked_(() => {
    if (C.get('w' + key)) fail_('wait');
    const n = +(C.get('n' + key) || 0);
    if (n >= MAX_CODES) fail_('over_email_send_rate_limit');
    // Rest für Freigabe-Mails aufheben
    if (MailApp.getRemainingDailyQuota() < 15) fail_('mail_limit');
    C.put('n' + key, String(n + 1), 3600);
    C.put('w' + key, '1', 60);
    C.put(key, JSON.stringify({ h: hash_(key + code), n: 0 }), CODE_SEC);
  });
  mail_(to, subject, 'Dein Code: ' + code + '\n\nEr gilt 10 Minuten. Gib ihn niemandem weiter.\nWenn du das nicht warst, kannst du diese Mail ignorieren.');
}
function useCode_(key, code) {
  locked_(() => {
    const C = CacheService.getScriptCache(), s = C.get(key);
    if (!s) fail_('otp_expired');
    const o = JSON.parse(s);
    if (o.h !== hash_(key + String(code))) {
      if (++o.n >= MAX_TRIES) C.remove(key); else C.put(key, JSON.stringify(o), CODE_SEC);
      fail_('otp_expired');
    }
    C.remove(key);
  });
}
