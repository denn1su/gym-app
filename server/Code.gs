// Eisento: verschickt Codes, lässt bestätigte Konten zu und löscht Konten. Läuft als Google Apps Script
// im Google-Konto der App. Hier stehen keine Geheimnisse, die Rechte kommen vom Konto selbst.
//
// Funktionen ohne "_" am Ende könnte ein Besucher von außen aufrufen.
// Deshalb enden alle internen Funktionen auf "_".

const PROJECT = 'FIREBASE_PROJEKT_ID';
const API_KEY = 'FIREBASE_API_KEY';
const AUTH = 'https://identitytoolkit.googleapis.com';
const DB = 'https://firestore.googleapis.com';
const CODE_SEC = 600, MAX_TRIES = 5, MAX_CODES = 5, WAIT_DAYS = 7;
// Mails für alle zusammen, getrennt für neue Konten (c), vergessene Passwörter (p), Löschen über die Webseite (x) und Meldungen (m). Gmail erlaubt 100 am Tag.
const PER_DAY = { c: 55, p: 20, x: 10, m: 10 }, PER_HOUR = { c: 25, p: 10, x: 5, m: 5 };
// Schutz gegen Massen-Anmeldungen: So viele neue Konten gibt es höchstens am Tag und in der Stunde, dazu am Tag je Postfach und je Domain.
// Für die großen Mail-Anbieter gilt die Grenze je Domain nicht.
const NEU_TAG = 100, NEU_STUNDE = 30, NEU_POSTFACH = 3, NEU_DOMAIN = 10;
const ANBIETER = /^(gmail\.com|(icloud|me|mac|appleid|ymail|msn|protonmail)\.com|outlook\.(com|de|at|fr|it|es)|(hotmail|live)\.(com|de|at|ch|fr|it|es|nl|co\.uk)|yahoo\.(com|de|fr|it|es|co\.uk)|aol\.(com|de)|gmx\.(de|net|at|ch|com|org)|(web|t-online|magenta|freenet|arcor|vodafone|posteo)\.de|posteo\.net|mailbox\.org|proton\.me|bluewin\.ch)$/;

// Mails an Nutzer in der Sprache, die ihre App mitschickt (l), sonst auf Deutsch. Mails an den Betreiber sind immer deutsch.
const MAILS = {
  de: {
    neu: 'Dein Code für Eisento', passwort: 'Eisento: Code für dein neues Passwort',
    code: ['Dein Code: ', '\n\nEr gilt 10 Minuten. Gib ihn niemandem weiter.\nWenn du das nicht warst, kannst du diese Mail ignorieren.'],
    loeschen: 'Eisento: Code zum Löschen deines Kontos',
    codeWeg: ['Mit diesem Code wird dein Konto bei Eisento endgültig gelöscht: ', '\n\nEr gilt 10 Minuten. Gib ihn niemandem weiter.\nWenn du dein Konto behalten möchtest, ignoriere diese Mail. Dann passiert nichts.'],
    ja: ['Willkommen bei Eisento', 'Dein Konto ist fertig. Öffne die App und lege dein Profil an.'],
    weg: ['Dein Konto bei Eisento', 'Dein Konto wurde vom Betreiber gelöscht, zusammen mit deinem Profil, deinen Freundschaften und geteilten Plänen. Die Trainings auf deinem Gerät bleiben erhalten.\n\nMit dieser E-Mail-Adresse kannst du vorerst kein neues Konto anlegen. Bei Fragen antworte auf diese Mail.']
  },
  en: {
    neu: 'Your code for Eisento', passwort: 'Eisento: Code for your new password',
    code: ['Your code: ', '\n\nIt is valid for 10 minutes. Don’t share it with anyone.\nIf this wasn’t you, you can ignore this email.'],
    loeschen: 'Eisento: Code to delete your account',
    codeWeg: ['This code permanently deletes your Eisento account: ', '\n\nIt is valid for 10 minutes. Don’t share it with anyone.\nIf you want to keep your account, ignore this email. Nothing will happen.'],
    ja: ['Welcome to Eisento', 'Your account is ready. Open the app and set up your profile.'],
    weg: ['Your Eisento account', 'Your account was deleted by the operator, along with your profile, friendships and shared plans. The workouts on your device are kept.\n\nFor now, you can’t create a new account with this email address. If you have questions, reply to this email.']
  }
};
function sprache_(l) { return typeof l === 'string' && Object.prototype.hasOwnProperty.call(MAILS, l) ? l : 'de'; }

// Einmal im Editor ausführen: richtet das tägliche Aufräumen ein und prüft die Verbindung.
// Das Ergebnis steht im Ausführungsprotokoll.
function setup() {
  // Von außen aufgerufen ist die Adresse leer.
  if (Session.getActiveUser().getEmail() !== Session.getEffectiveUser().getEmail()) return;
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'cleanup')) {
    ScriptApp.newTrigger('cleanup').timeBased().everyDays(1).atHour(4).create();
  }
  zeitplan_();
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
    const f = { sendCode: sendCode_, checkCode: checkCode_, state: state_, sendReset: sendReset_, checkReset: checkReset_, deleteAccount: deleteAccount_, sendDelete: sendDelete_, checkDelete: checkDelete_,
      adminList: adminList_, adminDelete: adminDelete_, adminFrei: adminFrei_, adminSet: adminSet_, block: block_, report: report_, reportDone: reportDone_,
      pushKey: pushKey_, push: push_, pushTest: pushTest_, pushChat: pushChat_, pushFreund: pushFreund_ };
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
  mailCode_('c', 'c_' + u.localId, 'c_' + u.localId, u.email, 6, 'neu', q.l);
  return { ok: true };
}
function checkCode_(q) {
  const u = user_(q);
  if (!u.emailVerified) {
    useCode_('c_' + u.localId, u.email, q.code);
    // Danach noch einmal nachsehen, ob alles zusammenpasst.
    locked_(() => {
      admin_('accounts:update', { localId: u.localId, emailVerified: true });
      const r = admin_('accounts:lookup', { localId: [u.localId] }), k = r.users && r.users[0];
      if (k && k.email === u.email) return;
      if (k) admin_('accounts:update', { localId: u.localId, emailVerified: false });
      fail_('otp_expired');
    });
  }
  return { ok: true };
}

// Die App ruft das auf, solange ein Konto noch nicht zugelassen ist. Mit bestätigter E-Mail wird es das hier, egal ob per Code oder per Link bestätigt.
function state_(q) {
  const u = user_(q);
  if (!u.emailVerified) return { ok: true, approved: false };
  if (!approved_(u)) zulassen_(u.localId);
  return { ok: true, approved: true };
}
function zulassen_(uid) {
  const r = locked_(() => {
    // Mit Sperre frisch nachsehen: Zwei Anfragen zugleich zählen nur einmal, ein inzwischen gelöschtes Konto bleibt gelöscht.
    const l = admin_('accounts:lookup', { localId: [uid] }), k = l.users && l.users[0];
    if (!k || !k.emailVerified) fail_('not_signed_in');
    if (approved_(k)) return '';
    if (!owner_(k) && PropertiesService.getScriptProperties().getProperty(sperre_(k.email))) return 'gesperrt';
    // Der Betreiber kommt immer hinein: Seine bestätigte Adresse ist das Postfach, in dem dieses Skript läuft.
    const voll = owner_(k) ? '' : platz_(k.email);
    if (!voll) { rights_(uid, { approved: true }); forget_(uid); }
    return voll || (owner_(k) ? '' : 'neu');
  });
  if (r === 'gesperrt') fail_('gesperrt');
  if (r === 'tag' || r === 'erstmals') {
    if (r === 'erstmals') try {
      mail_(Session.getEffectiveUser().getEmail(), 'Eisento: Sehr viele neue Anmeldungen', 'Die Grenze für neue Konten ist erreicht (' + NEU_STUNDE + ' in der Stunde, ' + NEU_TAG + ' am Tag). Weitere müssen warten.' +
        '\n\nSieh im Admin-Bereich nach, ob die neuen Konten echt aussehen. Diese Mail kommt höchstens einmal am Tag.');
    } catch (err) { console.error(err && err.stack || err); }
    fail_('signup_full');
  }
  // Höchstens eine Mitteilung in der Stunde, auch wenn viele kommen.
  const C = CacheService.getScriptCache();
  if (r === 'neu' && !C.get('neuesKonto')) { C.put('neuesKonto', '1', 3600); melde_('a'); }
}
// Ist noch Platz für ein neues Konto? Zählt nur, was wirklich zugelassen wird. Nur innerhalb von locked_ aufrufen.
// Gibt '' zurück, sonst 'tag', beim ersten Erreichen einer Grenze für alle 'erstmals'. Postfach und Domain stehen nur als kurzer Hash da und nur bis zum nächsten Tag.
function platz_(email) {
  const P = PropertiesService.getScriptProperties(), h = Math.floor(Date.now() / 36e5), d = Math.floor(h / 24);
  let b = JSON.parse(P.getProperty('neueKonten') || '{}');
  if (b.d !== d) b = { d: d, n: 0, p: {} };
  if (b.h !== h) { b.h = h; b.s = 0; }
  if (b.n >= NEU_TAG || b.s >= NEU_STUNDE) {
    if (b.v) return 'tag';
    b.v = 1; P.setProperty('neueKonten', JSON.stringify(b)); return 'erstmals';
  }
  const x = postfach_(email), k = [[hash_(x.name).slice(0, 12), NEU_POSTFACH]];
  if (!ANBIETER.test(x.domain)) k.push([hash_(x.domain).slice(0, 12), NEU_DOMAIN]);
  if (k.some(y => (b.p[y[0]] || 0) >= y[1])) return 'tag';
  k.forEach(y => { b.p[y[0]] = (b.p[y[0]] || 0) + 1; });
  b.n++; b.s++;
  P.setProperty('neueKonten', JSON.stringify(b));
  return '';
}
// Wer von einem Admin gelöscht wurde, kommt mit demselben Postfach nicht wieder hinein, bis ein Admin die Sperre aufhebt.
// Gespeichert ist statt der Adresse nur ein Hash mit einem eigenen Zufallswert, dazu Benutzername und Datum für die Liste im Admin-Bereich.
function sperre_(email) {
  const P = PropertiesService.getScriptProperties();
  let s = P.getProperty('sperreZufall');
  if (!s) { s = random_(); P.setProperty('sperreZufall', s); }
  return 'sperre_' + hash_(s + '|' + postfach_(email).name);
}
// max+gym@gmail.com und m.a.x@googlemail.com sind dasselbe Postfach. Bei der Domain zählen Unterdomains zusammen.
function postfach_(email) {
  const e = String(email).toLowerCase(), i = e.lastIndexOf('@'), teile = e.slice(i + 1).split('.');
  let name = e.slice(0, i).split('+')[0], domain = teile.slice(/^(co|com|org|net|gov|edu|ac|or|ne|gv)$/.test(teile[teile.length - 2]) ? -3 : -2).join('.');
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') name = name.replace(/\./g, '');
  return { name: name + '@' + domain, domain: domain };
}

// Passwort vergessen. Die Antwort verrät nicht, ob es das Konto gibt.
// "id" würfelt die App je Vorgang: Nur wer den Code angefordert hat, kann ihn einlösen oder verbrauchen.
function sendReset_(q) {
  const e = email_(q.email), id = String(q.id || '').slice(0, 80);
  if (!budget_('p')) fail_('mail_limit');
  const u = byEmail_(e);
  if (u) { try { mailCode_('p', 'p_' + u.localId, resetKey_(e, id), u.email, id ? 8 : 6, 'passwort', q.l); } catch (err) { if (!err.app) throw err; } }
  return { ok: true };
}
// Gibt nach richtigem Code einen Einmal-Schlüssel zurück. Das neue Passwort geht direkt an Google, nie hierher.
function checkReset_(q) {
  const e = email_(q.email);
  useCode_(resetKey_(e, String(q.id || '').slice(0, 80)), e, q.code);
  const u = byEmail_(e);
  if (!u) fail_('otp_expired');
  // War die Adresse noch nicht bestätigt, kann jemand anderes das Konto angelegt haben: dessen Passwort und Anmeldungen beenden.
  if (!u.emailVerified) admin_('accounts:update', { localId: u.localId, emailVerified: true, password: random_(), validSince: String(Math.floor(Date.now() / 1000)) });
  const r = admin_('accounts:sendOobCode', { requestType: 'PASSWORD_RESET', email: u.email, returnOobLink: true });
  melde_('p', u.localId);
  return { ok: true, oob: r.oobCode || decodeURIComponent(/[?&]oobCode=([^&]+)/.exec(r.oobLink)[1]) };
}
function resetKey_(email, id) { return 'p_' + hash_(email + '|' + id); }

// Nur mit einer Anmeldung per Passwort in den letzten 5 Minuten.
function deleteAccount_(q) {
  const u = user_(q);
  fresh_(q);
  // Mit Sperre, damit der Zeitplan der Erinnerungen nicht gleichzeitig etwas zurückschreibt.
  locked_(() => erase_(u.localId, approved_(u)));
  return { ok: true };
}

// Konto löschen über die Webseite docs/konto-loeschen.html, ohne App und ohne Passwort. Der Code geht an das Postfach des Kontos.
// Wie bei sendReset_ verrät die Antwort nicht, ob es das Konto gibt, und nur wer den Code angefordert hat, kann ihn einlösen.
function deleteKey_(q, email) {
  const id = String(q.id || '');
  if (!/^[\w+\/=-]{20,80}$/.test(id)) fail_('error');
  return 'd_' + hash_(email + '|' + id);
}
function sendDelete_(q) {
  const e = email_(q.email), key = deleteKey_(q, e);
  if (!budget_('x')) fail_('mail_limit');
  const u = byEmail_(e);
  if (u) { try { mailCode_('x', 'd_' + u.localId, key, u.email, 8, 'loeschen', q.l); } catch (err) { if (!err.app) throw err; } }
  return { ok: true };
}
function checkDelete_(q) {
  const e = email_(q.email);
  useCode_(deleteKey_(q, e), e, q.code);
  locked_(() => {
    const u = byEmail_(e);
    if (u) erase_(u.localId, approved_(u));
  });
  return { ok: true };
}

function fresh_(q) { if (!(claims_(q.token).auth_time > Date.now() / 1000 - 300)) fail_('reauth_required'); }

// ---------- Admin-Bereich ----------

// Betreiber ist das Konto mit der Adresse, unter der dieses Skript läuft. Weitere Admins ernennt nur er.
// Geprüft wird bei jeder Anfrage hier und nicht in der App. Entzogene Rechte gelten deshalb sofort.
function owner_(u) { return String(u.email).toLowerCase() === Session.getEffectiveUser().getEmail().toLowerCase(); }
function isAdmin_(u) { return !!u.emailVerified && approved_(u) && (owner_(u) || attr_(u).admin === true); }
function boss_(q) {
  const u = user_(q);
  if (!isAdmin_(u)) fail_('not_allowed');
  return u;
}
function rights_(uid, o) { admin_('accounts:update', { localId: uid, customAttributes: JSON.stringify(o) }); }

function adminList_(q) {
  const b = boss_(q), names = {};
  let next = '';
  do {
    const r = db_('GET', '/projects/' + PROJECT + '/databases/(default)/documents/public?pageSize=300&mask.fieldPaths=username' + (next ? '&pageToken=' + encodeURIComponent(next) : '')) || {};
    (r.documents || []).forEach(d => { names[d.name.split('/').pop()] = d.fields && d.fields.username ? d.fields.username.stringValue : ''; });
    next = r.nextPageToken || '';
  } while (next);
  const all = PropertiesService.getScriptProperties().getProperties();
  const sperren = Object.keys(all).filter(k => k.startsWith('sperre_')).map(k => { const s = JSON.parse(all[k]); return { id: k.slice(7), name: s.n, at: s.t }; });
  return { ok: true, owner: owner_(b), reports: reports_(b), sperren: sperren, users: users_().map(u => {
    return { id: u.localId, email: u.email || '', name: names[u.localId] || '', at: +u.createdAt,
      state: approved_(u) ? 'ok' : 'open', role: !isAdmin_(u) ? '' : owner_(u) ? 'owner' : 'admin' };
  }) };
}
// Löschen geht ohne Passwort, so gewünscht. Die App fragt vorher nach.
function adminDelete_(q) {
  const b = boss_(q);
  return locked_(() => {
    const u = target_(q, b);
    // Einen Admin löscht nur der Betreiber. Welche Sprache das Konto nutzt, ist hier nicht bekannt, die Mail nennt beide.
    if (isAdmin_(u) && !owner_(b)) fail_('not_allowed');
    // Gesperrt wird nur eine bestätigte Adresse. Eine unbestätigte kann jemand anderem gehören.
    if (u.emailVerified) {
      const d = db_('GET', '/projects/' + PROJECT + '/databases/(default)/documents/public/' + u.localId);
      PropertiesService.getScriptProperties().setProperty(sperre_(u.email), JSON.stringify({ n: d && d.fields.username ? d.fields.username.stringValue : '', t: Date.now() }));
    }
    erase_(u.localId, approved_(u));
    if (u.emailVerified) try { mail_(u.email, MAILS.de.weg[0] + ' / ' + MAILS.en.weg[0], MAILS.de.weg[1] + '\n\n' + MAILS.en.weg[1]); } catch (e) {}
    return { ok: true };
  });
}
// Hebt eine Sperre auf. "id" ist der Hash aus adminList_, die Adresse kennt auch der Admin nicht mehr.
function adminFrei_(q) {
  boss_(q);
  const id = String(q.id || '');
  if (!/^[0-9a-f]{64}$/.test(id)) fail_('gone');
  locked_(() => PropertiesService.getScriptProperties().deleteProperty('sperre_' + id));
  return { ok: true };
}
// Ernennen nur mit einer Anmeldung per Passwort in den letzten 5 Minuten.
function adminSet_(q) {
  const b = boss_(q); fresh_(q);
  if (!owner_(b)) fail_('not_allowed');
  const id = locked_(() => {
    const u = target_(q, b);
    if (!approved_(u) || !u.emailVerified) fail_('not_allowed');
    rights_(u.localId, q.yes === true ? { approved: true, admin: true } : { approved: true });
    return (attr_(u).admin === true) === (q.yes === true) ? '' : u.localId;
  });
  if (id) melde_('r', id);
  return { ok: true };
}
// Das betroffene Konto, frisch von Google. Das eigene und das des Betreibers sind tabu.
function target_(q, b) {
  const r = admin_('accounts:lookup', { localId: [String(q.uid || '')] }), u = r.users && r.users[0];
  if (!u) fail_('gone');
  if (u.localId === b.localId || (owner_(u) && isAdmin_(u))) fail_('not_allowed');
  return u;
}

// ---------- Blockieren und Melden ----------

function other_(q, u) { const to = String(q.to || ''); if (!/^[A-Za-z0-9-]{1,128}$/.test(to) || to === u.localId) fail_('not_allowed'); return to; }
// Zählt je Konto, höchstens "max" in 6 Stunden.
function often_(k, max) {
  const C = CacheService.getScriptCache(), n = +(C.get(k) || 0);
  if (n >= max) fail_('TOO_MANY_ATTEMPTS_TRY_LATER');
  C.put(k, String(n + 1), 21600);
}
// Löscht alles zwischen beiden und hinterlässt eine abgelehnte Anfrage des Blockierten. Die kann er laut firestore.rules weder löschen noch erneuern,
// der andere hebt die Blockierung auf, indem er sie löscht.
function block_(q) {
  const u = pushUser_(q), to = other_(q, u), me = u.localId, root = 'projects/' + PROJECT + '/databases/(default)/documents';
  often_('b' + me, 60);
  const id = [me, to].sort(), name = root + '/friendships/' + id.join('_');
  if (!db_('GET', '/' + root + '/public/' + to)) fail_('gone');
  locked_(() => {
    const f = db_('GET', '/' + name), s = f && f.fields.status.stringValue, von = f && f.fields.from.stringValue;
    // Hat der andere selbst abgelehnt oder blockiert, bleibt das stehen. Sonst könnte man es so aufheben und wieder anfragen.
    if (s === 'declined' && von === me) return;
    const str = x => ({ stringValue: x }), writes = [{ update: { name: name, fields: {
      users: { arrayValue: { values: id.map(str) } }, from: str(to), status: str('declined'), bio: { mapValue: { fields: {} } }, block: { integerValue: '1' } } },
      currentDocument: f ? { updateTime: f.updateTime } : { exists: false } }];
    [me + '_' + to, to + '_' + me].forEach(x => {
      writes.push({ delete: root + '/chats/' + x });
      for (let i = 0; i < 10; i++) writes.push({ delete: root + '/plans/' + x + '_' + i });
    });
    db_('POST', '/' + root + ':commit', { writes: writes });
  });
  return { ok: true };
}
// Eine Meldung liegt unter reports/, dort kommt nur dieses Skript heran. Die Nachricht schickt der Meldende selbst mit, prüfen lässt sie sich nicht.
const GRUENDE = ['hass', 'belaest', 'drohung', 'sex', 'spam', 'anderes'];
function report_(q) {
  const u = pushUser_(q), to = other_(q, u), root = '/projects/' + PROJECT + '/databases/(default)/documents';
  if (GRUENDE.indexOf(q.g) < 0) fail_('error');
  // Nur wer mit der Person zu tun hat: eine Freundschaft oder eine Anfrage.
  if (!db_('GET', root + '/friendships/' + [u.localId, to].sort().join('_'))) fail_('not_allowed');
  often_('m' + u.localId, 10);
  const name = id => { const d = db_('GET', root + '/public/' + id); return d && d.fields.username ? d.fields.username.stringValue : ''; };
  const text = (v, max) => (typeof v === 'string' ? v : '').replace(/[^\P{C}\n]+/gu, ' ').trim().slice(0, max);
  const r = { from: u.localId, to: to, nf: name(u.localId), nt: name(to), g: q.g, text: text(q.text, 500), x: text(q.x, 1000), t: Number.isFinite(q.t) && q.t > 0 && q.t < 1e14 ? String(Math.floor(q.t)) : '0' };
  const fields = { at: { integerValue: String(Date.now()) } };
  Object.keys(r).forEach(k => { fields[k] = { stringValue: r[k] }; });
  db_('POST', root + ':commit', { writes: [{ update: { name: root.slice(1) + '/reports/' + random_().slice(0, 32), fields: fields }, currentDocument: { exists: false } }] });
  // Namen dürfen Punkte enthalten, daraus soll im Postfach kein Link werden.
  // Die Meldung ist gespeichert. Klappt die Nachricht darüber nicht, steht sie trotzdem im Admin-Bereich.
  try {
    if (locked_(() => budget_('m', true))) mail_(Session.getEffectiveUser().getEmail(), 'Eisento: ' + noLinks_(r.nt) + ' wurde gemeldet', 'Gemeldet von: ' + noLinks_(r.nf) + '\n\nGrund und Inhalt stehen in der App unter Profil > Einstellungen > Admin-Bereich.');
  } catch (err) { console.error(err && err.stack || err); }
  melde_('a');
  return { ok: true };
}
// Die neuesten 100. Meldungen über sich selbst sieht ein Admin nicht, die sieht nur der Betreiber.
function reports_(b) {
  return (db_('POST', '/projects/' + PROJECT + '/databases/(default)/documents:runQuery', { structuredQuery: { from: [{ collectionId: 'reports' }],
    orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }], limit: 100 } }) || []).filter(x => x.document).map(x => {
    const f = x.document.fields, o = { id: x.document.name.split('/').pop(), at: +f.at.integerValue };
    ['from', 'to', 'nf', 'nt', 'g', 'text', 'x', 't'].forEach(k => { o[k] = f[k] ? f[k].stringValue : ''; });
    return o;
  }).filter(r => r.to !== b.localId || owner_(b));
}
function reportDone_(q) {
  const b = boss_(q), id = String(q.id || ''), path = '/projects/' + PROJECT + '/databases/(default)/documents';
  if (!/^[0-9a-f]{32}$/.test(id)) fail_('gone');
  const d = db_('GET', path + '/reports/' + id);
  if (!d) return { ok: true };
  if (d.fields.to.stringValue === b.localId && !owner_(b)) fail_('not_allowed');
  db_('POST', path + ':commit', { writes: [{ delete: path.slice(1) + '/reports/' + id }] });
  return { ok: true };
}

// Wer einen alten Link aus einer Freigabe-Mail öffnet, landet hier.
function doGet() { return ContentService.createTextOutput('Eisento: Hier ist nichts zu tun. Neue Konten brauchen keine Freigabe mehr.'); }

// Bis Version 7 gab der Betreiber neue Konten von Hand frei. Wer da noch wartet, kommt jetzt hinein und erfährt es per Mail.
// Der Vermerk mit Name und Nachricht wird gelöscht.
function wartende_() {
  const P = PropertiesService.getScriptProperties();
  P.getKeys().filter(k => k.startsWith('r_')).forEach(k => {
    try {
      const r = locked_(() => {
        const s = P.getProperty(k); if (!s) return null;
        const o = JSON.parse(s), l = admin_('accounts:lookup', { localId: [o.uid] }), u = l.users && l.users[0], ja = !!u && !!u.emailVerified && !approved_(u);
        if (ja) rights_(o.uid, { approved: true });
        P.deleteProperty(k); P.deleteProperty('u_' + o.uid);
        return ja ? o : null;
      });
      if (r) { const M = MAILS[sprache_(r.l)]; mail_(r.email, M.ja[0], M.ja[1]); }
    } catch (err) { console.error(err && err.stack || err); }
  });
}
function forget_(uid) {
  const P = PropertiesService.getScriptProperties(), h = P.getProperty('u_' + uid);
  if (h) { P.deleteProperty('r_' + h); P.deleteProperty('u_' + uid); }
}

// ---------- Löschen ----------

// Löscht erst alle Daten, dann das Konto. Bricht etwas ab, lässt es sich gefahrlos wiederholen.
// "mark": Die alte Anmeldung gilt bei Google noch bis zu eine Stunde. Der Vermerk sperrt sie in firestore.rules sofort.
function erase_(uid, mark) {
  const root = 'projects/' + PROJECT + '/databases/(default)/documents';
  const del = {};
  const find = (col, field, op) => (db_('POST', '/' + root + ':runQuery', { structuredQuery: {
    from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op: op, value: { stringValue: uid } } } } }) || [])
    .forEach(x => { if (x.document) del[x.document.name] = 1; });
  find('usernames', 'uid', 'EQUAL'); find('friendships', 'users', 'ARRAY_CONTAINS'); find('plans', 'from', 'EQUAL'); find('plans', 'to', 'EQUAL'); find('chats', 'from', 'EQUAL'); find('chats', 'to', 'EQUAL');
  find('reports', 'from', 'EQUAL'); find('reports', 'to', 'EQUAL');
  del[root + '/users/' + uid] = 1; del[root + '/public/' + uid] = 1; del[root + '/sicher/' + uid] = 1;
  const all = Object.keys(del);
  if (mark) db_('POST', '/' + root + ':commit', { writes: [{ update: { name: root + '/deleted/' + uid, fields: { at: { integerValue: String(Date.now()) } } } }] });
  for (let i = 0; i < all.length; i += 400) db_('POST', '/' + root + ':commit', { writes: all.slice(i, i + 400).map(n => ({ delete: n })) });
  forget_(uid);
  pushForget_(uid);
  admin_('accounts:delete', { localId: uid });
}

// Täglich: Konten löschen, die nach 7 Tagen nicht bestätigt sind.
// Nur der Zeitplan darf das starten: Seine Kennung kennt niemand außerhalb.
function cleanup(e) {
  if (!e || !ScriptApp.getProjectTriggers().some(t => t.getUniqueId() === String(e.triggerUid))) return;
  wartende_();
  const Z = PropertiesService.getScriptProperties();
  if (JSON.parse(Z.getProperty('neueKonten') || '{}').d !== Math.floor(Date.now() / 864e5)) Z.deleteProperty('neueKonten');
  const limit = Date.now() - WAIT_DAYS * 864e5;
  const old = users_().filter(u => !approved_(u) && +u.createdAt < limit).map(u => u.localId);
  // Kurz vor dem Löschen noch einmal nachsehen: Inzwischen kann das Konto zugelassen sein.
  old.forEach(id => {
    try {
      locked_(() => {
        const r = admin_('accounts:lookup', { localId: [id] }), u = r.users && r.users[0];
        if (u && !approved_(u)) erase_(id);
      });
    } catch (err) { console.error(err && err.stack || err); }
  });
  // Sperrvermerke gelöschter Konten braucht es nur, bis alte Anmeldungen abgelaufen sind.
  const root = 'projects/' + PROJECT + '/databases/(default)/documents';
  const alt = (col, tage) => (db_('POST', '/' + root + ':runQuery', { structuredQuery: { from: [{ collectionId: col }], limit: 400,
    where: { fieldFilter: { field: { fieldPath: 'at' }, op: 'LESS_THAN', value: { integerValue: String(Date.now() - tage * 864e5) } } } } }) || [])
    .filter(x => x.document).map(x => ({ delete: x.document.name }));
  // Meldungen bleiben höchstens 90 Tage.
  const marks = alt('deleted', 1).concat(alt('reports', 90)).slice(0, 500);
  if (marks.length) db_('POST', '/' + root + ':commit', { writes: marks });
}

// ---------- Erinnerungen ----------

// Hier liegen je Gerät nur Konto, Push-Adresse und die nächsten Zeitpunkte (Minuten seit 1970). Worum es geht, weiß
// nur das Gerät: Die Nachricht ist leer, der Service Worker dort sucht den Text selbst heraus.
// Verschickte Zeitpunkte und Geräte ohne weitere werden gelöscht, außer das Gerät möchte Chat-Nachrichten (c) oder andere Meldungen (m).
// Alle Skripteigenschaften zusammen fassen 500 KB, ein Gerät braucht höchstens etwa 2,8 KB.
const PUSH_MAX = 150, PUSH_JE_KONTO = 5, PUSH_ZEITEN = 30, PUSH_TAGE = 62;
// Nur an die Push-Dienste der Browser, sonst ließe sich das Skript zum Abrufen fremder Adressen benutzen.
const PUSH_HOST = /^https:\/\/(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)\/[\x21-\x7e]+$/;

function pushUser_(q) { const u = user_(q); if (!u.emailVerified || !approved_(u)) fail_('not_allowed'); return u; }
function pushUrl_(q) { const e = String(q.sub || ''); if (e.length > 800 || !PUSH_HOST.test(e)) fail_('push_unsupported'); return e; }
function pushAll_(P) {
  const all = P.getProperties();
  return Object.keys(all).filter(k => k.startsWith('push_')).map(k => ({ k: k, v: JSON.parse(all[k]) }));
}
// Der früheste offene Zeitpunkt. So liest der Zeitplan die Liste nur, wenn wirklich etwas ansteht.
function pushNext_(P, l) {
  const t = l.map(x => x.v.t[0]).filter(x => x);
  if (t.length) P.setProperty('pushNext', String(Math.min.apply(null, t))); else P.deleteProperty('pushNext');
}

function pushKey_(q) { pushUser_(q); return { ok: true, key: vapid_().pub, arten: true }; }
// Ersetzt die Zeitpunkte eines Geräts. Ohne Zeitpunkte, Chat und andere Meldungen wird das Gerät gelöscht.
function push_(q) {
  const u = pushUser_(q), url = pushUrl_(q), k = 'push_' + hash_(url), now = Math.floor(Date.now() / 6e4);
  const t = (Array.isArray(q.t) ? q.t.slice(0, 100) : []).filter((x, i, a) => Number.isInteger(x) && x > now && x < now + PUSH_TAGE * 1440 && a.indexOf(x) === i).sort((a, b) => a - b).slice(0, PUSH_ZEITEN);
  const m = pushArten_(q.m, u), mit = Object.keys(m).length > 0;
  locked_(() => {
    const P = PropertiesService.getScriptProperties(), l = pushAll_(P).filter(x => x.k !== k);
    if (t.length || q.chat === true || mit) {
      if (l.length >= PUSH_MAX || l.filter(x => x.v.u === u.localId).length >= PUSH_JE_KONTO) fail_('push_full');
      const v = { u: u.localId, e: url, t: t }; if (q.chat === true) v.c = 1;
      if (mit) { v.m = m; if (NEU_ID.test(q.n)) v.n = q.n; }
      P.setProperty(k, JSON.stringify(v)); l.push({ k: k, v: v });
      zeitplan_();
    } else P.deleteProperty(k);
    pushNext_(P, l);
  });
  return { ok: true };
}
function pushTest_(q) {
  const u = pushUser_(q), url = pushUrl_(q), C = CacheService.getScriptCache(), n = +(C.get('t' + u.localId) || 0);
  if (n >= 10) fail_('TOO_MANY_ATTEMPTS_TRY_LATER');
  C.put('t' + u.localId, String(n + 1), 3600);
  const code = pushSend_([url])[0];
  if (code < 200 || code > 299) fail_('push_failed');
  return { ok: true };
}
function pushForget_(uid) {
  const P = PropertiesService.getScriptProperties(), l = pushAll_(P);
  l.filter(x => x.v.u === uid).forEach(x => P.deleteProperty(x.k));
  pushNext_(P, l.filter(x => x.v.u !== uid));
}

function zeitplan_() {
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'remind')) ScriptApp.newTrigger('remind').timeBased().everyMinutes(5).create();
}
// Alle 5 Minuten. Rundet zum nächsten Lauf, damit nichts mehr als etwa 3 Minuten danebenliegt.
function remind(e) {
  const P = PropertiesService.getScriptProperties(), now = Math.floor(Date.now() / 6e4) + 2, next = +P.getProperty('pushNext');
  // Wie bei cleanup: Nur der Zeitplan darf das starten.
  if (!e || !ScriptApp.getProjectTriggers().some(t => t.getUniqueId() === String(e.triggerUid))) return;
  try { neues_(P); } catch (err) { console.error(err && err.stack || err); }
  if (!next || next > now) return;
  const due = [];
  // Erst austragen, dann senden: Bricht etwas ab, kommt lieber eine Erinnerung zu wenig als dieselbe immer wieder.
  locked_(() => {
    const l = pushAll_(P).filter(x => {
      const alt = x.v.t; if (!alt.length || alt[0] > now) return true;
      x.v.t = alt.filter(t => t > now);
      if (alt.some(t => t <= now && t > now - 120)) due.push(x.v.e);
      if (x.v.t.length || x.v.c || x.v.m) { P.setProperty(x.k, JSON.stringify(x.v)); return true; }
      P.deleteProperty(x.k); return false;
    });
    pushNext_(P, l);
  });
  if (!due.length) return;
  pushDead_(P, due, pushSend_(due));
}
// Geräte austragen, die der Push-Dienst nicht mehr kennt.
function pushDead_(P, urls, codes) {
  const dead = urls.filter((x, i) => codes[i] === 404 || codes[i] === 410);
  if (codes.some(c => c > 299)) console.error('Push: ' + codes.join(' '));
  if (dead.length) locked_(() => {
    dead.forEach(x => P.deleteProperty('push_' + hash_(x)));
    pushNext_(P, pushAll_(P));
  });
}

// Neue Chat-Nachricht melden. Den Text hat das Handy des Absenders schon für jedes Gerät des Empfängers verschlüsselt (b, RFC 8291),
// hier wird er nur weitergereicht. Nur zwischen bestätigten Freunden und nur an Geräte, die der Empfänger dafür angemeldet hat.
// Die Antwort verrät nie, ob und wie viele Geräte es gibt.
const CHAT_JE_STUNDE = 150;
function pushChat_(q) {
  const u = pushUser_(q), to = String(q.to || ''), C = CacheService.getScriptCache(), n = +(C.get('c' + u.localId) || 0);
  if (!/^[A-Za-z0-9-]{1,128}$/.test(to) || to === u.localId) fail_('not_allowed');
  if (n >= CHAT_JE_STUNDE) fail_('TOO_MANY_ATTEMPTS_TRY_LATER');
  C.put('c' + u.localId, String(n + 1), 3600);
  const f = db_('GET', '/projects/' + PROJECT + '/databases/(default)/documents/friendships/' + [u.localId, to].sort().join('_'));
  if (!f || !f.fields.status || f.fields.status.stringValue !== 'accepted') fail_('not_allowed');
  const P = PropertiesService.getScriptProperties(), urls = [], bodies = [];
  (Array.isArray(q.l) ? q.l.slice(0, PUSH_JE_KONTO) : []).forEach(x => {
    if (!x || !/^[0-9a-f]{64}$/.test(x.k) || typeof x.b !== 'string' || !/^[A-Za-z0-9+/]{100,5400}={0,2}$/.test(x.b)) return;
    const s = P.getProperty('push_' + x.k), v = s && JSON.parse(s);
    if (v && v.u === to && v.c && urls.indexOf(v.e) < 0) { urls.push(v.e); bodies.push(x.b); }
  });
  pushMit_(P, urls, bodies);
  return { ok: true };
}
function pushMit_(P, urls, bodies) {
  if (!urls.length) return;
  const codes = pushSend_(urls, bodies);
  // Nimmt ein Dienst den Inhalt nicht an, wenigstens ohne Text Bescheid geben.
  const leer = urls.filter((x, i) => codes[i] === 400 || codes[i] === 413 || codes[i] === 415);
  if (leer.length) pushSend_(leer);
  pushDead_(P, urls, codes);
}

// ---------- Andere Meldungen ----------

// a: neues Konto oder Meldung (nur Admins), f: Freundschaftsanfrage, g: Anfrage angenommen, r: Admin-Rechte geändert, p: neues Passwort angefordert, u: Update.
// Für jede eingeschaltete Art hinterlegt das Gerät eine Nachricht, die es selbst für sich verschlüsselt hat. Das Skript reicht sie nur weiter.
const ARTEN = ['a', 'f', 'g', 'r', 'p', 'u'], NEU_ID = /^[0-9a-z-]{1,24}$/, NEU_URL = 'https://denn1su.github.io/gym-app/neu.json', FREUND_JE_STUNDE = 20;
function pushArten_(m, u) {
  const r = {};
  if (m && typeof m === 'object') ARTEN.forEach(a => {
    if (Object.prototype.hasOwnProperty.call(m, a) && typeof m[a] === 'string' && /^[A-Za-z0-9+/]{100,300}={0,2}$/.test(m[a]) && (a !== 'a' || isAdmin_(u))) r[a] = m[a];
  });
  return r;
}
// Schickt eine Art an alle Geräte eines Kontos, "a" an alle Admins und "u" an alle. Nie innerhalb von locked_ aufrufen.
// Ein Fehler hier darf den eigentlichen Vorgang nicht stören.
function melde_(art, uid, ohne) {
  try {
    const P = PropertiesService.getScriptProperties();
    let l = pushAll_(P).filter(x => x.v.m && x.v.m[art] && (art === 'a' || art === 'u' || x.v.u === uid) && !(ohne && x.v.n === ohne));
    if (art === 'a' && l.length) {
      // Rechte frisch prüfen: Wer kein Admin mehr ist, bekommt nichts.
      const r = admin_('accounts:lookup', { localId: l.map(x => x.v.u).filter((x, i, a) => a.indexOf(x) === i) }), ja = (r.users || []).filter(isAdmin_).map(x => x.localId);
      l = l.filter(x => ja.indexOf(x.v.u) >= 0);
    }
    pushMit_(P, l.map(x => x.v.e), l.map(x => x.v.m[art]));
  } catch (err) { console.error(err && err.stack || err); }
}
// Die App ruft das nach einer Anfrage oder Zusage auf. Ob es stimmt, steht in der Datenbank: Sie muss gerade erst geändert worden sein.
// Die Antwort verrät nie, ob es Geräte gibt.
function pushFreund_(q) {
  const u = pushUser_(q), to = String(q.to || ''), C = CacheService.getScriptCache(), n = +(C.get('f' + u.localId) || 0);
  if (!/^[A-Za-z0-9-]{1,128}$/.test(to) || to === u.localId) fail_('not_allowed');
  if (n >= FREUND_JE_STUNDE) fail_('TOO_MANY_ATTEMPTS_TRY_LATER');
  C.put('f' + u.localId, String(n + 1), 3600);
  const f = db_('GET', '/projects/' + PROJECT + '/databases/(default)/documents/friendships/' + [u.localId, to].sort().join('_'));
  if (!f || !(Date.parse(f.updateTime) > Date.now() - 6e5)) fail_('not_allowed');
  const s = f.fields.status.stringValue, von = f.fields.from.stringValue, art = s === 'pending' && von === u.localId ? 'f' : s === 'accepted' && von === to ? 'g' : '';
  if (!art) fail_('not_allowed');
  // Je Freund und Art höchstens einmal in 6 Stunden, sonst ließe sich jemand mit Anfragen wecken.
  const k = hash_(art + u.localId + '_' + to);
  if (C.get(k)) return { ok: true };
  C.put(k, '1', 21600);
  melde_(art, to);
  return { ok: true };
}
// Neue Version der App? Die Kennung steht in docs/neu.json. Geräte, die sie schon haben, bekommen nichts.
function neues_(P) {
  const r = UrlFetchApp.fetch(NEU_URL + '?t=' + Date.now(), { muteHttpExceptions: true, followRedirects: false });
  if (r.getResponseCode() !== 200) return;
  let id = ''; try { id = JSON.parse(r.getContentText()).id; } catch (err) {}
  // Die letzten Kennungen merken: GitHub Pages kann nach einer Veröffentlichung kurz noch die vorige Datei liefern.
  const alt = JSON.parse(P.getProperty('neu') || '[]');
  if (typeof id !== 'string' || !NEU_ID.test(id) || alt.indexOf(id) >= 0) return;
  P.setProperty('neu', JSON.stringify(alt.concat(id).slice(-20)));
  // Beim ersten Mal nur merken.
  if (alt.length) melde_('u', '', id);
}

// Leere Nachricht an jede Adresse, beim Chat mit verschlüsseltem Inhalt. Gibt die Antwort-Codes zurück, 0 bei einem Verbindungsfehler.
function pushSend_(urls, bodies) {
  const reqs = urls.map((u, i) => {
    const o = { url: u, method: 'post', payload: '', muteHttpExceptions: true, followRedirects: false,
      headers: { TTL: bodies ? '86400' : '7200', Urgency: 'high', Authorization: vapidAuth_(/^https:\/\/[^/]+/.exec(u)[0]) } };
    if (bodies) { o.payload = Utilities.base64Decode(bodies[i]); o.contentType = 'application/octet-stream'; o.headers['Content-Encoding'] = 'aes128gcm'; }
    return o;
  });
  const out = [];
  for (let i = 0; i < reqs.length; i += 50) {
    const part = reqs.slice(i, i + 50);
    try { UrlFetchApp.fetchAll(part).forEach(r => out.push(r.getResponseCode())); }
    catch (err) { console.error('Push: keine Verbindung'); part.forEach(() => out.push(0)); }
  }
  return out;
}

// Ausweis gegenüber den Push-Diensten (VAPID, RFC 8292). Den Schlüssel würfelt das Skript beim ersten Mal selbst,
// er verlässt die Skripteigenschaften nie. Wird er gelöscht, müssen alle Geräte die Erinnerungen neu einschalten.
function vapid_() {
  const P = PropertiesService.getScriptProperties();
  let s = P.getProperty('vapid');
  if (!s) s = locked_(() => {
    const da = P.getProperty('vapid'); if (da) return da;
    const d = EC_mod_(BigInt('0x' + random_()), EC_.n - BigInt(1)) + BigInt(1), q = EC_mul_(d);
    const neu = JSON.stringify({ d: hex64_(d), pub: b64_('04' + hex64_(q[0]) + hex64_(q[1])) });
    P.setProperty('vapid', neu); return neu;
  });
  return JSON.parse(s);
}
function vapidAuth_(origin) {
  // Apple möchte höchstens einmal je Stunde einen neuen Ausweis.
  const C = CacheService.getScriptCache(), k = 'vapid ' + origin, da = C.get(k); if (da) return da;
  const v = vapid_(), part = o => Utilities.base64EncodeWebSafe(JSON.stringify(o)).replace(/=+$/, '');
  const text = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://denn1su.github.io/gym-app/' });
  const a = 'vapid t=' + text + '.' + b64_(EC_sign_(hash_(text), v.d)) + ', k=' + v.pub;
  C.put(k, a, 21600);
  return a;
}
function hex64_(n) { return n.toString(16).padStart(64, '0'); }
function b64_(hex) { return Utilities.base64EncodeWebSafe(hex.match(/../g).map(x => { const b = parseInt(x, 16); return b > 127 ? b - 256 : b; })).replace(/=+$/, ''); }

// ECDSA mit P-256. Apps Script kann nur RSA, deshalb hier von Hand.
const EC_ = {
  p: BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
  n: BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
  g: [BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')]
};
function EC_mod_(a, m) { const r = a % m; return r < BigInt(0) ? r + m : r; }
function EC_inv_(a, m) {
  let r0 = m, r1 = EC_mod_(a, m), t0 = BigInt(0), t1 = BigInt(1);
  while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [t0, t1] = [t1, t0 - q * t1]; }
  return EC_mod_(t0, m);
}
function EC_add_(a, b) {
  if (!a) return b; if (!b) return a;
  const p = EC_.p; let s;
  if (a[0] === b[0]) {
    if (a[1] !== b[1]) return null;
    s = BigInt(3) * (a[0] * a[0] - BigInt(1)) * EC_inv_(BigInt(2) * a[1], p);
  } else s = (b[1] - a[1]) * EC_inv_(b[0] - a[0], p);
  s = EC_mod_(s, p);
  const x = EC_mod_(s * s - a[0] - b[0], p);
  return [x, EC_mod_(s * (a[0] - x) - a[1], p)];
}
function EC_mul_(k) {
  let r = null, q = EC_.g;
  for (; k; k >>= BigInt(1)) { if (k & BigInt(1)) r = EC_add_(r, q); q = EC_add_(q, q); }
  return r;
}
function EC_sign_(hash, d) {
  const n = EC_.n, z = BigInt('0x' + hash);
  for (;;) {
    const k = EC_mod_(BigInt('0x' + random_()), n), pt = k ? EC_mul_(k) : null; if (!pt) continue;
    const r = EC_mod_(pt[0], n), s = EC_mod_(EC_inv_(k, n) * (z + r * BigInt('0x' + d)), n);
    if (r && s) return hex64_(r) + hex64_(s);
  }
}

// ---------- Hilfen ----------

function attr_(u) { return u.customAttributes ? JSON.parse(u.customAttributes) : {}; }
function approved_(u) { return attr_(u).approved === true; }
function users_() {
  let next = '', all = [];
  do {
    const r = admin_('accounts:batchGet?maxResults=500' + (next ? '&nextPageToken=' + encodeURIComponent(next) : ''));
    all = all.concat(r.users || []);
    next = (r.users || []).length ? r.nextPageToken : '';
  } while (next);
  return all;
}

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
// Offensichtlich ungültige Tokens kosten keine Abfrage. Ob ein Token echt ist, entscheidet nur Google.
function claims_(token) {
  try { return JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(String(token).split('.')[1])).getDataAsString()) || {}; } catch (err) { return {}; }
}
function user_(q) {
  const c = claims_(q.token);
  if (c.aud !== PROJECT || !(c.exp > Date.now() / 1000)) fail_('not_signed_in');
  const r = http_('POST', AUTH + '/v1/accounts:lookup?key=' + API_KEY, { idToken: String(q.token || '') });
  if (r.code !== 200 || !r.data.users) fail_('not_signed_in');
  return r.data.users[0];
}
function email_(email) {
  const e = String(email || '').trim().toLowerCase();
  if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) fail_('email_address_invalid');
  return e;
}
function byEmail_(e) {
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
  MailApp.sendEmail({ to: to, subject: subject, body: text, name: 'Eisento' });
}
// Macht aus Adressen reinen Text, damit das Postfach daraus keinen Link baut.
function noLinks_(s) { return s.replace(/:\/\//g, ': / /').replace(/[.。．｡](?=[^\s])/g, ' . ').replace(/@/g, ' at '); }

// Zählt Code-Mails aller Nutzer zusammen. Ohne "add" wird nur nachgesehen, ob noch etwas übrig ist.
// "d" und "h" sind als Art vergeben: Darunter stehen Tag und Stunde.
function budget_(kind, add) {
  const P = PropertiesService.getScriptProperties(), h = Math.floor(Date.now() / 36e5), d = Math.floor(h / 24);
  let b = JSON.parse(P.getProperty('budget') || '{}');
  if (b.d !== d) b = { d: d };
  if (b.h !== h) { b.h = h; b.hc = b.hp = b.hx = b.hm = 0; }
  const day = b[kind] || 0, hour = b['h' + kind] || 0;
  // Ein paar Mails für Hinweise an Nutzer und Betreiber aufheben
  if (day >= PER_DAY[kind] || hour >= PER_HOUR[kind] || MailApp.getRemainingDailyQuota() < 5) return false;
  if (add) { b[kind] = day + 1; b['h' + kind] = hour + 1; P.setProperty('budget', JSON.stringify(b)); }
  return true;
}
// "who" begrenzt die Mails je Konto, unter "key" liegt der Code. Er gilt nur für genau diese Adresse.
function mailCode_(kind, who, key, to, digits, art, l) {
  const C = CacheService.getScriptCache();
  const code = String(parseInt(random_().slice(0, 12), 16) % Math.pow(10, digits)).padStart(digits, '0');
  locked_(() => {
    if (C.get('w' + who)) fail_('wait');
    const n = +(C.get('n' + who) || 0);
    if (n >= MAX_CODES) fail_('over_email_send_rate_limit');
    if (!budget_(kind, true)) fail_('mail_limit');
    C.put('n' + who, String(n + 1), 3600);
    C.put('w' + who, '1', 60);
    C.put(key, JSON.stringify({ h: codeHash_(key, to, code), n: 0, exp: Date.now() + CODE_SEC * 1000 }), CODE_SEC);
  });
  const M = MAILS[sprache_(l)], T = art === 'loeschen' ? M.codeWeg : M.code;
  mail_(to, M[art], T[0] + code + T[1]);
}
function codeHash_(key, email, code) { return hash_(key + '|' + String(email).toLowerCase() + '|' + code); }
function useCode_(key, email, code) {
  locked_(() => {
    const C = CacheService.getScriptCache(), s = C.get(key), o = s && JSON.parse(s);
    const left = o ? Math.ceil((o.exp - Date.now()) / 1000) : 0;
    if (left < 1) fail_('otp_expired');
    if (o.h !== codeHash_(key, email, String(code))) {
      if (++o.n >= MAX_TRIES) C.remove(key); else C.put(key, JSON.stringify(o), left);
      fail_('otp_expired');
    }
    C.remove(key);
  });
}
