// Playwright für die Tests: Die Tour, die sich sonst beim ersten Öffnen zeigt, gilt als erledigt. Nur tour.js nimmt Playwright direkt.
const pw = require('playwright'), start = pw.chromium.launch.bind(pw.chromium);
const chromium = { launch: async o => {
  const b = await start(o), neu = b.newContext.bind(b);
  b.newContext = async o => { const c = await neu(o); await c.addInitScript(() => { try { localStorage.setItem('eisen.tour', '{"ok":1}'); } catch (e) {} }); return c; };
  return b;
} };
module.exports = { ...pw, chromium, devices: pw.devices };
