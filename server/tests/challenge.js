// Monats-Challenge mit drei Konten: mitmachen, Rangliste, einladen, nachträgliche Freunde, Monatswechsel mit Münzen, aussteigen, Prüfung fremder Angaben.
// Anna ist mit Bob und Carl befreundet, Bob und Carl nicht miteinander. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents',own={authorization:'Bearer owner'},PW='langes-passwort',TAG=864e5;
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const docs=async c=>(await js(N+'/'+c,undefined,own)).documents||[];
// Der Test braucht fünf vergangene Tage im selben Monat. Am Monatsanfang geht die Uhr der Seiten deshalb ein paar Tage zurück.
const h=new Date(),BASIS=h.getDate()<7?-(h.getDate()+3)*TAG:0,jetzt=new Date(+h+BASIS),NEU=new Date(jetzt.getFullYear(),jetzt.getMonth()+1,1,12).getTime()-h.getTime();
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[],raus=[];
const uhr=b=>{const D=Date,ab=()=>+(localStorage.getItem('test.off')??b);window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+ab())}static now(){return D.now()+ab()}}};
const mk=async()=>{const c=await br.newContext({k3:!!process.env.K3,viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.addInitScript(uhr,BASIS);await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.setDefaultTimeout(9000);p.on('console',m=>process.env.LAUT&&console.log(m.text().slice(0,900)));p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>raus.push(r.postData()||''));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(process.env.K3?6000:2300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`,fullPage:true})}};
const tab=(p,v)=>p.click(`[data-a=tab][data-v=${v}]`),ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),stand=p=>ls(p,'eisen.v1:'+p.uid);
const neu=async(p,u)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:'{"approved":true}'},own);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const bis=async f=>{for(let i=0;i<60;i++){if(await f())return true;await new Promise(r=>setTimeout(r,150))}return false};
const freunde=async(x,y,n)=>{await tab(x,'home');await tab(x,'friends');await x.fill('#frName',n);await x.click('main [type=submit]');await x.waitForSelector('text=Wartet auf Antwort');await y.reload();await tab(y,'friends');await y.click('[data-a=frAns][data-y="1"]');await y.waitForSelector('[data-a=chOpen]')};
const seite=async p=>{await p.reload();await tab(p,'friends');await p.waitForSelector('[data-a=chOpen]');await p.click('main [data-a=moAuf]');await p.waitForSelector('main [data-a=moJa],main .mol')};
// Die Rangliste als „Platz Name Zahl“
const liste=p=>p.locator('main .mol .li').evaluateAll(l=>l.map(x=>[...x.children].map(y=>y.textContent).join(' ')).join(', '));
const wird=(p,s)=>bis(async()=>{if(await liste(p)===s)return true;await seite(p);return false});
const schmal=async(p,n)=>{await p.setViewportSize({width:320,height:640});const w=await p.evaluate(()=>{const w=document.documentElement.scrollWidth;if(w>320)console.log([...document.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>321).map(e=>e.outerHTML.slice(0,90)).join('|'));return w});await p.setViewportSize({width:390,height:844});ok(n+': 320 px ohne Überlauf',w<=320)};
// Trägt je Tag ein Training ein. Bis zum Neuladen speichert die Seite nichts mehr, sonst überschriebe sie es.
const train=(p,tage,sets,kg=50)=>p.evaluate(([tage,n,w])=>{const k='eisen.v1:'+JSON.parse(localStorage.getItem('eisen.session')).uid,s=JSON.parse(localStorage.getItem(k));for(const t of tage){const d=Date.now()+t*864e5;s.workouts.push({id:'w'+Math.random().toString(36).slice(2,9),name:'Geheimtraining',start:d,end:d+36e5,prs:[],entries:[{exId:'bank',sets:[{type:'W',w:20,r:10,done:true},...Array.from({length:n},()=>({type:'N',w,r:10,done:true}))]}]})}s.workouts.sort((x,y)=>x.start-y.start);s.updatedAt=Date.now()+1;localStorage.setItem(k,JSON.stringify(s));Storage.prototype.setItem=()=>{}},[tage,sets,kg]);
const vor=(p,ms)=>p.evaluate(x=>localStorage.setItem('test.off',x),ms),muenz=p=>p.evaluate(()=>EISEN.muenzen());

const [a,b,c]=await Promise.all([mk(),mk(),mk()]);await Promise.all([neu(a,'anna'),neu(b,'bob'),neu(c,'carl')]);
await a.click('[data-a=alles]');await a.click('.sheet [data-a=alGo][data-n=Monats-Challenge]');
await a.waitForSelector('main [data-a=toFriends]');ok('ohne Freunde: Hinweis statt Rangliste',/mindestens einen Freund/.test(await a.textContent('main')));
await freunde(a,b,'bob');await a.reload();

/* ---- Mitmachen ---- */
await a.waitForSelector('.tabs');await bis(()=>a.evaluate(()=>!EISEN.kontoLaedt()));await a.click('[data-a=alles]');await a.click('.sheet [data-a=alGo][data-n=Monats-Challenge]');await a.waitForSelector('main [data-a=moJa]');ok('mit zwei Tipps über „Mehr“ erreichbar, vorher steht da, was Freunde sehen',/Alle deine Freunde, auch spätere, sehen/.test(await a.textContent('main')));await shot(a,'mo-start');await schmal(a,'Start');
await train(a,[0,-1,-2],4);await a.reload();const leer=JSON.stringify((await docs('chats')).map(d=>d.fields.enc.stringValue.length));await a.waitForTimeout(1500);ok('ohne Mitmachen geht nichts hinaus',JSON.stringify((await docs('chats')).map(d=>d.fields.enc.stringValue.length))===leer);
await seite(a);await a.click('[data-a=moJa]');await a.waitForSelector('main .mol');ok('Anna steht da, der Monat zählt von Anfang an',await liste(a)==='1 Du 3');
await a.click('[data-a=moEin]');await bis(async()=>/Eingeladen/.test(await a.textContent('main')));ok('Bob ist eingeladen, nur einmal im Monat',!await a.locator('[data-a=moEin]').count());
await b.reload();await tab(b,'friends');await b.waitForSelector('[data-a=chOpen]');ok('Bob: Zeile auf der Freunde-Seite',/anna ist schon dabei/.test(await b.textContent('main [data-a=moAuf]')));ok('Glocke zählt die Einladung',await b.evaluate(()=>EISEN.lage().l.some(x=>/Monats-Challenge/.test(x.b))));await shot(b,'mo-freunde');
await b.click('main [data-a=chOpen]');await b.waitForSelector('#chL [data-a=moAuf]');await shot(b,'mo-chat');await b.click('#chL [data-a=moAuf]');await b.waitForSelector('main [data-a=moJa]');await train(b,[0,-1],6);await seite(b);await b.click('[data-a=moJa]');await b.waitForSelector('main .mol');ok('Bob sieht Anna sofort',await liste(b)==='1 anna 3, 2 Du 2');
ok('Anna sieht Bob',await wird(a,'1 Du 3, 2 bob 2'));
ok('nichts Lesbares geht hinaus',!raus.some(x=>/Geheimtraining|"mo":/.test(x))&&!/Geheim/.test(JSON.stringify(await docs('chats'))));

/* ---- Später dazugekommen, nicht mit allen befreundet ---- */
await freunde(a,c,'carl');await seite(a);await seite(c);ok('neuer Freund sieht Anna, ohne dass sie etwas tut',await bis(async()=>{if(/anna ist schon dabei/.test(await c.textContent('main')))return true;await seite(c);return false}));
await train(c,[0,-1,-2],1,200);await seite(c);await c.click('[data-a=moJa]');await c.waitForSelector('main .mol');ok('gleich viele Tage, gleicher Platz',/^1 .*, 1 .*/.test(await liste(c)));ok('Carl sieht Bob nicht',!/bob/.test(await c.textContent('main')));
ok('Anna sieht beide',await wird(a,'1 Du 3, 1 carl 3, 3 bob 2'));await seite(b);ok('Bob sieht Carl nicht',!/carl/.test(await b.textContent('main')));
await a.click('[data-a=moSicht][data-v="1"]');ok('nach Sätzen',await liste(a)==='1 Du 12, 1 bob 12, 3 carl 3');await a.click('[data-a=moSicht][data-v="2"]');ok('nach Gewicht',await liste(a)==='1 Du 6.000 kg, 1 carl 6.000 kg, 1 bob 6.000 kg');await shot(a,'mo-kg');await schmal(a,'Rangliste');await a.click('[data-a=moSicht][data-v="0"]');await shot(a,'mo-liste');
await train(b,[-2,-3],2);await b.reload();await b.waitForSelector('main');ok('neuer Stand kommt nach dem Training von selbst an',await wird(a,'1 bob 4, 2 Du 3, 2 carl 3'));

/* ---- Zweites Gerät ohne diese Trainings ---- */
const cc=await a.context().storageState();const a2=await mk();await a2.evaluate(o=>{for(const{name,value}of o)if(!/^eisen\.v1/.test(name))localStorage.setItem(name,value);localStorage.removeItem('eisen.geraet');Storage.prototype.setItem=()=>{}},cc.origins[0].localStorage);
await a2.reload();a2.uid=a.uid;await a2.waitForSelector('.tabs');await a2.waitForTimeout(2500);await seite(b);ok('zweites Gerät ohne Trainings verkleinert nichts',await liste(b)==='1 Du 4, 2 anna 3');await a2.context().close();

/* ---- Monatswechsel ---- */
const m0=await Promise.all([a,b,c].map(muenz));await vor(a,NEU);await seite(a);ok('neuer Monat beginnt bei null, die anderen fehlen noch nicht',await liste(a)==='1 Du 0, 1 bob 0, 1 carl 0');ok('noch kein Ergebnis, solange Zahlen fehlen',!(await stand(a)).monate.length);
await vor(c,NEU);await c.reload();await c.waitForSelector('.sheet');ok('Carl: Anna ist fertig, Ergebnis geht auf',/Platz 1 von 2/.test(await c.textContent('.sheet')));await c.click('.sheet [data-a=close]');
await vor(b,NEU);await b.reload();await b.waitForSelector('.sheet');await shot(b,'mo-ergebnis');ok('Bob hat gewonnen',/Platz 1 von 2/.test(await b.textContent('.sheet'))&&/100 Münzen für dich/.test(await b.textContent('.sheet')));await b.click('.sheet [data-a=moAuf]');await b.waitForSelector('main .mol');await shot(b,'mo-neu');
await a.reload();await a.waitForSelector('.sheet');ok('Anna: Platz 2 von 3, Bob vorne',/Platz 2 von 3/.test(await a.textContent('.sheet'))&&/bob lag mit 4 vorne/.test(await a.textContent('.sheet')));await a.click('.sheet [data-a=close]');
const m1=await Promise.all([a,b,c].map(muenz));ok('Münzen: 50, 100, 100',m1.map((x,i)=>x-m0[i]).join()==='50,100,100');
await seite(a);ok('steht unter „Bisher“, einmal',(await stand(a)).monate.length===1&&/Platz 2 von 3/.test(await a.textContent('main')));await train(a,[-20],3);await seite(a);ok('nachgetragene Trainings ändern das Ergebnis nicht',(await stand(a)).monate[0].ich===3&&(await stand(a)).monate.length===1);
ok('Eintrag in der Glocke',await a.evaluate(()=>localStorage.getItem('eisen.glocke').includes('Monats-Challenge: Platz 2 von 3')));

/* ---- Aussteigen ---- */
await a.click('[data-a=moAus]');await a.click('#askOk');await a.waitForSelector('main [data-a=moJa]');ok('ausgestiegen, Ergebnis bleibt',/Bisher/.test(await a.textContent('main')));
for(const p of[b,c]){await seite(p);ok('Anna ist bei '+(p===b?'Bob':'Carl')+' weg',await wird(p,'1 Du 0'))}
await train(a,[0],2);await a.reload();await a.waitForTimeout(2000);await seite(b);ok('neue Trainings gehen nach dem Aussteigen nicht hinaus',await liste(b)==='1 Du 0');
await seite(a);ok('bleibt nach dem Neuladen ausgestiegen',await a.locator('[data-a=moJa]').count()===1);await a.click('[data-a=moJa]');await a.waitForSelector('main .mol');ok('wieder eingestiegen',await wird(b,'1 anna 1, 2 Du 0'));

/* ---- Fremde Angaben ---- */
const src=require('fs').readFileSync(__dirname+'/../../docs/index.html','utf8'),fn=src.slice(src.indexOf('function readMo('),src.indexOf('const moDa =')),lies=(o,max=Date.now())=>a.evaluate(([f,o,max])=>new Function('E',f+';return readMo')(EISEN)(o,max),[fn,o,max]);
const g={t:5,l:{f:'gold',k:[],st:[1,1,1,1,1,1]},m:[{m:'2027-01',p:[3,20,900],g:'abc',z:1}]};
ok('Gültiges bleibt und ist wieder lesbar',JSON.stringify(await lies(g))===JSON.stringify(await lies(await lies(g)))&&(await lies(g)).m[0].p.join()==='3,20,900');
ok('Zahlen begrenzt',(await lies({...g,m:[{m:'2027-01',p:[1e9,'<b>',-5]}]})).m[0].p.join()==='31,0,0');
ok('Unsinniges fällt weg',!(await lies({...g,m:[{m:'<img>',p:[1,1,1]},{m:'2027-13',p:[1,1,1]}]})).m.length&&!(await lies({...g,m:[{m:'2027-01',p:'x'},null]})).m.length);
const x=await lies({t:9e15,l:{f:'<b>',k:['<b>'],st:'x'},m:[{m:'2027-01',p:[1,1,1],g:'<b>',z:'1',q:'<b>'},{m:'2027-01',p:[9,9,9]}],q:'<b>'},1000);ok('nichts Fremdes bleibt stehen, doppelter Monat einmal, Zeit nicht in der Zukunft',!JSON.stringify(x).includes('<b>')&&x.m.length===1&&x.t===1000);
ok('Müll statt Eintrag',!await lies(5)&&!await lies([])&&!await lies({t:'x'})&&(await lies({t:1,x:1,m:g.m})).m===undefined);
await a.evaluate(()=>{const k='eisen.v1:'+JSON.parse(localStorage.getItem('eisen.session')).uid,s=JSON.parse(localStorage.getItem(k));s.monate.push({...s.monate[0]},{id:'<img src=x>',n:9,platz:1,ich:9,top:9,wer:''},{id:'2026-01',n:9,platz:0,ich:9,top:9},{id:'2026-02',n:'9',platz:1,ich:9,top:9});s.updatedAt=Date.now()+99;localStorage.setItem(k,JSON.stringify(s));Storage.prototype.setItem=()=>{}});await a.reload();await a.waitForSelector('.tabs');ok('Sicherung mit falschen Monaten bringt keine Münzen',await a.evaluate(()=>EISEN.moAlle().length)===1);
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
