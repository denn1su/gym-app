// Zwei Tipps: Alles unter „Mehr“ ist von jeder Hauptseite mit zwei Tipps erreichbar, zurück geht es dorthin, wo man herkam. Aufruf wie kalender.js, Anleitung in der README.
const { chromium } = require('./pw');
const A = require('assert');
const URL = process.env.APP || 'http://localhost:8098/';
const TABS = { home: 'home', plans: 'plans', history: 'history', friends: 'friends', tools: 'tools' };
// Wohin jeder Punkt führt: Überschrift der Seite oder des Fensters
const ZIEL = { 'Live-Training': 'friends', Duelle: 'duell', 'Monats-Challenge': 'challenge', 'Leichte Woche': 'Leichte Woche', Tagesform: 'Wie bist du drauf?', 'Geräte-Notizen': 'Geräte-Notizen', 'Technik-Tipps': 'Technik-Tipps', 'Blockierte Personen': 'friends', 'Jetzt trainieren': 'Was trainierst du?', 'Training planen': 'Training planen', Nachtragen: 'Was hast du trainiert?', 'Cardio eintragen': 'cardio', 'Neuer Plan': 'Neuer Plan', 'Kalorien zählen': 'food', 'Essen eintragen': 'fadd', 'Essen nachtragen': 'fadd', 'Barcode scannen': 'Barcode', 'Kalorien heute': 'food', 'Meine Gerichte': 'dishes', Tagesziel: 'diet', 'Kreatin, Eiweiß, Wasser': 'push', Level: 'level', Kraftwerte: 'werte', 'Dein Ferrito': 'kilo', Fortschritt: 'stats', 'Rückblick': 'rueck', Fotos: 'fotos', Muskeln: 'stats', 'Gewicht eintragen': 'stats', Messwerte: 'Messwerte eintragen', Scheibenrechner: 'plates', 'Aufwärmen': 'plates', Maximalkraft: 'orm', Pausentimer: 'timer', 'Meine Daten': 'me', Gesundheit: 'Gesundheit', Profil: 'tools', 'Was Freunde sehen': 'shares', Mitteilungen: 'push', Einstellungen: 'settings', Sprache: 'settings', 'Daten sichern': 'backup', Anmelden: 'account', Datenschutz: 'Datenschutz', 'So geht Eisento': 'tour' };
(async () => {
  const b = await chromium.launch();
  for (const [width, height] of [[320, 568], [390, 844]]) {
    const c = await b.newContext({ viewport: { width, height }, serviceWorkers: 'block', locale: 'de-DE', hasTouch: true, reducedMotion: 'reduce' });
    const p = await c.newPage(), errs = []; p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await p.evaluate(() => EISEN.A.useTpl({ v: 0 }));
    const frei = () => p.evaluate(() => { EISEN.closeSheet(true); EISEN.A.tab({ v: 'home' }); });
    const wo = () => p.evaluate(() => { const h = document.querySelector('#bd h3'); return h ? h.textContent : EISEN.UI.r; });
    let n = 0;
    const alle = async () => {
      await p.click('.tabs [data-a=alles]'); const namen = await p.locator('#bd [data-a=alGo]').evaluateAll(l => l.map(x => x.dataset.n)); A.equal(await p.locator('#bd .fach button').count(), 6, 'sechs runde Felder'); A.equal(new Set(namen).size, namen.length);
      A(await p.evaluate(() => { const s = document.querySelector('#bd .sheet'); return s.scrollWidth <= s.clientWidth && [...s.querySelectorAll('.alles button')].every(x => x.offsetHeight >= 44 && x.scrollWidth <= x.clientWidth) && [...s.querySelectorAll('.fach span')].every(x => x.scrollWidth <= x.parentNode.clientWidth) && s.getBoundingClientRect().bottom <= document.querySelector('.tabs').getBoundingClientRect().top + 64; }), 'Fenster passt nicht');
      await frei();
      for (const t of Object.keys(TABS)) for (const name of namen) {
        A(ZIEL[name], 'Punkt ohne Ziel im Test: ' + name);
        await p.evaluate(() => EISEN.closeSheet(true)); if (await p.locator('.tabs').count() === 0) await frei();
        if (t === 'tools') { await frei(); await p.click('.pb'); } else await p.click(`.tabs [data-v=${t}]`);
        await p.click('.tabs [data-a=alles]'); await p.click(`#bd [data-n="${name}"]`);
        await p.waitForFunction(z => { const h = document.querySelector('#bd h3'); return (h ? h.textContent : EISEN.UI.r) === z; }, ZIEL[name]).catch(async () => A.equal(await wo(), ZIEL[name], `${t}: ${name}`));
        // Zurück auf die Seite, von der man kam
        if (['level', 'cardio', 'werte', 'rueck', 'fotos', 'food', 'plates', 'settings', 'push', 'shares', 'me'].includes(ZIEL[name])) { await p.click('[data-a=back]'); A.equal(await wo(), t, `zurück von ${name}`); }
        n++; if (ZIEL[name] === 'tour') { await p.click('[data-a=toEnd]'); }
      }
    };
    await alle(); await frei();
    // Der Knopf in der Mitte öffnet und schließt, die Leiste bleibt davor bedienbar
    await p.click('.tabs .mitte'); await p.click('.tabs .mitte'); A.equal(await p.locator('#bd').count(), 0); await p.click('.tabs .mitte'); await p.click('.tabs [data-v=friends]'); A.equal(await wo(), 'friends'); await frei();
    // Startseite: Level und Kalorien stehen ohne Suchen da
    A.equal(await p.locator('.stand .lvz').count(), 1); A.match(await p.textContent('.stand'), /Kalorien.*einrichten/s); A.equal(await p.getAttribute('.hero .lvm .lvs', 'aria-label'), 'Level 1, Neuling, Roheisen');
    A(await p.evaluate(() => document.querySelector('.stand').getBoundingClientRect().bottom + scrollY) < 1.3 * height);
    await p.click('.stand [data-v=food]'); A.equal(await wo(), 'food');
    await p.evaluate(() => { EISEN.V; const s = JSON.parse(__eisenExport()); s.diet = { ...s.diet, on: true, kcal: 2200, prot: 150 }; s.updatedAt = Date.now() + 1000; localStorage.setItem('eisen.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; });
    await p.reload(); await p.waitForSelector('.stand'); A.match(await p.textContent('.stand'), /0 kcal/); await alle();
    // Unterseite einer Unterseite: Mitteilungen aus den Einstellungen führen dorthin zurück
    await frei(); await p.click('.pb'); await p.click('main [data-v=settings]'); await p.click('main [data-v=push]'); await p.click('[data-a=back]'); A.equal(await wo(), 'settings');
    // Aus einer Unterseite heraus geht es ebenso
    await p.click('.tabs [data-a=alles]'); await p.locator('#bd [data-a=alGo]').filter({ hasText: 'Level' }).click(); await p.waitForFunction(() => EISEN.UI.r === 'level'); await p.click('[data-a=back]'); A.equal(await wo(), 'tools');
    // Ungespeichertes in „Meine Daten“ bleibt erhalten
    await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-v=me]'); await p.fill('#meH', '181'); await p.click('.tabs [data-a=alles]'); await p.locator('#bd [data-a=alGo]').filter({ hasText: 'Scheibenrechner' }).click(); await p.waitForFunction(() => EISEN.UI.r === 'plates'); A.equal(JSON.parse(await p.evaluate(() => __eisenExport())).me.h, 181);
    // Plan: Aktionen stehen offen auf der Seite
    await p.click('.tabs [data-v=plans]'); await p.click('.kach button'); A.equal(await p.locator('main .menu [data-a=sharePlan]').count(), 1); A.equal(await p.locator('main .menu [data-a=delPlan]').count(), 1); await p.click('main [data-a=sharePlan]'); A.equal(await wo(), 'Plan teilen');
    A.deepEqual(errs, []); await c.close(); console.log(`ok   ${width} px: ${n} Wege mit zwei Tipps`);
  }
  await b.close(); console.log('OK');
})().catch(e => { console.error(e.message); process.exit(1); });
