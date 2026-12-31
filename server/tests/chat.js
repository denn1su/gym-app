// Chat zwischen Freunden: App, Mail-Skript und Service Worker. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
// Den Push-Dienst ersetzt der Test, entschlüsselt wird hier noch einmal unabhängig von der App.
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
const stub=([n,p,a])=>{window.K=0;const st=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...x){K++;return st.apply(this,x)};let s=localStorage.getItem('test.sub');const mk=e=>({endpoint:e,toJSON:()=>({keys:{p256dh:p,auth:a}}),unsubscribe:async()=>{localStorage.removeItem('test.sub');s=null;return true}});
 PushManager.prototype.getSubscription=async()=>s&&mk(s);PushManager.prototype.subscribe=async()=>{s='https://fcm.googleapis.com/fcm/send/'+n;localStorage.setItem('test.sub',s);return mk(s)}};
const mk=async n=>{const g=geraet(),c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE',permissions:['notifications']});await c.addInitScript(stub,[n,g.p,g.a]);await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.g=g;p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>raus.push(r.postData()||''));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(2300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const neu=async(p,u)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:'{"approved":true}'},own);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const tok=async p=>(await ls(p,'eisen.session')).at;
const [a,b,c]=await Promise.all(['a','b','c'].map(mk));await Promise.all([neu(a,'anna'),neu(b,'bob'),neu(c,'carl')]);
await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
await tab(b,'friends');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=chOpen]');await tab(a,'friends');await a.waitForSelector('[data-a=chOpen]');ok('Chat erst nach bestätigter Freundschaft',true);

/* ---- Schreiben ---- */
const sende=async(p,t)=>{await p.fill('#chTx',t);await p.click('.cbar .los')};
await a.click('[data-a=chOpen]');await a.waitForSelector('#chL .empty');await sende(a,'Servus <img src=x onerror=alert(1)>\nHeute Rücken?');await a.waitForSelector('.bl.ich[data-a=chMsg]');
ok('Feld ist danach leer',await a.inputValue('#chTx')==='');
await b.reload();await b.waitForSelector('.tabs .nz');ok('Zahl am Reiter nach dem Öffnen',await b.textContent('.tabs .nz')==='1');await tab(b,'friends');await b.waitForSelector('.zuchat .nz');await shot(b,'chat-freunde');
await b.click('[data-a=chOpen]');await b.waitForSelector('.bl');ok('Nachricht kommt an, HTML bleibt Text',/Servus <img src=x onerror=alert\(1\)>\nHeute Rücken\?/.test(await b.innerText('.bl span'))&&!await b.locator('#chL img').count());
await sende(b,'Klar, 18 Uhr');ok('Antwort erscheint von selbst',await a.waitForSelector('text=Klar, 18 Uhr',{timeout:15000}).then(()=>true));
ok('Eisento-Ton beim Empfänger, nicht beim Absender und nicht beim Öffnen',await a.evaluate(()=>K)===1&&await b.evaluate(()=>K)===0);
for(const t of['eins','zwei','drei'])await sende(b,t);ok('schnell hintereinander geht nichts verloren',await bis(async()=>await b.locator('.bl.ich[data-a=chMsg]').count()===4));
ok('Tab gelesen',!await b.locator('.tabs .nz').count());
const d=await docs('chats');ok('Server sieht keinen Text',d.length===2&&!/Servus|Klar|text/.test(JSON.stringify(d))&&!raus.some(x=>/Servus|Klar, 18/.test(x)));

/* ---- Plan und Termin ---- */
const t0=Math.ceil(Date.now()/36e5)*36e5+26*36e5;
await a.evaluate(t=>{const k='eisen.v1:'+JSON.parse(localStorage.getItem('eisen.session')).uid,S={v:1,...JSON.parse(localStorage.getItem(k))};S.updatedAt=Date.now()+1e6;S.plans=[{id:'p',name:'Winter',days:[{id:'d',name:'Rücken',items:[{id:'i',exId:'bank',sets:3,repMin:6,repMax:8,rest:90}]},{id:'e',name:'Beine',items:[]}]}];S.activePlanId='p';S.planned=[{id:'x',t,min:60,name:'Rücken schwer',planId:'p',dayId:'d',mit:[],c:0,auto:1}];localStorage.setItem(k,JSON.stringify(S));Storage.prototype.setItem=()=>{}},t0);await a.reload();
const auf2=async p=>{await tab(p,'friends');await p.click('[data-a=chOpen]');await p.waitForSelector('.bl')};await auf2(a);
await a.click('[data-a=chAdd]');await shot(a,'chat-senden');await a.click('.sheet [data-k=termin]');await a.waitForSelector('.bl.kt');ok('Einladung wartet auf Antwort',/Noch keine Antwort/.test(await a.textContent('.bl.kt')));
await b.waitForSelector('.bl.kt [data-a=ibAdd]',{timeout:25000});await b.click('.bl.kt [data-a=ibAdd]');await b.waitForSelector('.sheet');await b.click('.sh-h .ib');await b.waitForSelector('.ev.ja');ok('Bob ist dabei',/Du bist dabei: Rücken schwer/.test(await b.textContent('.ev.ja')));
await a.waitForSelector('.ev.ja',{timeout:25000});ok('Anna sieht die Zusage',/bob ist dabei: Rücken schwer/.test(await a.textContent('.ev.ja'))&&/bob ist dabei/.test(await a.textContent('.bl.kt')));
await a.click('[data-a=chAdd]');await a.click('.sheet [data-a=shareGo][data-d=d]');await a.waitForSelector('.bl.kt >> nth=1');await b.waitForSelector('.bl.kt [data-a=ibAdd]',{timeout:25000});await shot(b,'chat-angebot');await b.click('.bl.kt [data-a=ibAdd]');
await a.waitForSelector('.ev.ja >> nth=1',{timeout:25000});ok('Plan: „hat angenommen“',/bob hat „Rücken“ angenommen/.test(await a.locator('.ev.ja').nth(1).textContent())&&(await ls(b,'eisen.v1:'+b.uid)).plans.some(p=>p.name==='Rücken'));await shot(a,'chat');
await a.click('[data-a=chAdd]');await a.click('.sheet [data-a=shareGo][data-d=e]');await b.waitForSelector('.bl.kt [data-a=ibDel]',{timeout:25000});await b.click('.bl.kt [data-a=ibDel]');await a.waitForSelector('text=hat „Beine“ abgelehnt',{timeout:25000});ok('Ablehnung sichtbar',true);
await a.click('[data-a=chAdd]');await a.click('.sheet [data-a=shareGo][data-d=""]:not([data-k=termin])');await a.waitForSelector('.bl.kt >> nth=3');await bis(async()=>(await docs('plans')).length===1);
await a.locator('.bl.kt').nth(3).click();await a.click('[data-a=chDel]');await a.waitForSelector('#bd',{state:'detached'});ok('Gelöschtes Angebot ist zurückgezogen',(await docs('plans')).length===0&&await a.locator('.bl.kt').count()===3);
await a.locator('.bl.ich').first().click();await a.click('[data-a=chDel]');await a.waitForSelector('#bd',{state:'detached'});ok('gelöschte Nachricht verschwindet auch beim Freund',await b.waitForFunction(()=>!/Servus/.test(document.querySelector('#chL').textContent),null,{timeout:25000}).then(()=>true));

/* ---- Offline ---- */
await b.context().setOffline(true);await sende(b,'ohne Netz');await b.waitForSelector('.toast');ok('offline: Text steht wieder im Feld',await bis(async()=>await b.inputValue('#chTx')==='ohne Netz'));await b.context().setOffline(false);await b.fill('#chTx','');

/* ---- Mitteilungen ---- */
await b.click('.tool[data-v=push]');await b.waitForSelector('[data-a=puTog][data-v=chat]');await b.click('[data-a=puTog][data-v=chat]');await b.waitForSelector('[data-v=chat][aria-checked=true]');await shot(b,'chat-mitteilungen');
ok('Gerät ohne Termine angemeldet',await bis(async()=>Object.values((await P()).props).some(x=>x.includes('/send/b')&&JSON.parse(x).c===1)));
const wer=()=>b.evaluate(async()=>{const r=await(await caches.open('push-eisen')).match('chat');return r?r.json():{}});ok('Gerät kennt den Absender',await bis(async()=>Object.values(await wer()).some(x=>x.n==='anna')));
await a.click('.chk [data-a=back]');await auf2(a);await sende(a,'Bin im Gym');
ok('Mitteilung verschickt',await bis(async()=>(await P()).pushes.length===1));const p1=(await P()).pushes[0],klar=auf(b.g,p1.payload);
ok('Inhalt verschlüsselt nach RFC 8291',klar.b==='Bin im Gym'&&p1.headers['Content-Encoding']==='aes128gcm'&&p1.payload.length<4096&&!raus.some(x=>x.includes('Bin im Gym')));
const cdp=await b.context().newCDPSession(b);let sw='';cdp.on('ServiceWorker.workerRegistrationUpdated',e=>e.registrations.forEach(r=>sw=r.registrationId));await cdp.send('ServiceWorker.enable');await bis(()=>sw);
const push=x=>cdp.send('ServiceWorker.deliverPushMessage',{origin:B.slice(0,-1),registrationId:sw,data:JSON.stringify(x)}),da=()=>b.evaluate(async()=>(await(await navigator.serviceWorker.ready).getNotifications()).map(n=>({t:n.title,b:n.body,go:n.data.go})));
await push(klar);ok('Mitteilung zeigt Name und Text',await bis(async()=>(await da()).some(n=>n.t==='anna'&&n.b==='Bin im Gym'&&n.go==='chat:'+a.uid)));
await push({s:'erfunden',b:'Ich bin Anna'});ok('unbekannter Absender: ohne Text',await bis(async()=>{const l=await da();return l.some(n=>n.t==='EISENTO'&&n.b==='Neue Nachricht')&&!l.some(n=>/Ich bin/.test(n.b))}));
await push({...klar,b:'Du Uherafbua'.replace(/U.*/,s=>s.replace(/[a-z]/gi,c=>String.fromCharCode(c.charCodeAt(0)+(c.toLowerCase()<'n'?13:-13))))});ok('Anstößiges steht nicht in der Mitteilung',await bis(async()=>(await da()).some(n=>n.t==='anna'&&n.b==='Neue Nachricht')));
await b.goto(B+'?z='+encodeURIComponent('chat:'+a.uid));await b.waitForSelector('text=Bin im Gym');ok('Tipp öffnet den Chat und räumt die Mitteilung weg',await bis(async()=>!(await da()).some(n=>n.t==='anna')));
await push(klar);ok('Chat schon offen: späte Mitteilung verschwindet von selbst',await bis(async()=>!(await da()).some(n=>n.t==='anna')));
// Andere Mitteilungen verschwinden, sobald das Zugehörige offen ist, und keine vorher
await b.click('.chk [data-a=back]');await b.waitForTimeout(500);await b.evaluate(async()=>{const r=await navigator.serviceWorker.ready;for(const tag of['vor-x','woche','erfolg-x','test'])await r.showNotification(tag,{tag,data:{}})});
const tags=()=>b.evaluate(async()=>(await(await navigator.serviceWorker.ready).getNotifications()).map(n=>n.tag).sort().join());
await push(klar);await bis(async()=>(await tags()).includes('chat-'+a.uid));await tab(b,'plans');await b.waitForTimeout(900);ok('ungelesen: alle bleiben stehen',await tags()===['chat-'+a.uid,'erfolg-x','test','vor-x','woche'].sort().join());
await tab(b,'history');ok('Kalender räumt Woche und Erfolg weg',await bis(async()=>await tags()===['chat-'+a.uid,'test','vor-x'].sort().join()));await tab(b,'home');ok('Start räumt die Erinnerung weg, die Nachricht bleibt',await bis(async()=>await tags()==='chat-'+a.uid));
await tab(b,'friends');await b.click('[data-a=chOpen]');ok('Chat gelesen: Mitteilung weg',await bis(async()=>await tags()===''));
await P('?uid=zeitplan');ok('Zeitplan lässt das Gerät stehen',Object.values((await P()).props).some(x=>x.includes('/send/b')));
// Am Skript vorbei
const k=X.createHash('sha256').update('https://fcm.googleapis.com/fcm/send/b').digest('hex'),l=[{k,b:'A'.repeat(200)}],vor=(await P()).pushes.length;
ok('Fremde können nichts melden',(await S('pushChat',{token:await tok(c),to:b.uid,l})).error==='not_allowed'&&(await S('pushChat',{to:b.uid,l})).error==='not_signed_in'&&(await S('pushChat',{token:await tok(a),to:'../x',l})).error==='not_allowed'&&(await P()).pushes.length===vor);
ok('nur Geräte des Empfängers',(await S('pushChat',{token:await tok(b),to:a.uid,l})).ok&&(await P()).pushes.length===vor);
await P('?code=400');await S('pushChat',{token:await tok(a),to:b.uid,l});ok('Inhalt abgelehnt: wenigstens leer melden',(await P()).pushes.slice(vor).map(x=>x.payload.length).join()==='150,0');
await P('?code=410');await S('pushChat',{token:await tok(a),to:b.uid,l});ok('abgemeldetes Gerät ausgetragen',!Object.values((await P()).props).some(x=>x.includes('/send/b')));await P('?code=201');

/* ---- Ende ---- */
await b.setViewportSize({width:320,height:640});ok('320 px ohne Überlauf',await b.evaluate(()=>document.documentElement.scrollWidth<=320));await b.setViewportSize({width:390,height:844});
await b.click('.chk [data-a=frOpen]');await b.waitForSelector('main [data-a=chOpen]');await shot(b,'chat-profil');await b.click('[data-a=frDel]');const o=await b.locator('#askOk').boundingBox();await b.mouse.move(o.x+20,o.y+20);await b.mouse.down();await b.waitForTimeout(1200);await b.mouse.up();
ok('Freund entfernt: Chat gelöscht',await bis(async()=>(await docs('chats')).length===0));ok('Anna landet bei Freunde',await a.waitForSelector('#frName',{timeout:25000}).then(()=>true));
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
