// Erinnerungen, die nicht verloren gehen dürfen: App sofort geschlossen, kurzfristig geplant, Kontowechsel, Abmelden, Server vergisst das Gerät.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright. Den Push-Dienst des Browsers ersetzt der Test.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const min=()=>Math.floor(Date.now()/6e4),liste=async()=>Object.entries((await js(B+'push')).props).filter(x=>x[0]!=='pushNext').map(x=>JSON.parse(x[1]));
const warte=ms=>new Promise(r=>setTimeout(r,ms)),hat=async(f,ms=5000)=>{for(const e=Date.now()+ms;Date.now()<e;await warte(150))if(f(await liste()))return true;return false};
const zeiten=l=>l.flatMap(x=>x.t);
let p;
(async()=>{
const ids={};
const br=await chromium.launch({channel:'chromium'}),errs=[];
const stub=()=>{let s=JSON.parse(localStorage.getItem('test.sub')||'null');const mk=e=>({endpoint:e,unsubscribe:async()=>{localStorage.removeItem('test.sub');s=null;return true}});
 PushManager.prototype.getSubscription=async()=>s&&mk(s);PushManager.prototype.subscribe=async()=>{s='https://fcm.googleapis.com/fcm/send/g'+Math.random();localStorage.setItem('test.sub',JSON.stringify(s));return mk(s)}};
const c=await br.newContext({viewport:{width:390,height:844},timezoneId:'Europe/Berlin',locale:'de-DE',permissions:['notifications']});await c.addInitScript(stub);await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));
const auf=async()=>{p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));await p.goto(B)};await auf();
const ls=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),tab=async v=>{if(v==='tools')await p.click('.tabs .mitte');await p.click(`[data-a=tab][data-v=${v}]`)};
const konto=async()=>{await p.waitForTimeout(1500);if(await p.locator('[data-a=suEnd]').count())await p.click('[data-a=suEnd]');await tab('tools');await p.waitForLoadState('networkidle');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]')};
const seite=async()=>{await tab('tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=push]')};
const neu=async n=>{await p.click('[data-v=signup]');await p.fill('#acMail',n+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 ids[n]=(await ls('eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:ids[n],emailVerified:true,customAttributes:'{"approved":true}'},own);
 await p.reload();await p.waitForSelector('[data-form=setup] #pfName',{timeout:15000}).catch(async()=>{await tab('tools');await p.reload();await p.waitForSelector('[data-form=setup] #pfName')});await p.fill('#pfName',n);await p.click('[type=submit]');await p.click('[data-a=suEnd]')};
// Wie beim Annehmen eines Termins. Jeder andere Weg speichert über dieselbe Stelle.
const setze=(id,t)=>p.evaluate(([id,t])=>{EISEN.addTermin({k:'termin',n:'Training '+id,s:t,m:60,c:0,i:id},'bob')},[id,t]),plane=(id,m)=>setze(id,(min()+m)*6e4);
const abgelegt=()=>p.evaluate(async()=>{const r=await(await caches.open('push-eisen')).match('liste');return r?r.json():[]});

await konto();await neu('anna');await plane('a',300);await seite();await p.click('[data-a=puTog][data-v=vor]');await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.push'))||{}).sent);
ok('eingeschaltet',await hat(l=>zeiten(l).includes(min()+240)||zeiten(l).includes(min()+239)));
ok('Seite nennt die nächste Erinnerung',await p.waitForSelector('main :text("Nächste Erinnerung")',{timeout:4000}).then(()=>true,()=>false));

// 1. Geplant und die App sofort weggelegt oder geschlossen
let t=min()+400;await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>window.weg?'hidden':'visible'})});
await plane('b',400);await p.evaluate(()=>{window.weg=1;document.dispatchEvent(new Event('visibilitychange'))});await warte(120);await p.close();
ok('App gleich nach dem Planen geschlossen',await hat(l=>zeiten(l).some(x=>Math.abs(x-(t-60))<2)));await auf();

// 2. Kurzfristig geplant
t=min()+45;await plane('c',45);ok('45 Minuten vorher geplant: Erinnerung 30 Minuten vorher',await hat(l=>zeiten(l).some(x=>Math.abs(x-(t-30))<2)));
t=min()+22;await plane('d',22);ok('22 Minuten vorher geplant: Erinnerung 15 Minuten vorher',await hat(l=>zeiten(l).some(x=>Math.abs(x-(t-15))<2)));
await plane('e',10);await warte(1200);ok('10 Minuten vorher geplant: keine',!(await abgelegt()).some(x=>x.title.startsWith('Training e ')));
// Schon erinnert: keine zweite mit kürzerem Vorlauf, und der Text bleibt für eine verspätete Nachricht liegen
await plane('f',63);await warte(1500);
const vorher=(await abgelegt()).find(x=>x.title.startsWith('Training f '));await p.evaluate(async()=>{const k=await caches.open('push-eisen'),l=await(await k.match('liste')).json(),x=l.find(y=>y.title.startsWith('Training f '));x.t-=10*6e4;x.at-=10*6e4;await k.put('liste',new Response(JSON.stringify(l)))});await setze('f',vorher.t-10*6e4);await warte(1500);
const f=(await abgelegt()).filter(x=>x.title.startsWith('Training f '));ok('schon fällig: bleibt liegen, keine zweite',f.length===1&&f[0].at===vorher.at-10*6e4&&!zeiten(await liste()).includes(f[0].t/6e4-30));

// 3. Der Server vergisst das Gerät
const token=await p.evaluate(()=>JSON.parse(localStorage.getItem('eisen.session')).at);await js(B+'script',{do:'push',token,sub:await ls('test.sub'),t:[]});ok('Server kennt das Gerät nicht mehr',!(await liste()).length);
await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('eisen.push'));o.sent.z-=13*36e5;localStorage.setItem('eisen.push',JSON.stringify(o));__eisenSave()});ok('nach 12 Stunden neu gemeldet',await hat(l=>l.length===1));
// Das Gerät verliert seine Push-Adresse
await p.evaluate(()=>localStorage.removeItem('test.sub'));await p.reload();ok('neue Push-Adresse ohne Zutun',await hat(l=>l.length===2)&&(await ls('eisen.push')).vor);
// Keine Verbindung beim Planen
await c.route('**/script',r=>r.abort());t=min()+500;await plane('g',500);await warte(1000);await c.unroute('**/script');ok('nach einem Fehler neuer Versuch',await hat(l=>zeiten(l).some(x=>Math.abs(x-(t-60))<2),14000));

// 4. Zweites Konto auf demselben Gerät
await konto();await p.click('[data-a=koOpen]');await p.click('[data-a=koNeu]');await neu('berta');t=min()+600;await plane('z',600);
ok('anderes Konto aktiv: beide werden erinnert',await hat(l=>l.some(x=>x.u===ids.berta&&x.t.some(y=>Math.abs(y-(t-60))<2)&&x.t.length>=4)));
ok('Trainings bleiben getrennt',await p.evaluate(()=>JSON.parse(EISEN.daten.text()).planned.map(x=>x.name).join())==='Training z');
await konto();await p.click('[data-a=koOpen]');await p.click(`[data-a=koWeg][data-v="${ids.anna}"]`);await p.click('#askOk');await warte(1500);
ok('Konto abgemeldet: seine Erinnerungen sind weg',(await abgelegt()).every(x=>x.u===ids.berta)&&(await liste()).some(x=>x.u===ids.berta&&x.t.length===1));

// 5. Abmelden und wieder anmelden
const log=async n=>{await p.waitForSelector('#acMail');await p.fill('#acMail',n+'@test.de');await p.fill('#acPw',PW);await p.click('main [type=submit]');await p.waitForFunction(()=>JSON.parse(localStorage.getItem('eisen.session')));await warte(2500)};
await p.goto(B);await konto();await p.click('[data-a=acOut]');await p.waitForSelector('#acMail');ok('abgemeldet: nichts mehr gespeichert',!(await liste()).some(x=>x.u===ids.berta)&&!await p.evaluate(()=>caches.has('push-eisen'))&&!(await ls('test.sub')));
await log('anna');ok('fremdes Konto: bleibt aus',!(await ls('eisen.push')).vor&&!(await ls('test.sub')));
await p.goto(B);await konto();await p.click('[data-a=acOut]');await log('berta');ok('wieder angemeldet: läuft weiter',await hat(l=>l.some(x=>x.u===ids.berta&&x.t.length===1))&&(await ls('eisen.push')).vor===true);
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(async e=>{if(process.env.SHOTS&&p)await p.screenshot({path:process.env.SHOTS+'/fehler.png'}).catch(()=>{});console.error(e.message.slice(0,900));process.exit(1)});
