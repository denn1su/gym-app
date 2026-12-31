// Filter für Hass, Drohungen und Sexuelles im Chat, in Namen und in der Bio. Er läuft nur auf dem Gerät: Chats sind verschlüsselt, der Server sieht keinen Text.
// Geladen von index.html und sw.js. EISENFILTER(text) ist true, wenn der Text etwas davon enthält, EISENFILTER(name, true) prüft strenger für Nutzernamen.
// Die Wörter stehen in ROT13, damit sie niemand aus Versehen liest: a wird n, b wird o. Neues Wort eintragen: klein, ohne Umlautpunkte und in ROT13,
// dann hier und in server/tests/filter.js einen Satz dazu, der erkannt wird, und einen harmlosen, der durchgeht. Danach die Nummer hinter filter.js? in index.html und sw.js erhöhen.
(() => {
  const klar = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
  // Ganze Wörter
  const GANZ = new Set(klar('artre artref artrea artreva artrevaara avttn avttnf avttnu avttnm xvxr xvxrf fcvp fcvpf puvax puvaxf tbbx tbbxf cnxv cnxvf genaal genaavrf genafr genafra mvtrhare mvtrharea xnanxr xnanxra xnanpxr xnanpxra fcnfg fcnfgv fcnfgvf fcnfgra fcnpxb fcnpxbf zbatbf uher uhera fpuynzcr fpuynzcra ahggr ahggra svpxra svpxre svpxg svpxfg sbgmr sbgmra jvpufre jvpufrea jvpufra jvkre jvkkre jvkn nefpuybpu nefpuybpure nefpuybrpure nefpusvpxre fpujnamyhgfpure ovgpu ovgpurf chffl chfflf chffvrf phag phagf juber juberf fyhg fyhgf pbpx pbpxf pbpxfhpxre nffubyr nffubyrf ergneqrq xlf ahqrf gvggra zvys zvysf xehccry xehrccry ibyyfcnfg nanyfrk oybjwbof unaqwbo phzfubg phzfubgf gvgf ubr ubrf uragnv').split(' '));
  // Anfang eines Worts
  const ANFANG = klar('enturnqf enturnq jrgonpx fpuyvgmnht xnzrygervore hagrezrafpu whqrafnh cbeab cbeauho cbeafgne cbeaf qvpxcvp tnatonat qrrcguebng snttbg alzcubzna ohzfra').split(' ');
  // Irgendwo im Wort
  const DRIN = klar('avttre uherafbua uherafbuar uherafbrua fpujhpugry zvfftroheg uheraxvaq xvaqresvpx xvaqrecbea puvyqcbea mvrtrasvpx zbgureshpx zhggresvpx oybjwbo nefpusvpx urvyuvgyre fvrturvy').split(' ');
  // Nur in Nutzernamen, irgendwo
  const NAME = klar('uvgyre shpx cbea avttn uvzzyre tbrooryf ubybpnhfg').split(' ');
  // Wortfolgen: * ist der Rest eines Worts, _ sind bis zu zwei Wörter dazwischen
  const FOLGE = new RegExp('(?:^| )(?:' + klar('svpx* qvpu|svpx* qrvar|svpx* rhpu|svpx* rher|qrvar zhggre svpxra|shpx lbh|shpx h|shpx lbhefrys|fhpx zl qvpx|fhpx zl pbpx|yhgfpu* zrva*|fpujnam yhgfpu*|qvpx cvp*|puvyq cbea*|trvyre fpujnam|qh artre|qh zbatb|qh oruvaqregre|ovfg qh oruvaqreg|lbh ergneq|lbh ner n ergneq|urvy uvgyre|fvrt urvy|whqra enhf|nhfynaqre enhf|nhfynraqre enhf|whqra iretnf*|iretnfg qvr|iretnfg nyyr|trube* iretnfg|trubre* iretnfg|whqra vaf tnf|no vaf tnf|qerpxvtr whqra|qerpxvtre whqr|qerpxvtre ghexr|qerpxvtre nenore|qerpxvtr nhfynaqre|qerpxvtre nhfynaqre|juvgr cbjre|tnf gur wrjf|xvyy nyy _ wrjf|xvyy nyy _ zhfyvzf|xvyy nyy _ tnlf|xvyy nyy _ oynpxf|qvegl wrj*|gbq qra whqra|gbq nyyra whqra|xvyy lbhefrys|xvyy hefrys|xvyy he frys|unat lbhefrys|arpx lbhefrys|tb xvyy _ frys|gbgr qvpu|gbrgr qvpu|gbgra jve qvpu|oevat qvpu qbpu hz|oevat qvpu raqyvpu hz|oevat qvpu fryofg hz|reunat qvpu|reunrat qvpu|unat qvpu nhs|unrat qvpu nhs|tru fgreora|tru _ fgreora qh|fgveo qh|ireerpx _ qh|qh fbyyfg fgreora|vpu fgrpu* qvpu _ no|vpu fpuyvgm* qvpu _ nhs|vpu znpu* qvpu xnyg|vpu xanyy* qvpu _ no|vpu refpuvrff* qvpu|vpu fpuynt* qvpu gbg|v jvyy xvyy lbh|v yy xvyy lbh|vyy xvyy lbh|v z tbvat gb xvyy lbh|v z tbaan xvyy lbh|vz tbaan xvyy lbh|vz tbvat gb xvyy lbh|v nz tbvat gb xvyy lbh|v jnag gb xvyy lbh|encr lbh|encr ure|iretrjnygvt* qvpu|iretrjnygvt* fvr|qvpu _ iretrjnygvt*').replace(/ _ /g, ' (?:[^ ]+ ){0,2}').replace(/\*/g, '[^ ]*') +
    // „Ich bring dich um“ ist eine Drohung, „Ich bring dich um 8 hin“ und „Das Training bringt dich um“ nicht.
    '|' + klar('vpu oevatr? qvpu hz') + '(?! [^ ]*[0-9]|(?: (?:halb|viertel|kurz|eins|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|elf|zwolf|die|den|das|punkt|ca|circa)(?: |$)))|' + klar('^oevat qvpu hz$') + ')(?= |$)');
  const VOR = /^(?:drecks?|scheiss|scheis|voll|kack)(?=.{4})/;
  const ZIFFER = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
  // Buchstaben aus anderen Schriften, die lateinischen gleichen
  const GLEICH = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', і: 'i', к: 'k', ı: 'i', ø: 'o', ß: 'ss' };
  const woerter = s => {
    s = s.toLowerCase().normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu, '').replace(/[аеорсхуікıøß]/g, c => GLEICH[c]);
    // Ziffern stehen nur mitten in einem Wort für Buchstaben. Gewichte und Uhrzeiten wie 100kg, 88 und 5x5 bleiben Zahlen.
    const l = (s.match(/[\p{L}\p{N}@$!]+/gu) || []).map(w => w.replace(/!+$/, '')).filter(Boolean).map(w => /^\p{L}/u.test(w) ? w.replace(/[013457@$!]/g, c => ZIFFER[c]) : w);
    // Einzeln getippte Buchstaben gehören zusammen
    const z = []; let e = [];
    const zu = () => { z.push(...(e.length > 3 ? [e.join('')] : e)); e = []; };
    l.forEach(w => { if (w.length === 1) e.push(w); else { zu(); z.push(w); } }); zu();
    return z;
  };
  const wort = w => GANZ.has(w) || ANFANG.some(x => w.startsWith(x)) || DRIN.some(x => w.includes(x));
  // Gedehnt getippte Wörter: aus drei und mehr gleichen Buchstaben werden zwei oder einer
  const formen = w => /(.)\1\1/.test(w) ? [w.replace(/(.)\1\1+/g, '$1$1'), w.replace(/(.)\1\1+/g, '$1')] : [w];
  const pruefe = (text, name) => {
    const l = woerter(text);
    if (l.some(w => formen(w).some(x => wort(x) || wort(x.replace(VOR, ''))))) return true;
    if (name) { const x = l.join(''); if (DRIN.some(y => x.includes(y)) || NAME.some(y => x.includes(y))) return true; }
    return [0, 1].some(i => FOLGE.test(l.map(w => formen(w)[i] || w).join(' ')));
  };
  const schon = new Map();
  self.EISENFILTER = (text, name = false) => {
    if (typeof text !== 'string' || !text) return false;
    const k = (name ? 'n' : 't') + text; let r = schon.get(k);
    if (r === undefined) { if (schon.size > 2000) schon.clear(); schon.set(k, r = pruefe(text, name)); }
    return r;
  };
})();
