// Playwright für die Tests: Die Tour, die sich sonst beim ersten Öffnen zeigt, gilt als erledigt, die Fragen nach den Freigaben für Freunde und nach der Tagesform als gestellt. Ferrito in 3D ist aus (in Software zu langsam, dann zeichnet die App die fertigen Bilder; der Service Worker bekommt eine leere Datei, sonst installiert er sich nicht), außer mit newContext({ k3: true }). Die Sprache ist Deutsch, wenn der Test keine andere setzt. Nur tour.js und freigaben.js nehmen Playwright direkt.
// Kein Test erreicht die echte Anmeldung, Datenbank oder das Mail-Skript, auch wenn auf dem Port versehentlich docs/ ohne den Emulator liegt.
const ECHT = /^https:\/\/((identitytoolkit|securetoken|firestore)\.googleapis\.com|script\.google\.com|script\.googleusercontent\.com)\//;
const sperre = c => c.route(ECHT, r => { console.log('GESPERRT: Ein Test wollte an die echte App, ' + new URL(r.request().url()).hostname); return r.abort(); });
const pw = require('playwright'), start = pw.chromium.launch.bind(pw.chromium);
const chromium = { launch: async o => {
  const b = await start(o), neu = b.newContext.bind(b);
  b.newContext = async ({ k3, ...o } = {}) => { const c = await neu(o); await sperre(c); if (!k3) await c.route('**/kilo3d.js*', r => r.request().serviceWorker() ? r.fulfill({ contentType: 'text/javascript', body: 'throw 0' }) : r.abort()); await c.addInitScript(() => { try { if (!localStorage.getItem('eisen.sprache')) localStorage.setItem('eisen.sprache', 'de'); localStorage.setItem('eisen.tour', '{"ok":1}'); sessionStorage.setItem('eisen.freigabefrage', '1'); sessionStorage.setItem('eisen.form', '9e15'); } catch (e) {} }); return c; };
  return b;
} };
module.exports = { ...pw, chromium, sperre, devices: pw.devices };
