// Einladung zum Training im Chat: Ja, Nein, andere Uhrzeit, dazu die Lesebestätigung.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('playwright');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const docs=async c=>(await js(N+'/'+c,undefined,own)).documents||[];
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[],raus=[];
const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>raus.push(r.postData()||''));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(2300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=(p,v)=>p.click(`[data-a=tab][data-v=${v}]`),ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const neu=async(p,u)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:'{"approved":true}'},own);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const [a,b]=await Promise.all([mk(),mk()]);await Promise.all([neu(a,'anna'),neu(b,'bob')]);
await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
await tab(b,'friends');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=chOpen]');await tab(a,'friends');await a.waitForSelector('[data-a=chOpen]');

// Der offene Chat fragt sofort nach, wenn die App wieder nach vorn kommt. Das verkürzt hier das Warten.
const ruck=()=>Promise.all([a,b].map(p=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange'))).catch(()=>{})));
const bis=async f=>{for(let i=0;i<40;i++){if(await f())return true;if(i%4===3)await ruck();await new Promise(r=>setTimeout(r,200))}return false};
const D=async p=>({planned:[],angebote:[],...await ls(p,'eisen.v1:'+p.uid)}),pl=async p=>(await D(p)).planned,uhr=x=>new Date(x.t).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'});
const zeiten=async p=>(await pl(p)).map(uhr).sort().join(),zu=p=>p.click('.sh-h .ib'),leer=()=>bis(async()=>(await docs('plans')).length===0);
const chat=async(p,n)=>{await tab(p,'friends');await p.click('[data-a=chOpen]');await p.waitForSelector('#chL')};
const raus1=p=>p.click('.chk [data-a=back]');
const tag=(()=>{const d=new Date(Date.now()+2*864e5);return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')})();
// Anna plant im Kalender und lädt Bob im Chat ein
const plane=async(n,t)=>{if(await a.locator('.chk [data-a=back]').count())await raus1(a);await tab(a,'history');await a.click('[data-a=tpNew]');await a.fill('#tpD',tag);await a.fill('#tpN',n);await a.fill('#tpT',t);await a.click('#tpOk');await zu(a);await chat(a);await a.click('[data-a=chAdd]');await a.click(`.sheet [data-a=shareGo][data-k=termin]:has-text("${n}")`);await a.waitForSelector('#bd',{state:'detached'})};
const karte=(p,n)=>p.locator('.bl.kt:not(.ich)',{hasText:n}).last(),taste=async(p,n,k)=>{await bis(async()=>await karte(p,n).locator(`[data-a=${k}]`).count()===1);await karte(p,n).locator(`[data-a=${k}]`).click()};
const andere=async(p,n,t)=>{await taste(p,n,'ibZeit');await p.fill('#ibT',t);await p.click('.sheet [type=submit]');await p.waitForSelector('#bd',{state:'detached'})};
await chat(b);

/* ---- Nein: bei keinem ---- */
await plane('Rücken','18:00');ok('nach dem Einladen nur bei Anna',await zeiten(a)==='18:00'&&await zeiten(b)==='');
await taste(b,'Rücken','ibDel');ok('Nein: bei keinem im Kalender',await bis(async()=>await zeiten(a)===''&&await zeiten(b)==='')&&await bis(async()=>/bob hat „Rücken“ abgelehnt/.test(await a.textContent('#chL'))));

/* ---- Ja: bei beiden ---- */
await plane('Brust','18:00');await taste(b,'Brust','ibAdd');await b.waitForSelector('.sheet [data-a=tpDel]');await zu(b);
ok('Ja: bei beiden',await bis(async()=>(await pl(a))[0].ja?.join()==='bob')&&await zeiten(a)==='18:00'&&await zeiten(b)==='18:00');

/* ---- Eingeladener schlägt vor, Einladender nimmt an ---- */
await plane('Beine','17:00');await taste(b,'Beine','ibZeit');await b.click('.sheet [type=submit]');ok('gleiche Uhrzeit ist kein Vorschlag',/Wähl eine andere/.test(await b.textContent('#acErr')));await b.fill('#ibD','2020-01-01');await b.click('.sheet [type=submit]');ok('Vergangenes geht nicht',/noch kommt/.test(await b.textContent('#acErr')));await shot(b,'zeit-vorschlagen');await zu(b);
await andere(b,'Beine','19:30');ok('Vorschlag ändert noch nichts',await zeiten(a)==='17:00,18:00'&&await zeiten(b)==='18:00');
await bis(async()=>await karte(a,'Beine').locator('[data-a=ibAdd]').count()===1);await shot(a,'zeit-vorschlag');
ok('Karten zeigen den Stand',/Andere Uhrzeit/.test(await karte(a,'Beine').textContent())&&/19:30/.test(await karte(a,'Beine').textContent())&&/Andere Uhrzeit vorgeschlagen/.test(await a.locator('.bl.kt.ich').last().textContent()));
await raus1(a);await tab(a,'history');for(let i=0;i<2&&!await a.locator('.tpc:has-text("Beine")').count();i++)await a.click('[data-a=mon][data-v="1"]');ok('Kalender nennt den Vorschlag',/bob schlägt 19:30 Uhr vor/.test(await a.textContent('main')));await chat(a);
await taste(a,'Beine','ibAdd');await a.waitForSelector('.sheet [data-a=tpDel]');await zu(a);
ok('angenommen: neue Zeit bei beiden',await bis(async()=>await zeiten(a)==='18:00,19:30'&&await zeiten(b)==='18:00,19:30'));{const [x,y]=[(await pl(a)).find(x=>x.name==='Beine'),(await pl(b)).find(x=>x.name==='Beine')];ok('beide wissen voneinander',x.ja.join()==='bob'&&y.von==='anna'&&y.ref===x.id&&!(await D(b)).angebote.length)}

/* ---- Schon zugesagt, dann andere Zeit ---- */
const oeffne=async(p,n)=>{if(await p.locator('.chk [data-a=back]').count())await raus1(p);await tab(p,'history');for(let i=0;i<2&&!await p.locator(`.tpc:has-text("${n}")`).count();i++)await p.click('[data-a=mon][data-v="1"]');await p.click(`.tpc:has-text("${n}")`);await p.click('.sheet [data-a=tpNew]')};
await oeffne(b,'Beine');await b.fill('#tpT','20:15');await b.click('#tpOk');await b.waitForSelector('text=Vorgeschlagen:');ok('Bobs Änderung ist erst ein Vorschlag',/20:15/.test(await b.textContent('.sheet'))&&await zeiten(b)==='18:00,19:30');await shot(b,'zeit-offen');await zu(b);await chat(b);
await taste(a,'Beine','ibDel');ok('abgelehnt: alte Zeit bleibt bei beiden',await bis(async()=>!(await D(b)).angebote.length)&&await zeiten(a)==='18:00,19:30'&&await zeiten(b)==='18:00,19:30');
await oeffne(b,'Beine');await b.fill('#tpT','20:45');await b.click('#tpOk');await b.waitForSelector('text=Vorgeschlagen:');await zu(b);await chat(b);await taste(a,'Beine','ibAdd');await a.waitForSelector('.sheet [data-a=tpDel]');await zu(a);
ok('angenommen: bei beiden verschoben',await bis(async()=>await zeiten(a)==='18:00,20:45'&&await zeiten(b)==='18:00,20:45'));

/* ---- Gegenvorschlag ---- */
await plane('Schulter','08:00');await andere(b,'Schulter','09:00');await bis(async()=>/09:00/.test(await karte(a,'Schulter').textContent().catch(()=>'')));await andere(a,'Schulter','10:00');ok('Gegenvorschlag steht nur bei Anna',await zeiten(a)==='10:00,18:00,20:45'&&await zeiten(b)==='18:00,20:45');
await bis(async()=>/10:00/.test(await karte(b,'Schulter').textContent()));await taste(b,'Schulter','ibAdd');await b.waitForSelector('.sheet [data-a=tpDel]');await zu(b);ok('Bob nimmt an: bei beiden',await bis(async()=>(await pl(a)).find(x=>x.name==='Schulter').ja.join()==='bob')&&await zeiten(b)==='10:00,18:00,20:45');

/* ---- Vorschlag abgelehnt: bei keinem ---- */
await plane('Arme','12:00');await andere(b,'Arme','13:00');await bis(async()=>/13:00/.test(await karte(a,'Arme').textContent().catch(()=>'')));await taste(a,'Arme','ibDel');
ok('Vorschlag abgelehnt: bei keinem',await bis(async()=>!(await D(b)).angebote.length)&&await zeiten(a)==='10:00,18:00,20:45'&&await zeiten(b)==='10:00,18:00,20:45');

/* ---- Anna verschiebt und schickt neu, Bob lehnt ab ---- */
await oeffne(a,'Schulter');await a.fill('#tpT','11:00');await a.click('#tpOk');await a.waitForSelector('[data-a=terminNeu]');await shot(a,'zeit-neu');await a.click('[data-a=terminNeu]');await a.waitForSelector('[data-a=terminNeu]',{state:'detached'});await zu(a);await chat(a);
await bis(async()=>/11:00/.test(await karte(b,'Schulter').textContent()));await taste(b,'Schulter','ibDel');ok('verschoben und abgelehnt: bei keinem',await bis(async()=>await zeiten(a)==='18:00,20:45'&&await zeiten(b)==='18:00,20:45'));

/* ---- Zurückgezogen und erfunden ---- */
await plane('Bauch','07:00');await andere(b,'Bauch','07:30');await b.locator('.bl.kt.ich').last().click();await b.click('[data-a=chDel]');await b.waitForSelector('#bd',{state:'detached'});ok('gelöschter Vorschlag ist zurückgezogen',!(await D(b)).angebote.length&&await leer());
const vor=await zeiten(b);ok('Zusage ohne eigenen Vorschlag trägt nichts ein',await b.evaluate(()=>window.EISEN.zusage({k:'zusage',i:'erfunden',s:Date.now()+9e7,j:1},'anna'))===false&&await zeiten(b)===vor);
const wahr=await pl(b);await b.evaluate(()=>{const E=window.EISEN;E.ablehnen({k:'termin',v:1,i:'gibtsnicht',n:'x',s:Date.now()+9e7,m:60,c:0},'anna')});ok('Nein zu Unbekanntem ändert nichts',JSON.stringify(await pl(b))===JSON.stringify(wahr));

/* ---- Lesebestätigung ---- */
const sende=async(p,t)=>{await p.fill('#chTx',t);await p.click('.cbar .los');await p.waitForSelector(`.bl.ich[data-a=chMsg]:has-text("${t}")`)},letzte=p=>p.locator('.bl.ich:not(.kt) .hs').last().getAttribute('aria-label').catch(()=>'');
await raus1(b);await sende(a,'Bist du da?');await ruck();await a.waitForTimeout(1500);ok('ungelesen: eine Scheibe',await letzte(a)==='Gesendet');await shot(a,'gesendet');
await chat(b);ok('gelesen: zwei Scheiben',await bis(async()=>await letzte(a)==='Gelesen'));await shot(a,'gelesen');
ok('Lesestand geht nur verschlüsselt hinaus',!raus.some(x=>/"r":|Bist du da/.test(x)));
const laenge=async()=>(await docs('chats')).find(d=>d.name.includes('/'+b.uid+'_')).updateTime,l1=await laenge();
await raus1(b);await tab(b,'tools');await b.click('main [data-v=settings]');await b.click('[data-a=setTog][data-v=gelesen]');await shot(b,'gelesen-schalter');ok('Ausschalten löscht den Lesestand',await bis(async()=>await laenge()!==l1)&&await bis(async()=>await letzte(a)==='Gesendet'));
await sende(a,'Noch da?');await chat(b);await b.waitForSelector('text=Noch da?');await ruck();await a.waitForTimeout(1500);ok('ausgeschaltet: bleibt bei einer Scheibe',await letzte(a)==='Gesendet');
await sende(b,'Ja');await ruck();await a.waitForSelector('text=Ja');await b.waitForTimeout(1500);await ruck();await b.waitForTimeout(800);ok('wer ausschaltet, sieht auch keine',await letzte(b)==='Gesendet');

ok('nichts bleibt auf dem Server liegen',await leer());ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
