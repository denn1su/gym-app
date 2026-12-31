// Einladung zum Training im Chat: Ja, Nein, andere Uhrzeit, dazu die Lesebestätigung.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const docs=async c=>(await js(N+'/'+c,undefined,own)).documents||[];
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[],raus=[];
const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>raus.push(r.postData()||''));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(2300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const neu=async(p,u)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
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
// Anna plant im Kalender: gemeinsam mit Bob, oder allein und gibt es danach im Chat weiter
const plane=async(n,t,allein)=>{if(await a.locator('.chk [data-a=back]').count())await raus1(a);await tab(a,'history');await a.click('[data-a=tpNew]');await a.fill('#tpD',tag);await a.fill('#tpN',n);await a.fill('#tpT',t);
 if(!allein){await a.click('#tpB .chip:has-text("bob")');await a.click('#tpOk');await a.waitForSelector('.sheet:has-text("Gemeinsam geplant")')}else await a.click('#tpOk');
 await zu(a);await chat(a);if(allein){await a.click('[data-a=chAdd]');await a.click(`.sheet [data-a=shareGo][data-k=termin]:has-text("${n}")`);await a.waitForSelector('#bd',{state:'detached'})}};
const karte=(p,n)=>p.locator('.bl.kt:not(.ich)',{hasText:n}).last(),taste=async(p,n,k)=>{await bis(async()=>await karte(p,n).locator(`[data-a=${k}]`).count()===1);await karte(p,n).locator(`[data-a=${k}]`).click()};
const andere=async(p,n,t)=>{await taste(p,n,'ibZeit');await p.fill('#ibT',t);await p.click('.sheet [type=submit]');await p.waitForSelector('#bd',{state:'detached'})};
await chat(b);
const sagAb=async(p,n,solo)=>{if(await p.locator('.chk [data-a=back]').count())await raus1(p);await tab(p,'history');for(let i=0;i<2&&!await p.locator(`.tpc:has-text("${n}")`).count();i++)await p.click('[data-a=mon][data-v="1"]');await p.click(`.tpc:has-text("${n}")`);ok(n+(solo?': Knopf heißt Löschen':': Knopf heißt Absagen'),(solo?/Löschen/:/Absagen/).test(await p.textContent('.sheet [data-a=tpDel]')));await p.click('.sheet [data-a=tpDel]');await p.waitForTimeout(400);if(n==='Brust')await shot(p,'absagen');const o=await p.locator('#askOk').boundingBox();await p.mouse.move(o.x+20,o.y+20);await p.mouse.down();await p.waitForTimeout(1300);await p.mouse.up();await chat(p)};

/* ---- Eigenes Training weitergeben: Es bleibt immer bei Anna ---- */
await plane('Eigenes','15:00',true);await taste(b,'Eigenes','ibDel');ok('eigenes Training: ein Nein lässt es stehen',await bis(async()=>(await pl(a))[0].nein?.join()==='bob')&&await zeiten(a)==='15:00'&&await zeiten(b)==='');
await a.click('[data-a=chAdd]');await a.click('.sheet [data-a=shareGo][data-k=termin]');await a.waitForSelector('#bd',{state:'detached'});await taste(b,'Eigenes','ibAdd');await b.waitForSelector('.sheet:has-text("nur eingeladen")');await shot(b,'eingeladen');await zu(b);await bis(async()=>(await pl(a))[0].ja?.join()==='bob');await sagAb(b,'Eigenes');ok('auch eine Absage lässt es stehen',await bis(async()=>(await pl(a))[0].nein.join()==='bob')&&await zeiten(a)==='15:00'&&await zeiten(b)==='');
await a.click('[data-a=chAdd]');await a.click('.sheet [data-a=shareGo][data-k=termin]');await a.waitForSelector('#bd',{state:'detached'});await taste(b,'Eigenes','ibAdd');await b.waitForSelector('.sheet [data-a=tpDel]');await zu(b);await bis(async()=>(await pl(a))[0].ja?.join()==='bob');await sagAb(a,'Eigenes');ok('Anna sagt ihr eigenes ab: Bob behält seins und weiß es',await bis(async()=>(await pl(b))[0].nein?.join()==='anna')&&await zeiten(a)===''&&await zeiten(b)==='15:00');
await sagAb(b,'Eigenes',true);ok('danach gehört es Bob allein',await zeiten(b)==='');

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

/* ---- Absagen im Kalender ---- */
await sagAb(b,'Beine');ok('Eingeladener sagt ab: bei beiden weg',await bis(async()=>await zeiten(a)==='18:00'&&await zeiten(b)==='18:00')&&await bis(async()=>/bob hat „Beine“ abgesagt/.test(await a.textContent('#chL'))));
await sagAb(a,'Brust');ok('Einladender sagt ab: bei beiden weg',await bis(async()=>await zeiten(a)===''&&await zeiten(b)==='')&&await bis(async()=>/anna hat „Brust“ abgesagt/.test(await b.textContent('#chL'))));ok('Karte steht auf Abgesagt',/Abgesagt/.test(await karte(b,'Brust').textContent()));await shot(b,'abgesagt');
await plane('Waden','06:00');await bis(async()=>await karte(b,'Waden').locator('[data-a=ibAdd]').count()===1);await sagAb(a,'Waden');ok('vor der Antwort abgesagt: Einladung ist zurückgezogen',await leer()&&await bis(async()=>!await karte(b,'Waden').locator('[data-a=ibAdd]').count()));
await plane('Nacken','06:00');await andere(b,'Nacken','06:30');await bis(async()=>/06:30/.test(await karte(a,'Nacken').textContent().catch(()=>'')));await sagAb(a,'Nacken');ok('trotz offenem Vorschlag abgesagt: nichts bleibt',await bis(async()=>!(await D(b)).angebote.length)&&await zeiten(a)===''&&await zeiten(b)===''&&await leer());

/* ---- Im Chat planen ---- */
await a.click('[data-a=chAdd]');await a.waitForSelector('.sheet [data-a=tpNew]');await shot(a,'senden');await a.click('.sheet [data-a=tpNew]');await a.fill('#tpD',tag);await a.fill('#tpN','Kreuzheben');await a.fill('#tpT','16:00');ok('Bob ist schon ausgewählt',/bob/.test(await a.textContent('#tpB .chip.on')));await shot(a,'chat-planen');await a.click('#tpOk');await a.waitForSelector('#bd',{state:'detached'});
await taste(b,'Kreuzheben','ibAdd');await b.waitForSelector('.sheet [data-a=tpDel]');await zu(b);ok('im Chat geplant und angenommen: bei beiden',await bis(async()=>(await pl(a))[0].ja?.join()==='bob')&&await zeiten(a)==='16:00'&&await zeiten(b)==='16:00'&&/bob ist dabei/.test(await a.locator('.bl.kt.ich').last().textContent()));await sagAb(b,'Kreuzheben');await bis(async()=>await zeiten(a)==='');

/* ---- Zu dritt: Es bleibt für die übrigen stehen ---- */
await plane('Dips','05:00');await bis(async()=>(await pl(a)).some(x=>x.name==='Dips'&&x.mit.length));const dips=(await pl(a)).find(x=>x.name==='Dips'),nein=n=>a.evaluate(([x,n])=>window.EISEN.zusage({k:'zusage',i:x.id,s:x.t,j:0},n),[dips,n]);
await a.evaluate(id=>window.EISEN.terminSent(id,'carl',true),dips.id);await taste(b,'Dips','ibDel');ok('zu dritt: einer sagt nein, es bleibt',await bis(async()=>(await pl(a)).find(x=>x.name==='Dips').nein.join()==='bob'));await nein('carl');ok('der letzte sagt nein: weg',!(await pl(a)).some(x=>x.name==='Dips'));

/* ---- Ausladen ---- */
const ladAus=async n=>{await raus1(a);await tab(a,'history');for(let i=0;i<2&&!await a.locator(`.tpc:has-text("${n}")`).count();i++)await a.click('[data-a=mon][data-v="1"]');await a.click(`.tpc:has-text("${n}")`);if(n==='Klimmzug')await shot(a,'ausladen');await a.click('.sheet [data-a=tpAus]');await a.waitForTimeout(400);const o=await a.locator('#askOk').boundingBox();await a.mouse.move(o.x+20,o.y+20);await a.mouse.down();await a.waitForTimeout(1300);await a.mouse.up();await chat(a)};
for(const [n,allein] of[['Klimmzug',true],['Rudern',false]]){
 await plane(n,'14:00',allein);await taste(b,n,'ibAdd');await b.waitForSelector('.sheet [data-a=tpDel]');await zu(b);await bis(async()=>(await pl(a)).find(x=>x.name===n).ja?.join()==='bob');await ladAus(n);
 ok(n+': ausgeladen, bleibt nur bei Anna',await bis(async()=>!(await pl(b)).some(x=>x.name===n))&&(await pl(a)).some(x=>x.name===n&&!x.mit.length&&!x.zus)&&await bis(async()=>new RegExp(`anna hat dich von „${n}“ ausgeladen`).test(await b.textContent('#chL'))));await sagAb(a,n,true)}
await plane('Dehnen','14:00',true);await bis(async()=>await karte(b,'Dehnen').locator('[data-a=ibAdd]').count()===1);await ladAus('Dehnen');ok('vor der Antwort ausgeladen: Einladung weg',await leer()&&await bis(async()=>!await karte(b,'Dehnen').locator('[data-a=ibAdd]').count()));await sagAb(a,'Dehnen',true);

/* ---- Übungen gehen mit, Gewichte nicht ---- */
await raus1(a);await a.evaluate(()=>{window.EISEN.tplPlan(0)});await plane('Krafttag','10:00');await taste(b,'Krafttag','ibAdd');await b.waitForSelector('.sheet [data-a=tpDel]');
{const s=await D(a),x=s.planned.find(x=>x.name==='Krafttag'),d=s.plans.find(p=>p.id===x.planId).days.find(d=>d.id===x.dayId),y=(await pl(b)).find(x=>x.name==='Krafttag');
ok('Einladung bringt die Übungen mit',y.items.length===d.items.length&&y.items.every((i,n)=>i.ex===d.items[n].exId&&i.sets===d.items[n].sets&&i.repMin===d.items[n].repMin));
ok('ohne Gewichte',!/"w":|weight|kg/.test(JSON.stringify(y.items)));ok('Fenster zeigt sie',(await b.textContent('.sheet')).includes(y.items[0].name));await shot(b,'uebungen');await zu(b);
ok('Übungen stehen nirgends offen',!raus.some(r=>r.includes(y.items[0].name)));
await sagAb(a,'Krafttag');await bis(async()=>!(await pl(b)).some(x=>x.name==='Krafttag'));
await plane('Krafttag','10:00');await andere(b,'Krafttag','10:30');await taste(a,'Krafttag','ibAdd');await a.waitForSelector('.sheet [data-a=tpDel]');await zu(a);await bis(async()=>/10:30/.test(await zeiten(b)));ok('bleiben bei anderer Uhrzeit',(await pl(b)).find(x=>x.name==='Krafttag')?.items.length===d.items.length)}
await sagAb(a,'Krafttag');await bis(async()=>!(await pl(b)).some(x=>x.name==='Krafttag'));

/* ---- Zurückgezogen und erfunden ---- */
await plane('Bauch','07:00');await andere(b,'Bauch','07:30');await b.locator('.bl.kt.ich',{hasText:'Bauch'}).last().click();await b.click('[data-a=chDel]');await b.waitForSelector('#bd',{state:'detached'});ok('gelöschter Vorschlag ist zurückgezogen',!(await D(b)).angebote.length&&await leer());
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

/* ---- Online ---- */
const an=p=>p.textContent('#chOn'),sicht=(p,v)=>p.evaluate(v=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))},v);
ok('Freund ist online',await bis(async()=>await an(a)==='jetzt online'));await shot(a,'online');
await sicht(b,'hidden');ok('App verlassen: zuletzt online',await (async()=>{for(let i=0;i<40;i++){if(/^zuletzt online heute um \d\d:\d\d$/.test(await an(a)))return true;await a.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await a.waitForTimeout(300)}return false})());await shot(a,'zuletzt');
await sicht(b,'visible');ok('wieder da',await bis(async()=>await an(a)==='jetzt online'));
await raus1(b);await tab(b,'tools');await b.click('main [data-v=settings]');await b.click('[data-a=setTog][data-v=online]');ok('ausgeschaltet: nichts mehr zu sehen',await bis(async()=>await an(a)===''));await chat(b);await b.waitForTimeout(500);ok('und auch bei anderen nicht',await an(b)==='');await sende(b,'Bin noch da');await ruck();await a.waitForSelector('text=Bin noch da');ok('auch eine Nachricht verrät es nicht',await an(a)==='');

/* ---- Dauereintrag: Ein einzelner Termin geht an den Freund, beim Beenden bekommt er die Absage, seiner bleibt ihm ---- */
await raus1(a);{const vor=(await pl(a)).length,hat=(await pl(b)).length,s=async()=>(await pl(a)).filter(x=>x.s);
const heute=new Date(),in7=await a.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+27);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)});
await tab(a,'history');await a.click('main [data-a=tpNew]');await a.fill('#tpD',in7);await a.click('#tpB .chip:nth-child(2)');await a.selectOption('#tpR','1');ok('Dauereintrag: niemand eingeladen',!await a.isVisible('#tpB .chip')&&/gehört erst mal dir/.test(await a.textContent('#tpB')));
await a.selectOption('#tpE','1');await a.click('#tpOk');await a.waitForSelector('.sheet [data-a=shareTo]');ok('13 Termine, nichts verschickt',(await s()).length===13&&(await pl(a)).length===vor+13&&(await s()).every(x=>!x.mit.length));
await a.click('.sheet [data-a=shareTo]');await a.click('[data-a=shareGo]');ok('nur einer geht hinaus',await bis(async()=>(await s()).filter(x=>x.mit.length).length===1));if(await a.locator('#bd').count())await zu(a);
await b.reload();await chat(b);await b.locator('.bl .btn:has-text("Bin dabei")').last().click();ok('Freund hat genau einen',await bis(async()=>(await pl(b)).length===hat+1));await chat(a);ok('Zusage steht am Termin',await bis(async()=>(await s()).some(x=>(x.ja||[]).includes('bob'))));await raus1(a);
const id=(await s())[0].id;await a.evaluate(v=>window.EISEN.A.tpOpen({v}),id);await a.click('.sheet [data-a=tpDel]');await a.click('#sdA');ok('Nachfrage nennt den Freund',/bob bekommt eine Absage/.test(await a.textContent('.sheet')));
const k=await a.locator('#askOk').boundingBox();await a.mouse.move(k.x+50,k.y+20);await a.mouse.down();await a.waitForTimeout(1200);await a.mouse.up();ok('alle weg, anderes bleibt',(await pl(a)).length===vor);
ok('Freund bekommt die Absage, behält sein Training',await bis(async()=>{const l=await pl(b);return l.length===hat+1&&l.some(x=>(x.nein||[]).includes('anna')&&x.von==='')}));await chat(a)}

/* ---- Anfrage zurückziehen: offen und schon abgelehnt sieht gleich aus ---- */
const c=await mk();await neu(c,'carl');await raus1(a);
const frage=async()=>{await tab(a,'friends');await a.fill('#frName','carl');await a.click('main [type=submit]');await a.waitForSelector('[data-a=frWeg]')},weg=async()=>{await a.click('[data-a=frWeg]');await shot(a,'zurueckziehen');await a.click('#bd .btn:not(.ghost)');await a.waitForSelector('.toast:has-text("Anfrage zurückgezogen")');return a.waitForSelector('[data-a=frWeg]',{state:'detached'}).then(()=>true,()=>false)},stand=async()=>(await docs('friendships')).find(d=>d.name.includes(c.uid))?.fields.status.stringValue;
await frage();ok('Anfrage liegt beim Server',await stand()==='pending');ok('zurückgezogen: weg',await weg()&&await stand()===undefined);
await frage();await tab(c,'friends');await c.click('[data-a=frAns][data-y=""]');await bis(async()=>await stand()==='declined');ok('abgelehnt: gleiche Meldung, hier verschwunden',await weg());
await a.reload();await tab(a,'friends');await a.waitForSelector('[data-a=chOpen]');ok('bleibt verschwunden',await a.locator('[data-a=frWeg]').count()===0);
await frage();ok('neue Anfrage ist wieder zu sehen',await a.locator('[data-a=frWeg]').count()===1);

ok('nichts bleibt auf dem Server liegen',await leer());ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
