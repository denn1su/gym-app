// Meldungen über Anmeldungen, Freundschaften, Konto und Updates: Mail-Skript, App und Service Worker.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright. Mit ALT=1 und server.js mit SKRIPT=<älteres Code.gs>: Die App muss auch damit laufen.
const {chromium}=require('./pw'),X=require('crypto');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const S=(what,o={})=>js(B+'script',{do:what,...o}),P=(q='')=>js(B+'push'+q),docs=async c=>(await js(N+'/'+c,undefined,own)).documents||[];
const bis=async f=>{for(let i=0;i<60;i++){if(await f())return true;await new Promise(r=>setTimeout(r,150))}return false};
// Empfängerschlüssel wie im Browser und Entschlüsselung nach RFC 8291
const geraet=()=>{const e=X.createECDH('prime256v1');e.generateKeys();return{e,p:e.getPublicKey().toString('base64url'),a:X.randomBytes(16).toString('base64url')}};
const auf=(g,bytes)=>{const b=Buffer.from(bytes),salt=b.subarray(0,16),pub=b.subarray(21,21+b[20]),h=(s,k,i,n)=>Buffer.from(X.hkdfSync('sha256',k,s,i,n));
 const ikm=h(Buffer.from(g.a,'base64url'),g.e.computeSecret(pub),Buffer.concat([Buffer.from('WebPush: info\0'),Buffer.from(g.p,'base64url'),pub]),32);
 const c=X.createDecipheriv('aes-128-gcm',h(salt,ikm,Buffer.from('Content-Encoding: aes128gcm\0'),16),h(salt,ikm,Buffer.from('Content-Encoding: nonce\0'),12)),d=b.subarray(21+b[20]);c.setAuthTag(d.subarray(-16));
 const t=Buffer.concat([c.update(d.subarray(0,-16)),c.final()]);return JSON.parse(t.subarray(0,t.lastIndexOf(2)))};
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[],raus=[];
const stub=([n,p,a])=>{let s=localStorage.getItem('test.sub');const mk=e=>({endpoint:e,toJSON:()=>({keys:{p256dh:p,auth:a}}),unsubscribe:async()=>{localStorage.removeItem('test.sub');s=null;return true}});
 PushManager.prototype.getSubscription=async()=>s&&mk(s);PushManager.prototype.subscribe=async()=>{s='https://fcm.googleapis.com/fcm/send/'+n;localStorage.setItem('test.sub',s);return mk(s)}};
const mk=async n=>{const g=geraet(),c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE',permissions:['notifications']});await c.addInitScript(stub,[n,g.p,g.a]);await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.g=g;p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>raus.push(r.postData()||''));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(2300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const neu=async(p,u,attr={})=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:JSON.stringify({approved:true,...attr})},own);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const tok=async p=>(await ls(p,'eisen.session')).at;

const kennt=async g=>Object.values((await P()).props).filter(x=>x.startsWith('{')).map(x=>JSON.parse(x)).find(x=>x.e.endsWith('/'+g)),lauf=()=>P('?uid=zeitplan'),neuJson=o=>fetch(B+'neu',{method:'POST',body:typeof o==='string'?o:JSON.stringify(o)});
const an=async p=>{await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=push]');await p.waitForSelector('[data-a=puAlle]');await p.click('[data-a=puAlle]');await p.waitForSelector('[data-a=puAlle]',{state:'detached'})};
const [a,b]=await Promise.all(['a','b'].map(mk));await Promise.all([neu(a,'anna',{admin:true}),neu(b,'bob')]);await Promise.all([an(a),an(b)]);
if(process.env.ALT){await bis(async()=>await kennt('a'));ok('älteres Skript: neue Schalter fehlen, der Rest geht an',!await a.locator('[data-v=freunde],[data-v=neu]').count()&&await a.locator('main [aria-checked=true]').count()===4&&!(await kennt('a')).m);
 await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');ok('Anfrage geht trotzdem',true);ok('keine Fehler',!errs.length);return br.close()}
ok('Admin meldet alle Arten an',await bis(async()=>Object.keys((await kennt('a')||{}).m||{}).sort().join('')==='afgpru'));ok('Nutzer ohne „Anmeldungen“',await bis(async()=>Object.keys((await kennt('b')||{}).m||{}).sort().join('')==='fgpru')&&!await b.locator('[data-v=admin]').count());
await shot(a,'meldungen');
const token=await tok(b),ka=await kennt('a'),kb=await kennt('b');
ok('Server kennt keinen Text',!/Anfrage|Passwort|Anmeldung/.test(JSON.stringify([ka,kb]))&&Object.values(kb.m).every(x=>x.length<300));
// Bob schickt „a“ von Hand mit und dazu Unsinn
await S('push',{token,sub:'https://fcm.googleapis.com/fcm/send/x',t:[],m:{a:kb.m.f,f:'<b>',g:'A'.repeat(301),__proto__x:1,u:kb.m.u,z:kb.m.u},n:'<x>'});let x=await kennt('x');ok('nur erlaubte Arten, „a“ nur für Admins',Object.keys(x.m).join()==='u'&&x.n===undefined);
await S('push',{token,sub:'https://fcm.googleapis.com/fcm/send/x',t:[]});ok('ohne alles gelöscht',!await kennt('x'));
// SW: echte Nachricht an das Gerät
const dienst=async p=>{const cdp=await p.context().newCDPSession(p);let sw='';cdp.on('ServiceWorker.workerRegistrationUpdated',e=>e.registrations.forEach(r=>sw=r.registrationId));await cdp.send('ServiceWorker.enable');await bis(()=>sw);
 p.push=x=>cdp.send('ServiceWorker.deliverPushMessage',{origin:B.slice(0,-1),registrationId:sw,data:JSON.stringify(x)});p.da=()=>p.evaluate(async()=>(await(await navigator.serviceWorker.ready).getNotifications()).map(n=>({t:n.title,b:n.body,go:n.data.go,tag:n.tag})))};await dienst(a);await dienst(b);
let z=0;const kommt=async(p,titel)=>{if(!await bis(async()=>(await P()).pushes.length>z))return false;const l=(await P()).pushes.slice(z);z+=l.length;if(l.length!==1||!l[0].url.endsWith('/'+(p===a?'a':'b')))return console.log(l.map(y=>y.url)),false;
 await p.push(auf(p.g,l[0].payload));return bis(async()=>(await p.da()).some(n=>n.t===titel))},still=async()=>{await new Promise(r=>setTimeout(r,900));return(await P()).pushes.length===z};
/* ---- Freundschaft ---- */
await tab(b,'home');await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
ok('Anfrage: Bob bekommt sie',await kommt(b,'Neue Freundschaftsanfrage'));
await S('pushFreund',{token:await tok(a),to:b.uid});ok('dieselbe Anfrage meldet sich nicht zweimal',await still());
ok('Bob kann sich keine Zusage ausdenken',(await S('pushFreund',{token,to:a.uid})).error==='not_allowed'&&await still());
ok('Fremde und ohne Anmeldung: nichts',(await S('pushFreund',{token,to:'niemand'})).error==='not_allowed'&&(await S('pushFreund',{to:a.uid})).error==='not_signed_in');
await tab(a,'home');await b.goto(B+'?z=freunde');await b.waitForSelector('[data-a=frAns][data-y="1"]');ok('Tipp öffnet „Freunde“ und räumt weg',await bis(async()=>!(await b.da()).length));await b.click('[data-a=frAns][data-y="1"]');
ok('Zusage: Anna bekommt sie',await kommt(a,'Anfrage angenommen'));
await S('pushFreund',{token,to:a.uid});await fetch(B+'skip?s=660');ok('alte Zusage meldet sich nicht noch einmal',(await S('pushFreund',{token,to:a.uid})).error==='not_allowed'&&await still());await fetch(B+'skip?s=-660');
/* ---- Neues Konto ---- */
const w=await js(A+'accounts:signUp?key=k',{email:'w@test.de',password:PW,returnSecureToken:true});await js(A+'projects/demo-eisen/accounts:update',{localId:w.localId,emailVerified:true},own);const wt=(await js(A+'accounts:signInWithPassword?key=k',{email:'w@test.de',password:PW,returnSecureToken:true})).idToken;
await S('state',{token:wt});ok('neues Konto: nur der Admin',await kommt(a,'Neues im Admin-Bereich'));ok('ohne E-Mail-Adresse und Namen',!/test\.de|wilma/i.test(JSON.stringify(await a.da())));
await S('state',{token:wt});const w3=await js(A+'accounts:signUp?key=k',{email:'w3@test.de',password:PW,returnSecureToken:true});await js(A+'projects/demo-eisen/accounts:update',{localId:w3.localId,emailVerified:true},own);await S('state',{token:w3.idToken});ok('höchstens eine Meldung je Stunde',await still());await fetch(B+'vergiss?k=neuesKonto');
await a.goto(B+'?z=admin');ok('Tipp öffnet den Admin-Bereich',await a.waitForSelector('text=w@test.de').then(()=>true)&&await bis(async()=>!(await a.da()).some(n=>n.tag==='art-a')));
/* ---- Rechte und Passwort ---- */
await js(A+'accounts:signUp?key=k',{email:'owner@test.de',password:PW,returnSecureToken:true}).then(o=>js(A+'projects/demo-eisen/accounts:update',{localId:o.localId,emailVerified:true,customAttributes:'{"approved":true}'},own));const ot=(await js(A+'accounts:signInWithPassword?key=k',{email:'owner@test.de',password:PW,returnSecureToken:true})).idToken;
await S('adminSet',{token:ot,uid:b.uid,yes:true});ok('Bob wird Admin',await kommt(b,'Deine Rechte haben sich geändert'));await S('adminSet',{token:ot,uid:b.uid,yes:true});ok('ohne Änderung keine Meldung',await still());
await S('adminSet',{token:ot,uid:a.uid,yes:false});ok('Anna verliert die Rechte',await kommt(a,'Deine Rechte haben sich geändert'));
const w2=await js(A+'accounts:signUp?key=k',{email:'w2@test.de',password:PW,returnSecureToken:true});await js(A+'projects/demo-eisen/accounts:update',{localId:w2.localId,emailVerified:true},own);await S('state',{token:(await js(A+'accounts:signInWithPassword?key=k',{email:'w2@test.de',password:PW,returnSecureToken:true})).idToken});ok('ohne Rechte keine Anmeldungen mehr',await still());
await S('sendReset',{email:'bob@test.de',id:'abc'});ok('Code allein meldet nichts',await still());const code=/Code: (\d+)/.exec((await js(B+'mails')).filter(m=>m.to==='bob@test.de').pop().body)[1];await S('checkReset',{email:'bob@test.de',id:'abc',code});ok('neues Passwort angefordert',await kommt(b,'Neues Passwort angefordert'));
/* ---- Updates ---- */
const hier=await b.evaluate(()=>JSON.parse(localStorage.getItem('eisen.push')).sent.n);
await neuJson({id:'v1'});await P('?uid=fremd');await lauf();ok('erstes Mal: nur merken',await still());await lauf();ok('keine neue Version: nichts',await still());
await neuJson({id:'v2'});await P('?uid=fremd');ok('nur der Zeitplan darf das',await still());await lauf();const l=(await P()).pushes.slice(z);z+=l.length;ok('neue Version: beide Geräte',l.length===2);
await tab(b,'friends');await b.push(auf(b.g,l.find(y=>y.url.endsWith('/b')).payload));const text=JSON.parse(require('fs').readFileSync(__dirname+'/../../docs/neu.json','utf8')).text;ok('mit dem, was neu ist',await bis(async()=>(await b.da()).some(n=>n.t==='Neu in EISENTO'&&n.b===text)));await tab(b,'home');ok('weg, sobald die Startseite offen ist',await bis(async()=>!(await b.da()).some(n=>n.tag==='art-u')));
await neuJson({id:'v3'});await lauf();ok('jede weitere sofort',(await P()).pushes.length===z+2);z+=2;
for(const id of['v2','v3','v1','v3'])await neuJson({id}),await lauf();ok('alte Kennung aus dem Zwischenspeicher: nichts',await still());
for(const s of['kein json','{"id":"<b>"}','{"id":5}',''])await neuJson(s),await lauf();ok('Unsinn statt neu.json: nichts',await still());
await neuJson({id:hier});await lauf();ok('wer die Version schon hat, bekommt nichts',await still());
// Ausschalten
await b.goto(B);await tab(b,'tools');await b.click('main [data-a=sub][data-v=settings]');await b.click('main [data-a=sub][data-v=push]');await b.click('[data-a=puTog][data-v=neu]');ok('einzeln abschaltbar',await bis(async()=>Object.keys((await kennt('b')).m).sort().join('')==='fgpr'||Object.keys((await kennt('b')).m).sort().join('')==='afgpr'));
await b.push({s:'erfunden',b:'Neues im Admin-Bereich'});ok('nachgemachte Meldung bleibt ohne Text',await bis(async()=>(await b.da()).some(n=>n.t==='EISENTO'&&n.b==='Neue Nachricht')));
await b.setViewportSize({width:320,height:640});ok('320 px ohne Überlauf',await b.evaluate(()=>document.documentElement.scrollWidth<=320));
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
