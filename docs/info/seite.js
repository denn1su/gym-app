'use strict';
{
  // Gibt es EISEN einmal in den Stores, kommen hier die Adressen hinein. Solange sie leer sind, zeigt die Seite keine Store-Knöpfe.
  const STORE = { android: '', iphone: '' };
  const ADRESSE = 'https://denn1su.github.io/gym-app/info/';
  const $ = x => document.querySelector(x), u = navigator.userAgent;
  const android = /Android/.test(u), iphone = /iP(hone|ad|od)/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // Browser in Instagram, TikTok und Co. können nichts installieren.
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|Bytedance|TikTok|Snapchat|LinkedInApp|Pinterest|; wv\)/.test(u) || (iphone && !/Safari\//.test(u));
  const chrome = android && !inApp && /Chrome\//.test(u) && !/EdgA|OPR|SamsungBrowser|Firefox/.test(u);
  const safari = iphone && !inApp && /Version\/[\d.]+.*Safari/.test(u) && !/CriOS|FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo|GSA/.test(u);

  // Vom Home-Bildschirm geöffnet: Dann ist die App gemeint, nicht diese Seite.
  if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) location.replace('../');

  const sag = t => { const m = $('#meldung'); m.textContent = t; m.hidden = !t; };
  const zeigLink = () => { $('#link').hidden = false; };

  for (const e of document.querySelectorAll('[data-store]')) {
    const url = STORE[e.dataset.store]; if (!url) continue;
    const a = document.createElement('a'); a.className = 'knopf'; a.href = url; a.textContent = e.dataset.store === 'android' ? 'Bei Google Play' : 'Im App Store'; e.append(a); e.hidden = false;
  }

  if (android || iphone) {
    const fremd = $(android ? '#iphone' : '#android'), k = $('#andere'); fremd.classList.add('zweit');
    k.textContent = android ? 'Anleitung für iPhone zeigen' : 'Anleitung für Android zeigen'; k.hidden = false;
    k.addEventListener('click', () => { fremd.classList.remove('zweit'); k.hidden = true; });
    if (inApp) sag(`Du siehst diese Seite gerade in einer anderen App, dort geht das Installieren nicht. Öffne sie in ${android ? 'Chrome' : 'Safari'}: Kopier den Link und füg ihn dort oben ein.`);
    else if (iphone && !safari) sag('Am einfachsten geht es in Safari. Kopier den Link und füg ihn dort oben ein.');
    else if (android && !chrome) sag('Dieser Browser legt oft nur eine Verknüpfung an. Kopier den Link und öffne ihn in Chrome.');
    // In Chrome oder Safari ist der erste Schritt schon erledigt.
    if (chrome) $('#android li').remove();
    if (safari) $('#iphone li').remove();
    if (!chrome && !safari) zeigLink();
  } else document.body.classList.add('rechner');

  // Android: Bietet der Browser das Installieren an, reicht ein Tipp.
  let angebot = null; const ja = $('#instJa');
  const frag = async () => {
    const e = angebot; if (!e) return; angebot = null;
    await e.prompt(); const w = await e.userChoice;
    if (w.outcome !== 'accepted') { ja.hidden = true; $('#android ol').hidden = false; }
  };
  if (android) {
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); angebot = e; ja.hidden = false; $('#android ol').hidden = true; });
    addEventListener('appinstalled', () => { angebot = null; ja.hidden = true; $('#android ol').hidden = true; sag('EISEN wird installiert. Öffne es gleich über das neue Symbol auf deinem Handy.'); $('#meldung').scrollIntoView({ block: 'center' }); });
  }
  ja.addEventListener('click', frag);
  document.querySelectorAll('[data-inst]').forEach(a => a.addEventListener('click', e => { if (angebot) { e.preventDefault(); frag(); } }));

  $('#kopier').addEventListener('click', async e => {
    const k = e.currentTarget;
    try { await navigator.clipboard.writeText(ADRESSE); k.textContent = 'Link kopiert'; }
    catch (err) { const s = document.createElement('p'); s.className = 'adr'; s.textContent = ADRESSE; k.replaceWith(s); getSelection().selectAllChildren(s); }
  });

  // Die Kontaktadresse steht nur an einer Stelle, in der App.
  $('#kontakt').addEventListener('click', async e => {
    const k = e.currentTarget; k.disabled = true; let mail = '';
    try { const m = (await (await fetch('../')).text()).match(/EISEN_OWNER = \{[^}]*mail: '([\w.+-]+@[\w.-]+)'/); mail = m ? m[1] : ''; } catch (err) {}
    k.hidden = true;
    if (mail) { const a = document.createElement('a'); a.href = 'mailto:' + mail; a.textContent = mail; $('#mail').append(a); }
    else $('#mail').textContent = 'Den Kontakt findest du in der App unter „Mehr“, „Datenschutz“.';
  });
}
