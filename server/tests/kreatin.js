// Erinnerungen an Kreatin, Eiweiß und Wasser. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
// Den Push-Dienst des Browsers ersetzt der Test, die Nachricht an sw.js ist echt.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const geraete=async()=>Object.entries((await js(B+'push')).props).filter(x=>x[0]!=='pushNext').map(x=>JSON.parse(x[1]));
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[];
const stub=()=>{let s=JSON.parse(localStorage.getItem('test.sub')||'null');const mk=e=>({endpoint:e,unsubscribe:async()=>{localStorage.removeItem('test.sub');s=null;return true}});
 PushManager.prototype.getSubscription=async()=>s&&mk(s);PushManager.prototype.subscribe=async()=>{s='https://fcm.googleapis.com/fcm/send/k';localStorage.setItem('test.sub',JSON.stringify(s));return mk(s)}};
const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE',permissions:['notifications']});await c.addInitScript(stub);await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));
const p=await c.newPage();p.setDefaultTimeout(9000);await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.on('pageerror',e=>errs.push(e.message));await p.goto(B);
const cdp=await c.newCDPSession(p);let sw='';cdp.on('ServiceWorker.workerRegistrationUpdated',e=>e.registrations.forEach(r=>sw=r.registrationId));await cdp.send('ServiceWorker.enable');await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>1));
const mehr=async()=>{await p.click('.tabs [data-a=alles]');await p.click('#bd [data-n="Kreatin, Eiweiß, Wasser"]')};
await mehr();ok('ohne Konto: Hinweis',/brauchst du ein Konto/.test(await p.textContent('main')));
await p.click('main [data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail','anna@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
await js(A+'projects/demo-eisen/accounts:update',{localId:await p.evaluate(()=>JSON.parse(localStorage.getItem('eisen.session')).uid),emailVerified:true,customAttributes:'{"approved":true}'},{authorization:'Bearer owner'});
await p.click('[data-a=tab][data-v=tools]');await p.reload();await p.waitForSelector('[data-form=setup] #pfName');await p.fill('#pfName','anna');await p.click('[type=submit]');await p.click('[data-a=suEnd]');await p.waitForTimeout(800);

// Zwei Tipps, am Anfang alles aus, der Abschnitt ist zu sehen
await p.click('[data-a=tab][data-v=home]');await mehr();await p.waitForSelector('#puEss');await p.waitForTimeout(500);
ok('zwei Tipps, Abschnitt im Bild, alles aus',await p.evaluate(()=>{const r=document.querySelector('#puEss').getBoundingClientRect();return r.top>0&&r.top<innerHeight/2&&!document.querySelector('[data-a=puTog][aria-checked=true]')}));
const schalter=async(k,an=true)=>{await p.click(`[data-a=puTog][data-v=${k}]`);await p.waitForSelector(`[data-a=puTog][data-v=${k}][aria-checked=${an}]`);await p.waitForTimeout(900)};
const ab=()=>p.evaluate(async()=>{const r=await(await caches.open('push-eisen')).match('liste');return r?r.json():[]}),von=async k=>(await ab()).filter(x=>x.tag===k),cfg=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('eisen.push')));
const um=x=>new Date(x.at).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'});
await schalter('kreatin');let l=await von('kreatin');ok('Kreatin: einmal am Tag um 9, nur Zukünftiges',l.length>=12&&l.every(x=>um(x)==='09:00'&&x.at>Date.now())&&new Set(l.map(x=>x.at)).size===l.length);
ok('ohne Bild',l.every(x=>!x.image));
await p.fill('[data-pz=kreatinZ]','07:45');await p.waitForTimeout(1300);ok('andere Uhrzeit',(await von('kreatin')).every(x=>um(x)==='07:45'));
await schalter('wasser');l=await von('wasser');ok('Wasser: alle 3 Stunden von 9 bis 21 Uhr',l.length>5&&l.every(x=>['09:00','12:00','15:00','18:00','21:00'].includes(um(x))));
await p.click('[data-k=wasserH][data-v="2"]');await p.fill('[data-pz=wasserAb]','22:00');await p.fill('[data-pz=wasserBis]','04:00');await p.waitForTimeout(1300);l=await von('wasser');
ok('Wasser über Mitternacht',l.length>5&&l.every(x=>['22:00','00:00','02:00','04:00'].includes(um(x)))&&new Set(l.map(um)).size===4);
const roh=JSON.stringify((await js(B+'push')).props);ok('Server kennt nur die Uhrzeiten, höchstens 30',(await geraete())[0].t.length<=30&&!/reatin|asser|iwei/.test(roh));
ok('bewusst Ausgeschaltetes und „alles“ bleiben unberührt',await p.evaluate(()=>{const j=Object.values(JSON.parse(localStorage.getItem('eisen.push')).je)[0]||{};return !j.alles&&!(j.aus||[]).length}));

// Viele Termine: Training und Wasser behalten beide Platz
await p.evaluate(()=>{for(let i=1;i<=25;i++)EISEN.addTermin({k:'termin',n:'Training '+i,s:Date.now()+i*864e5,m:60,c:0,i:'t'+i},'bob')});
await schalter('vor');l=await ab();const tr=l.filter(x=>x.tag.startsWith('vor-')).length;ok('12 Plätze für Trainings, 18 für den Rest',l.length===30&&tr===12);
ok('die nächsten zuerst',l.every((x,i)=>!i||x.at>=l[i-1].at)&&l.filter(x=>x.tag.startsWith('vor-')).every(x=>x.t<Date.now()+12.5*864e5));await schalter('vor',false);

// Eiweiß: Text mit Zahlen vom Tag, Ziel erreicht heißt Ruhe
const ess=ew=>p.evaluate(ew=>{const S=JSON.parse(window.__eisenExport()),d=new Date(),h=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;S.diet={on:true,kcal:2000,ew:100,alltag:''};S.eaten=[{id:'q',d:h,m:1,name:'Quark',g:100,kcal:300,ew,kh:5,fe:1,ml:0,por:1},{id:'w',d:h,m:3,tr:1,name:'Wasser',g:750,kcal:0,ew:0,kh:0,fe:0,ml:1}];S.updatedAt=Date.now()+2e6;const k=Object.keys(localStorage).find(k=>k.startsWith('eisen.v1:'))||'eisen.v1';const s=JSON.stringify(S);localStorage.setItem(k,s);Storage.prototype.setItem=()=>{}},ew).then(()=>p.reload()).then(()=>p.waitForTimeout(900));
// Zeitpunkte von heute hängen von der Uhr ab, deshalb wird die Liste mit eigenen Zeiten gefragt. Kurz vor Mitternacht gibt es heute keinen mehr.
const frage=(k,o={},alt=[])=>p.evaluate(([k,o,alt])=>{const d=new Date(Date.now()+6e5),z=`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;return EISEN.pushListe({[k]:true,kreatinZ:z,eiweissZ:z,wasserAb:z,wasserBis:z,wasserH:3,...o},alt)},[k,o,alt]);
const spaet=new Date(Date.now()+6e5).getDate()!==new Date().getDate();
await ess(60);l=await frage('eiweiss');ok('Eiweiß: Stand von heute nur bei heute',(spaet||l[0].body==='Heute eingetragen: 60 von 100 g.')&&!/Heute/.test(l[1].body));
l=await frage('wasser');ok('Wasser: Getrunkenes von heute',(spaet||l[0].body==='Heute eingetragen: 0,75 l.')&&!/Heute/.test(l[1].body));
await ess(120);const voll=await frage('eiweiss');ok('Ziel erreicht: heute nichts mehr, morgen wieder',voll.length===13+(spaet?1:0));
// Fälliges bleibt nur stehen, wenn es schon geplant war
const alt={tag:'kreatin',at:0};{const d=new Date(Date.now()-6e5);d.setSeconds(0,0);alt.at=+d;const z=um(alt);
ok('gerade Vergangenes nur, wenn es geplant war',!(await frage('kreatin',{kreatinZ:z})).some(x=>x.at===alt.at)&&(await frage('kreatin',{kreatinZ:z},[alt])).some(x=>x.at===alt.at))}

// Echte Nachricht: Von zwei fälligen zeigt sich nur die neueste, der Tipp öffnet die Kalorien
await p.evaluate(async()=>{const c=await caches.open('push-eisen');await c.put('liste',new Response(JSON.stringify([{at:Date.now()-5e6,tag:'wasser',title:'alt',body:'',go:'trinken'},{at:Date.now(),tag:'wasser',title:'neu',body:'',go:'trinken'}])))});
await cdp.send('ServiceWorker.deliverPushMessage',{origin:B.slice(0,-1),registrationId:sw,data:''});await p.waitForTimeout(1200);
ok('nur die neueste erscheint',(await p.evaluate(async()=>(await(await navigator.serviceWorker.ready).getNotifications()).map(n=>n.title+n.data.go))).join()==='neutrinken');
await p.goto(B+'?z=trinken');ok('Tipp öffnet die Kalorien',await p.evaluate(()=>EISEN.UI.r)==='food');
await p.click('main [data-a=routine]');await p.waitForSelector('#puEss');ok('Weg von der Kalorienseite',true);

// Unter 18 kein Kreatin
await p.evaluate(()=>{const S=JSON.parse(window.__eisenExport());S.me.bday=(new Date().getFullYear()-16)+'-01-01';S.updatedAt=Date.now()+3e6;const k=Object.keys(localStorage).find(k=>k.startsWith('eisen.v1:'))||'eisen.v1',s=JSON.stringify(S);localStorage.setItem(k,s);Storage.prototype.setItem=()=>{}});await p.reload();await p.waitForTimeout(900);await mehr();await p.waitForSelector('#puEss');
ok('unter 18: kein Schalter, keine Erinnerung',await p.locator('[data-v=kreatin]').count()===0&&await p.locator('[data-v=wasser]').count()===1&&(await frage('kreatin')).length===0);

// Kaputte Angaben, Ausschalten, Abmelden
await p.setViewportSize({width:320,height:640});ok('320 px ohne Überlauf',await p.evaluate(()=>document.documentElement.scrollWidth<=320));
await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('eisen.push'));o.wasserAb='"><img src=x>';o.wasserBis='99:99';o.wasserH=.001;localStorage.setItem('eisen.push',JSON.stringify(o))});await p.reload();await p.waitForTimeout(900);await mehr();await p.waitForSelector('[data-pz=wasserAb]');
ok('ungültige Angaben werden ersetzt',await p.inputValue('[data-pz=wasserAb]')==='09:00'&&await p.inputValue('[data-pz=wasserBis]')==='21:00'&&await p.locator('[data-k=wasserH][aria-pressed=true]').getAttribute('data-v')==='3');
await p.click('[data-a=tab][data-v=home]');await p.evaluate(()=>EISEN.A.sub({v:'account'}));await p.click('[data-a=acOut]');await p.waitForSelector('#acMail');ok('Abmelden trägt aus, merkt sich die Wahl',(await geraete()).length===0&&(await cfg()).wasser===false&&(await cfg()).ruht.wasser===true);
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.message.slice(0,700));process.exit(1)});
