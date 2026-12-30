// Erinnerungen: Mail-Skript, App und Service Worker. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
// Den Push-Dienst des Browsers ersetzt der Test, die Nachricht an sw.js ist echt.
const {chromium,devices}=require('./pw'),crypto=require('crypto');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const S=(what,o={})=>js(B+'script',{do:what,...o}),P=(q='')=>js(B+'push'+q),adm=b=>js(A+'projects/demo-eisen/accounts:update',b,own);
const min=()=>Math.floor(Date.now()/6e4),liste=async()=>Object.entries((await P()).props).filter(x=>x[0]!=='pushNext').map(x=>JSON.parse(x[1]));
(async()=>{
/* ---- Mail-Skript ---- */
const neu=async m=>{const r=await js(A+'accounts:signUp?key=k',{email:m,password:PW,returnSecureToken:true});return r};
const zu=async(m,r)=>{await adm({localId:r.localId,emailVerified:true,customAttributes:'{"approved":true}'});return (await js(A+'accounts:signInWithPassword?key=k',{email:m,password:PW,returnSecureToken:true})).idToken};
const r=await neu('s@test.de'),F='https://fcm.googleapis.com/fcm/send/';
ok('nicht zugelassen: abgelehnt',(await S('pushKey',{token:r.idToken})).error==='not_allowed'&&(await S('push',{token:r.idToken,sub:F+'a',t:[min()+60]})).error==='not_allowed'&&(await S('push',{sub:F+'a',t:[]})).error==='not_signed_in');
const token=await zu('s@test.de',r),key=(await S('pushKey',{token})).key;ok('Schlüssel bleibt gleich',/^[\w-]{87}$/.test(key)&&(await S('pushKey',{token})).key===key);
for(const sub of['https://example.com/x','http://fcm.googleapis.com/x','https://fcm.googleapis.com@example.com/x','https://fcm.googleapis.com.example.com/x','https://web.push.apple.com/'+'x'.repeat(900),'https://example.com/#.notify.windows.com/x',''])if((await S('push',{token,sub,t:[min()+60]})).error!=='push_unsupported')ok('fremde Adresse abgelehnt: '+sub.slice(0,60),false);
const t0=min();await S('push',{token,sub:F+'a',t:[t0+300,t0+60,t0+60,t0-5,'x',null,1e12,t0+60.5]});let l=await liste();
ok('nur gültige Zeitpunkte, sortiert',l.length===1&&String(l[0].t)===String([t0+60,t0+300])&&Object.keys(l[0]).sort().join()==='e,t,u');
ok('Zeitplan genau einmal angelegt',(await S('push',{token,sub:F+'b',t:[t0+61]})).ok&&(await P()).plan.join()==='cleanup,remind');
for(const x of['c','d','e'])await S('push',{token,sub:F+x,t:[t0+5000]});ok('höchstens 5 Geräte je Konto',(await S('push',{token,sub:F+'f',t:[t0+60]})).error==='push_full');
await P('?uid=zeitplan');ok('vor der Zeit nichts',(await P()).pushes.length===0);
await fetch(B+'skip?s=3540');await P('?uid=fremd');ok('nur der Zeitplan darf senden',(await P()).pushes.length===0);
await P('?uid=zeitplan');let p=await P();ok('zwei fällige gesendet, nur einmal',p.pushes.length===2&&(await P('?uid=zeitplan')).pushes.length===2);
const x=p.pushes[0],m=/^vapid t=((.+?)\.(.+?))\.(.+), k=(.+)$/.exec(x.headers.Authorization),roh=Buffer.from(key,'base64url'),c=JSON.parse(Buffer.from(m[3],'base64url'));
const pk=crypto.createPublicKey({format:'jwk',key:{kty:'EC',crv:'P-256',x:roh.subarray(1,33).toString('base64url'),y:roh.subarray(33).toString('base64url')}});
ok('Nachricht leer, Ausweis gültig',x.payload===''&&x.method==='post'&&m[5]===key&&c.aud==='https://fcm.googleapis.com'&&crypto.verify('sha256',Buffer.from(m[1]),{key:pk,dsaEncoding:'ieee-p1363'},Buffer.from(m[4],'base64url')));
l=await liste();ok('Gesendetes gelöscht, Gerät ohne Termine auch',l.length===4&&!l.some(y=>y.e===F+'b')&&String(l.find(y=>y.e===F+'a').t)===String([t0+300]));
await fetch(B+'skip?s=14400');await P('?code=410&uid=zeitplan');ok('abgemeldetes Gerät gelöscht',!(await liste()).some(y=>y.e===F+'a'));
await fetch(B+'skip?s=-17940');
ok('Test meldet Fehler',(await S('pushTest',{token,sub:F+'c'})).error==='push_failed');await P('?code=201');ok('Test gesendet',(await S('pushTest',{token,sub:F+'c'})).ok);
await S('push',{token,sub:F+'c',t:[]});ok('ausschalten löscht',!(await liste()).some(y=>y.e===F+'c'));
const tk=(await js(A+'accounts:signInWithPassword?key=k',{email:'s@test.de',password:PW,returnSecureToken:true})).idToken;await S('deleteAccount',{token:tk});ok('Konto löschen löscht alles',(await P()).props.pushNext===undefined&&(await liste()).length===0);

/* ---- App und Service Worker ---- */
const br=await chromium.launch({channel:'chromium'}),errs=[];
const stub=()=>{let s=JSON.parse(localStorage.getItem('test.sub')||'null');const mk=e=>({endpoint:e,unsubscribe:async()=>{localStorage.removeItem('test.sub');s=null;return true}});
 PushManager.prototype.getSubscription=async()=>s&&mk(s);PushManager.prototype.subscribe=async o=>{if(!o.userVisibleOnly||o.applicationServerKey.length!==65)throw Error('Schlüssel');s='https://fcm.googleapis.com/fcm/send/geraet';localStorage.setItem('test.sub',JSON.stringify(s));return mk(s)}};
const mk=async o=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE',permissions:['notifications'],...o});await c.addInitScript(stub);await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(2200);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const seite=async p=>{await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=push]')};
const p1=await mk();
const cdp=await p1.context().newCDPSession(p1);let sw='';cdp.on('ServiceWorker.workerRegistrationUpdated',e=>e.registrations.forEach(r=>sw=r.registrationId));await cdp.send('ServiceWorker.enable');
await p1.evaluate(()=>navigator.serviceWorker.ready.then(()=>1));
await seite(p1);ok('ohne Konto: Hinweis',/brauchst du ein Konto/.test(await p1.textContent('main')));await p1.click('main [data-v=account]');
await p1.click('[data-v=signup]');await p1.fill('#acMail','anna@test.de');await p1.fill('#acPw',PW);await p1.fill('#acPw2',PW);await p1.check('#acOk');await p1.click('[type=submit]');await p1.waitForSelector('#acCode');
await adm({localId:(await ls(p1,'eisen.session')).uid,emailVerified:true,customAttributes:'{"approved":true}'});
await tab(p1,'tools');await p1.reload();await p1.waitForSelector('[data-form=setup] #pfName');await p1.fill('#pfName','anna');await p1.click('[type=submit]');await p1.click('[data-a=suEnd]');
// Plan mit letztem Training und einem Termin in 2 Stunden
const t=(min()+120)*6e4;
await p1.evaluate(t=>{const k='eisen.v1',S=JSON.parse(localStorage.getItem(k));S.updatedAt=Date.now()+1e6;S.plans=[{id:'p',name:'Winter',days:[{id:'d',name:'Rücken',items:[{id:'i',exId:'bank',sets:3,repMin:6,repMax:8,rest:90}]}]}];S.activePlanId='p';
 S.workouts=[{id:'w',name:'Rücken',planId:'p',dayId:'d',start:Date.now()-14*864e5,end:Date.now()-14*864e5+36e5,prs:[],entries:[{id:'e',itemId:'i',exId:'bank',sets:[{type:'N',w:80,r:8,done:true}]}]}];
 S.planned=[{id:'x',t,min:60,name:'Rücken',planId:'p',dayId:'d',mit:['bob'],ja:['bob'],c:0,auto:1}];localStorage.setItem(k,JSON.stringify(S));Storage.prototype.setItem=()=>{}},t);await p1.reload();
await seite(p1);await p1.waitForSelector('[data-a=puTog]');ok('am Anfang alles aus',await p1.locator('[aria-checked=true]').count()===0&&(await liste()).length===0);
await p1.click('[data-v=vor]');await p1.waitForSelector('[data-v=vor][aria-checked=true]');await p1.waitForFunction(()=>JSON.parse(localStorage.getItem('eisen.push')).sent);
l=await liste();ok('Server kennt nur die Uhrzeit',l.length===1&&String(l[0].t)===String([t/6e4-60])&&!JSON.stringify((await P()).props).includes('cken'));
const bis=async n=>{for(let i=0;i<40;i++){if((await liste())[0]?.t.length===n)return true;await p1.waitForTimeout(150)}return false};
await p1.waitForTimeout(500);await p1.click('[data-v=woche]');ok('Woche planen: nur leere Wochen',await bis(4)||await bis(5));
await p1.click('[data-v=erfolge]');await p1.waitForSelector('[data-v=erfolge][aria-checked=true]');await p1.click('[data-k=min][data-v="120"]');await p1.waitForTimeout(2500);
ok('Vorlauf zu kurz: der nächstkürzere',(await liste())[0].t.includes(t/6e4-60));await p1.click('[data-k=min][data-v="60"]');await p1.waitForTimeout(2500);ok('wieder da',(await liste())[0].t.includes(t/6e4-60));await shot(p1,'erinnerungen');
// Echte Nachricht an den Service Worker
const push=()=>cdp.send('ServiceWorker.deliverPushMessage',{origin:B.slice(0,-1),registrationId:sw,data:''}),da=()=>p1.evaluate(async()=>(await(await navigator.serviceWorker.ready).getNotifications()).map(n=>({t:n.title,b:n.body,go:n.data.go,tag:n.tag})));
const wart=async f=>{for(let i=0;i<40;i++){const l=await da();if(l.some(f))return l;await p1.waitForTimeout(150)}return da()};
await p1.click('[data-a=puTest]');await p1.waitForSelector('.toast:has-text("Test ist unterwegs")');await push();ok('Test erscheint',(await wart(n=>n.tag==='test')).length===1);
const vor=await p1.evaluate(async()=>{const c=await caches.open('push-eisen'),l=await(await c.match('liste')).json();const x=l.find(y=>y.tag==='vor-x');x.at=Date.now();await c.put('liste',new Response(JSON.stringify(l)));return x});
if(process.env.SHOTS)require('fs').writeFileSync(process.env.SHOTS+'/bild-training.jpg',Buffer.from(vor.image.split(',')[1],'base64'));
await push();const n=(await wart(n=>n.tag==='vor-x')).find(n=>n.tag==='vor-x');ok('Text vor dem Training',n&&/^Rücken um \d\d:\d\d Uhr$/.test(n.t)&&n.b==='Mit bob. Bankdrücken zuletzt 80 kg × 8. Heute mehr?'&&vor.image.startsWith('data:image/jpeg'));console.log('     ',n&&n.t,'|',n&&n.b);
await push();ok('nichts doppelt, aber immer eine Anzeige',(await wart(n=>n.tag==='eisen')).filter(n=>n.tag==='vor-x').length===1);
await p1.goto(B+'?z='+encodeURIComponent('termin:x'));ok('Tipp öffnet das Training',/Rücken/.test(await p1.textContent('.sheet'))&&!p1.url().includes('z='));await p1.goto(B+'?z=woche');ok('Tipp öffnet den Kalender',await p1.locator('.cal').count()>0);await p1.goto(B+'?z='+encodeURIComponent('training:<img>'));ok('unbekanntes Ziel ist harmlos',await p1.locator('.sheet').count()===0);
// Auswertung der Kalorien: Der Server bekommt nur die Uhrzeit, der Text liegt auf dem Gerät
{const v=(await liste())[0].t.length;await p1.evaluate(()=>{const S=JSON.parse(window.__eisenExport()),d=new Date(),h=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;S.diet={on:true,kcal:2000,ew:100,alltag:''};S.eaten=[{id:'q',d:h,m:1,name:'Geheimbrot',g:100,kcal:900,ew:50,kh:60,fe:20,ml:0,por:1}];S.updatedAt=Date.now()+2e6;localStorage.setItem('eisen.v1',JSON.stringify(S));Storage.prototype.setItem=()=>{}});await p1.reload();
await seite(p1);await p1.click('[data-v=essen]');await p1.waitForSelector('[data-v=essen][aria-checked=true]');for(let i=0;i<40&&(await liste())[0].t.length<v+3;i++)await p1.waitForTimeout(150);
const roh=JSON.stringify((await P()).props);ok('Kalorien: nur Uhrzeiten beim Server',(await liste())[0].t.length>=v+3&&!/Geheimbrot|kcal|essen/.test(roh));
const x=await p1.evaluate(async()=>{const c=await caches.open('push-eisen'),l=await(await c.match('liste')).json(),x=l.find(y=>y.tag.startsWith('essen-'));x.at=Date.now();await c.put('liste',new Response(JSON.stringify(l)));return x});await push();const e=(await wart(n=>n.tag===x.tag)).find(n=>n.tag===x.tag);ok('Kalorien: Mitteilung erscheint',e&&e.t===x.title&&e.go===x.go);await tab(p1,'home')}
// Erfolg direkt nach dem Training
await tab(p1,'home');await p1.click('[data-a=chooseDay]');await p1.click('.sheet [data-a=startDay]');
await p1.fill('.win','90');await p1.press('.win','Enter');await p1.click('[data-a=done]');await p1.click('[data-a=finish]');await p1.click('#askOk');await p1.waitForSelector('.hero.ende');await shot(p1,'ende');
const e=(await wart(n=>/^erfolg/.test(n.tag))).find(n=>/^erfolg/.test(n.tag));ok('Rekord gemeldet',e&&e.t==='Neuer Rekord: Bankdrücken'&&/^90 kg/.test(e.b));console.log('     ',e&&e.t,'|',e&&e.b);
// Abmelden trägt aus
await tab(p1,'tools').catch(async()=>{await p1.goto(B);await tab(p1,'tools')});await p1.click('main [data-a=sub][data-v=settings]');await p1.click('main [data-a=sub][data-v=account]');await p1.click('[data-a=acOut]');await p1.waitForSelector('#acMail');ok('Abmelden löscht alles',(await liste()).length===0&&await p1.evaluate(async()=>!localStorage.getItem('test.sub')&&!(await caches.has('push-eisen'))));
await p1.setViewportSize({width:320,height:640});await seite(p1);ok('320 px ohne Überlauf',await p1.evaluate(()=>document.documentElement.scrollWidth<=320));
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.message.slice(0,700));process.exit(1)});
