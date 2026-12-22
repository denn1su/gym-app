// Konto, Profil, Freunde und geteilte Pläne. Nutzt die Bausteine aus index.html (window.EISEN).
// Der Trainingsverlauf wird hier nie übertragen, er bleibt auf dem Gerät.
(function () {
'use strict';
const E = window.EISEN, C = window.EISEN_CONFIG || {};
if (!E || !C.url || !C.key) return;
const { V, A, UI, TITLES, SUB, P, $, esc, ic, sheet, closeSheet, ask, toast, go, render } = E;

/* ================= Verbindung ================= */
const SKEY = 'eisen.session';
let ses = null;
try { ses = JSON.parse(localStorage.getItem(SKEY)); } catch (e) {}
function setSes(d) {
  ses = d ? { at: d.access_token, rt: d.refresh_token, exp: Date.now() + (d.expires_in || 3600) * 1000, email: d.user ? d.user.email : ses && ses.email } : null;
  try { ses ? localStorage.setItem(SKEY, JSON.stringify(ses)) : localStorage.removeItem(SKEY); } catch (e) {}
}
class ApiError extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }
async function http(path, { method = 'POST', body, token } = {}) {
  let r;
  try {
    r = await fetch(C.url + path, {
      method, cache: 'no-store', referrerPolicy: 'no-referrer',
      headers: { apikey: C.key, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e) { throw new ApiError('offline', 0); }
  const t = await r.text(); let d = null;
  try { d = t ? JSON.parse(t) : null; } catch (e) {}
  if (!r.ok) throw new ApiError((d && (d.error_code || d.message || d.code || d.msg)) || 'error', r.status);
  return d;
}
let refreshing = null;
function refresh() {
  // Nur ein Tab und nur ein Aufruf erneuert: das Erneuerungs-Token gilt genau einmal.
  const run = async () => {
    try { const s = JSON.parse(localStorage.getItem(SKEY)); if (s && s.rt !== ses.rt) ses = s; } catch (e) {}
    if (ses.exp - 60e3 > Date.now()) return;
    try { setSes(await http('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: ses.rt } })); }
    catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) { signedOut(); throw new ApiError('not_signed_in', 401); } throw e; }
  };
  if (!refreshing) refreshing = (navigator.locks ? navigator.locks.request(SKEY, run) : run()).finally(() => { refreshing = null; });
  return refreshing;
}
async function token() {
  if (!ses) throw new ApiError('not_signed_in', 401);
  if (ses.exp - 60e3 <= Date.now()) await refresh();
  if (!ses) throw new ApiError('not_signed_in', 401);
  return ses.at;
}
async function rpc(fn, args = {}) {
  try { return await http('/rest/v1/rpc/' + fn, { body: args, token: await token() }); }
  catch (e) { if (e.status === 401 || e.code === 'not_signed_in') { signedOut(); throw new ApiError('not_signed_in', 401); } throw e; }
}

const MSG = {
  offline: 'Keine Verbindung. Bitte prüfe dein Internet.',
  not_signed_in: 'Bitte melde dich neu an.',
  invalid_credentials: 'E-Mail oder Passwort stimmt nicht.',
  email_not_confirmed: 'Bitte bestätige zuerst deine E-Mail.',
  otp_expired: 'Der Code ist falsch oder abgelaufen.',
  weak_password: 'Dieses Passwort ist zu schwach.',
  same_password: 'Nimm bitte ein anderes Passwort als bisher.',
  email_address_invalid: 'Diese E-Mail-Adresse ist ungültig.',
  over_email_send_rate_limit: 'Zu viele E-Mails. Bitte warte kurz.',
  over_request_rate_limit: 'Zu viele Versuche. Bitte warte kurz.',
  username_invalid: 'Benutzername: 3 bis 20 Zeichen, nur a–z, 0–9 und _.',
  username_taken: 'Dieser Benutzername ist schon vergeben.',
  too_young: 'EISEN-Konten gibt es ab 16 Jahren.',
  bio_too_long: 'Die Bio darf höchstens 200 Zeichen haben.',
  consent_missing: 'Bitte bestätige Alter und Datennutzung.',
  no_profile: 'Bitte lege zuerst dein Profil an.',
  not_found: 'Nicht gefunden.',
  self: 'Das bist du selbst.',
  already_friends: 'Ihr seid schon befreundet.',
  not_friends: 'Ihr seid nicht mehr befreundet.',
  reauth_required: 'Bitte melde dich zum Löschen neu an.',
};
const msg = c => MSG[c] || (c === 'too_many' ? 'Zu viele auf einmal. Bitte später noch einmal.' : 'Das hat nicht geklappt. Bitte versuch es noch einmal.');

/* ================= Zustand ================= */
const X = { step: 'login', email: '', prof: undefined, fr: null, inbox: [], err: '', loading: false };
function signedOut() { setSes(null); Object.assign(X, { step: 'login', prof: undefined, fr: null, inbox: [], err: '' }); if (here()) render(); }
const here = () => UI.r === 'account' || UI.r === 'friends';
async function load() {
  if (X.loading || !ses) return;
  X.loading = true; X.err = '';
  try {
    X.prof = await rpc('my_profile');
    if (X.prof) { [X.fr, X.inbox] = await Promise.all([rpc('my_friends'), rpc('my_inbox')]); }
  } catch (e) { X.err = msg(e.code); }
  X.loading = false;
  if (here() && !$('#bd')) render();
}
// Sperrt den Knopf während der Anfrage und zeigt Fehler direkt darunter.
async function run(btn, fn) {
  if (btn && btn.disabled) return;
  // Der Dialog liegt über der Seite, deshalb gilt das Fehlerfeld des eigenen Formulars.
  const f = btn && btn.closest('form'), box = () => f && f.isConnected ? $('#acErr', f) : null;
  if (box()) box().textContent = '';
  if (btn) btn.disabled = true;
  try { await fn(); }
  catch (e) { const t = msg(e.code), b = box(); if (b) b.textContent = t; else toast(t); }
  if (btn) btn.disabled = false;
}
const fail = c => { throw new ApiError(c); };
const val = id => { const i = $('#' + id); return i ? i.value : ''; };

/* ================= Ansichten ================= */
P.user = '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.5-7 8-7s8 2 8 7"/>';
P.users = '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4.5 3-6 7-6s7 1.5 7 6"/><path d="M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.5.8 4 2.5 4 5.5"/>';
TITLES.account = 'Konto'; TITLES.friends = 'Freunde'; SUB.account = 'tools'; SUB.friends = 'tools';

const errBox = '<p id="acErr" role="alert" style="color:var(--bad);min-height:22px;margin-top:10px;font-weight:500"></p>';
const fld = (l, id, attrs, v = '') => `<label class="field" style="display:block"><span>${l}</span><input id="${id}" ${attrs} value="${esc(v)}"></label>`;
const pw = (l, id, ac) => fld(l, id, `type="password" autocomplete="${ac}" maxlength="72"`);
const mail = () => fld('E-Mail', 'acMail', 'type="email" autocomplete="email" autocapitalize="none" maxlength="254"', X.email);
const pri = l => `<button class="btn pri full" type="submit" style="margin-top:4px">${l}</button>`;
const link = (s, l) => `<button class="btn ghost full" type="button" style="margin-top:8px" data-a="acStep" data-v="${s}">${l}</button>`;
const form = (a, h) => `<form class="card" data-form="${a}" novalidate>${h}</form>`;
const head = (t, s) => `<div class="h-l">${t}</div><p class="mu" style="margin-top:6px">${s}</p>`;

const STEP = {
  login: () => form('login', head('Anmelden', 'Dein Trainingsverlauf bleibt auch mit Konto nur auf deinem Gerät.') + mail() + pw('Passwort', 'acPw', 'current-password') + errBox + pri('Anmelden') + link('signup', 'Neues Konto erstellen') + link('forgot', 'Passwort vergessen')),
  signup: () => form('signup', head('Konto erstellen', 'Wir schicken dir einen 6-stelligen Code zur Bestätigung.') + mail() + pw('Passwort (mindestens 10 Zeichen)', 'acPw', 'new-password') + pw('Passwort wiederholen', 'acPw2', 'new-password') + errBox + pri('Code anfordern') + link('login', 'Ich habe schon ein Konto')),
  code: () => form('code', head('Code eingeben', `Wenn für <b style="color:var(--tx)">${esc(X.email)}</b> noch kein Konto besteht, ist dein Code unterwegs. Schau auch im Spam-Ordner nach.`) + codeFld() + errBox + pri('Bestätigen') + `<button class="btn ghost full" type="button" style="margin-top:8px" data-a="acResend">Code neu senden</button>` + link('login', 'Zur Anmeldung')),
  forgot: () => form('forgot', head('Passwort vergessen', 'Du bekommst einen 6-stelligen Code per E-Mail.') + mail() + errBox + pri('Code anfordern') + link('login', 'Zurück')),
  reset: () => form('reset', head('Neues Passwort', `Wenn es ein Konto für <b style="color:var(--tx)">${esc(X.email)}</b> gibt, ist dein Code unterwegs.`) + codeFld() + pw('Neues Passwort (mindestens 10 Zeichen)', 'acPw', 'new-password') + pw('Passwort wiederholen', 'acPw2', 'new-password') + errBox + pri('Passwort speichern') + link('login', 'Zurück')),
};
const codeFld = () => fld('6-stelliger Code', 'acCode', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6" class="num" style="font:800 34px var(--fd);letter-spacing:.35em;text-align:center"');
const sel = (id, l, v, o) => `<label class="field" style="display:block"><span>${l}</span><select id="${id}"><option value="">Keine Angabe</option>${o.map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const chk = (id, l, on) => `<label style="display:flex;gap:12px;align-items:flex-start;margin-top:14px"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} style="width:24px;height:24px;flex:none;accent-color:var(--acc)"><span>${l}</span></label>`;
function profForm(p) {
  const n = !p; p = p || {};
  return form('profile', head(n ? 'Dein Profil' : 'Profil', 'Freunde sehen deinen Benutzernamen und die Bio nur, wenn du sie freigibst. Alles andere siehst nur du.') +
    fld('Benutzername', 'pfName', 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20"', p.username) +
    `<label class="field" style="display:block"><span>Bio</span><textarea id="pfBio" maxlength="200" rows="3">${esc(p.bio)}</textarea></label>` + chk('pfShare', 'Bio für Freunde freigeben', p.share_bio) +
    fld('Geburtsjahr (optional)', 'pfYear', 'inputmode="numeric" maxlength="4"', p.birth_year) +
    sel('pfGoal', 'Ziel', p.goal, [['muskelaufbau', 'Muskelaufbau'], ['kraft', 'Kraft'], ['abnehmen', 'Abnehmen'], ['fitness', 'Fitness']]) +
    sel('pfExp', 'Erfahrung', p.experience, [['einsteiger', 'Einsteiger'], ['fortgeschritten', 'Fortgeschritten'], ['profi', 'Profi']]) +
    (n ? chk('pfOk', 'Ich bin mindestens 16 und einverstanden, dass E-Mail, Profil, Freundschaften und geteilte Pläne für mein Konto gespeichert werden.') : '') +
    errBox + pri(n ? 'Profil anlegen' : 'Speichern'));
}
const wait = () => X.err ? `<div class="empty">${esc(X.err)}</div><button class="btn full" style="margin-top:12px" data-a="acReload">Erneut versuchen</button>` : '<div class="empty">Lädt …</div>';

V.account = () => {
  if (!ses) return STEP[X.step]();
  if (X.prof === undefined) { load(); return wait(); }
  if (!X.prof) return profForm(null) + `<button class="btn ghost full" style="margin-top:12px" data-a="acOut">Abmelden</button>` + danger();
  return `<button class="tool" data-a="sub" data-v="friends"><div class="ic">${ic('users')}</div><div class="grow"><b>Freunde</b><small>Pläne teilen und empfangen</small></div>${ic('right')}</button><div style="height:12px"></div>` + profForm(X.prof) +
    `<div class="lbl">Konto</div><div class="card"><p class="mu" style="margin-bottom:12px;overflow-wrap:anywhere">${esc(ses.email)}</p><button class="btn full" data-a="acOut">Abmelden</button></div>` + danger();
};
const danger = () => `<button class="btn bad full" style="margin-top:12px" data-a="acDel">${ic('trash')} Konto löschen</button>`;

const person = (f, btns) => `<div class="card" style="padding:12px 14px"><div class="row"><div class="grow"><div class="h-m" style="text-transform:none">${esc(f.username)}</div>${f.bio ? `<div class="mu" style="font-size:15px;overflow-wrap:anywhere">${esc(f.bio)}</div>` : ''}</div>${btns}</div></div>`;
V.friends = () => {
  if (!ses || X.prof === null) return `<div class="empty">Melde dich an, um Freunde hinzuzufügen und Pläne zu teilen.</div><button class="btn pri full" style="margin-top:12px" data-a="sub" data-v="account">Zum Konto</button>`;
  if (!X.fr) { load(); return wait(); }
  const { friends, incoming, outgoing } = X.fr;
  let h = form('add', `<div class="h-m">Freund hinzufügen</div>` + fld('Benutzername', 'frName', 'autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="20"') + errBox + pri('Anfrage senden'));
  if (X.inbox.length) h += `<div class="lbl">Pläne für dich</div><div class="list">${X.inbox.map(p => `<div class="card"><div class="h-m">${esc(p.name)}</div><p class="mu" style="margin:4px 0 12px">von ${esc(p.from)}</p><div class="two"><button class="btn ghost sm" data-a="ibDel" data-v="${esc(p.id)}">Ablehnen</button><button class="btn pri sm" data-a="ibAdd" data-v="${esc(p.id)}">Übernehmen</button></div></div>`).join('')}</div>`;
  if (incoming.length) h += `<div class="lbl">Anfragen</div><div class="list">${incoming.map(f => person(f, `<button class="ib" data-a="frAns" data-v="${esc(f.id)}" data-y="" aria-label="${esc(f.username)} ablehnen">${ic('x')}</button><button class="ib" style="color:var(--acc)" data-a="frAns" data-v="${esc(f.id)}" data-y="1" aria-label="${esc(f.username)} annehmen">${ic('check')}</button>`)).join('')}</div>`;
  h += `<div class="lbl">Deine Freunde</div>` + (friends.length ? `<div class="list">${friends.map(f => person(f, `<button class="ib" data-a="frDel" data-v="${esc(f.id)}" aria-label="${esc(f.username)} entfernen">${ic('trash')}</button>`)).join('')}</div>` : '<div class="empty">Noch keine Freunde. Frag nach dem Benutzernamen deines Gym Bros.</div>');
  if (outgoing.length) h += `<div class="lbl">Gesendet</div><div class="list">${outgoing.map(f => person(f, '<span class="tag">Offen</span>')).join('')}</div>`;
  return h;
};

/* ================= Aktionen ================= */
const goodPw = () => { if (val('acPw').length < 10) fail('weak_password'); if (val('acPw') !== val('acPw2')) { const e = new ApiError('pw2'); MSG.pw2 = 'Die Passwörter sind nicht gleich.'; throw e; } };
const takeMail = () => { X.email = val('acMail').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(X.email)) fail('email_address_invalid'); };
const code = () => { const c = val('acCode').replace(/\D/g, ''); if (c.length !== 6) fail('otp_expired'); return c; };
const step = s => { X.step = s; go('account'); };
const F = {
  async login() {
    takeMail();
    try { setSes(await http('/auth/v1/token?grant_type=password', { body: { email: X.email, password: val('acPw') } })); }
    catch (e) { if (e.code === 'email_not_confirmed') { step('code'); await http('/auth/v1/resend', { body: { type: 'signup', email: X.email } }).catch(() => {}); return; } throw e; }
    X.prof = undefined; X.fr = null; go('account');
  },
  async signup() { takeMail(); goodPw(); await http('/auth/v1/signup', { body: { email: X.email, password: val('acPw') } }); step('code'); },
  async code() { setSes(await http('/auth/v1/verify', { body: { type: 'email', email: X.email, token: code() } })); X.prof = undefined; go('account'); },
  async forgot() { takeMail(); await http('/auth/v1/recover', { body: { email: X.email } }); step('reset'); },
  async reset() {
    const c = X.rec ? '' : code(); goodPw();
    // Der Code gilt nur einmal: scheitert danach das Passwort, wird nicht erneut nach ihm gefragt.
    if (!X.rec) X.rec = await http('/auth/v1/verify', { body: { type: 'recovery', email: X.email, token: c } });
    await http('/auth/v1/user', { method: 'PUT', body: { password: val('acPw') }, token: X.rec.access_token });
    setSes(X.rec); X.rec = null;
    await http('/auth/v1/logout?scope=others', { token: ses.at }).catch(() => {});
    X.prof = undefined; toast('Passwort geändert'); go('account');
  },
  async profile() {
    const y = val('pfYear').trim(), fresh = !X.prof;
    if (y && !/^\d{4}$/.test(y)) { MSG.year = 'Bitte gib das Geburtsjahr vierstellig ein.'; fail('year'); }
    const r = await rpc('save_profile', { p_username: val('pfName'), p_bio: val('pfBio'), p_share_bio: $('#pfShare').checked, p_birth_year: y ? +y : null, p_goal: val('pfGoal') || null, p_experience: val('pfExp') || null, p_consent: fresh ? $('#pfOk').checked : false });
    if (r !== 'ok') fail(r);
    X.prof = undefined; X.fr = null; toast('Gespeichert'); render();
  },
  async add() {
    const r = await rpc('add_friend', { p_username: val('frName') });
    if (r === 'not_found') { MSG.nouser = 'Diesen Benutzernamen gibt es nicht.'; fail('nouser'); }
    if (r !== 'sent' && r !== 'accepted') fail(r);
    toast(r === 'accepted' ? 'Ihr seid jetzt befreundet' : 'Anfrage gesendet'); X.fr = null; render();
  },
  async del() {
    const r1 = await http('/auth/v1/token?grant_type=password', { body: { email: ses.email, password: val('delPw') } });
    setSes(r1);
    const r = await rpc('delete_my_account'); if (r !== 'ok') fail(r);
    closeSheet(true); signedOut(); toast('Konto gelöscht'); go('account');
  },
};
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return;
  e.preventDefault(); run(f.querySelector('[type=submit]'), F[f.dataset.form]);
});
A.acStep = d => { X.rec = null; const m = $('#acMail'); if (m) X.email = m.value.trim(); step(d.v); };
A.acReload = () => { X.err = ''; load(); render(); };
A.acResend = (d, b) => run(b, async () => { await http('/auth/v1/resend', { body: { type: 'signup', email: X.email } }); toast('Code gesendet'); });
A.acOut = async () => { const t = ses && ses.at; signedOut(); go('account'); if (t) await http('/auth/v1/logout?scope=local', { token: t }).catch(() => {}); };
A.acDel = () => sheet('Konto löschen', form('del', `<p>Profil, Freundschaften und geteilte Pläne werden sofort und endgültig gelöscht. Deine Trainings und Pläne auf diesem Gerät bleiben.</p>` + pw('Zur Sicherheit: dein Passwort', 'delPw', 'current-password') + errBox + `<button class="btn bad full" type="submit">Endgültig löschen</button>`));
const act = (fn, args, done) => async (d, b) => run(b, async () => { const r = await rpc(fn, args(d)); if (r !== 'ok') fail(r); if (done) toast(done(d)); X.fr = null; render(); });
A.frAns = act('answer_friend', d => ({ p_id: d.v, p_accept: !!d.y }), d => d.y ? 'Ihr seid jetzt befreundet' : 'Abgelehnt');
A.ibDel = act('remove_shared_plan', d => ({ p_id: d.v }), () => 'Abgelehnt');
A.frDel = async d => {
  const f = X.fr.friends.find(x => x.id === d.v); if (!f) return;
  if (await ask(`„${esc(f.username)}“ aus deinen Freunden entfernen?`, 'Entfernen', true)) run(null, async () => { await rpc('remove_friend', { p_id: d.v }); X.fr = null; render(); });
};
A.ibAdd = (d, b) => run(b, async () => {
  const p = X.inbox.find(x => x.id === d.v); if (!p) return;
  E.importPlan({ ...p.payload, n: p.name });
  X.inbox = X.inbox.filter(x => x !== p); X.fr = null;
  toast('Plan übernommen'); render();
  await rpc('remove_shared_plan', { p_id: p.id });
});
A.shareTo = d => {
  if (!ses) { closeSheet(true); go('account'); return; }
  run(null, async () => {
    X.fr = await rpc('my_friends');
    const fs = X.fr.friends;
    sheet('An Freund senden', fs.length ? `<div class="menu">${fs.map(f => `<button data-a="shareGo" data-v="${esc(d.v)}" data-f="${esc(f.id)}">${ic('user')}${esc(f.username)}</button>`).join('')}</div>` : `<p class="mu" style="margin-bottom:14px">Du hast noch keine Freunde hinzugefügt.</p><button class="btn pri full" data-a="toFriends">Freunde hinzufügen</button>`);
  });
};
A.toFriends = () => { closeSheet(true); go('friends'); };
A.shareGo = (d, b) => run(b, async () => {
  const p = E.planPayload(d.v);
  const r = await rpc('share_plan', { p_friendship: d.f, p_name: p.n, p_payload: p }); if (r !== 'ok') fail(r);
  closeSheet(true); toast('Plan gesendet');
});

E.shareMenu = id => `<button data-a="shareTo" data-v="${esc(id)}">${ic('users')}An Freund senden</button>`;
const tools = V.tools;
V.tools = () => {
  const t = (r, i, l, s) => `<button class="tool" data-a="sub" data-v="${r}"><div class="ic">${ic(i)}</div><div class="grow"><b>${l}</b><small>${s}</small></div>${ic('right')}</button>`;
  return `<div class="list" style="margin-bottom:10px">${t('account', 'user', 'Konto', ses ? 'Profil und Sicherheit' : 'Anmelden oder registrieren')}${t('friends', 'users', 'Freunde', 'Pläne teilen und empfangen')}</div>` + tools();
};
const sub = A.sub;
// Freunde bei jedem Öffnen frisch laden.
A.sub = d => { if (d.v === 'friends') X.fr = null; sub(d); };
if (UI.r === 'tools') render();
})();
