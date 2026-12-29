// Playwright für die Tests: Die Tour, die sich sonst beim ersten Öffnen zeigt, gilt als erledigt, die Frage nach den Freigaben für Freunde als gestellt. Nur tour.js und freigaben.js nehmen Playwright direkt.
const pw = require('playwright'), start = pw.chromium.launch.bind(pw.chromium);
const chromium = { launch: async o => {
  const b = await start(o), neu = b.newContext.bind(b);
  b.newContext = async o => { const c = await neu(o); await c.addInitScript(() => { try { localStorage.setItem('eisen.tour', '{"ok":1}'); sessionStorage.setItem('eisen.freigabefrage', '1'); } catch (e) {} }); return c; };
  return b;
} };
module.exports = { ...pw, chromium, devices: pw.devices };
