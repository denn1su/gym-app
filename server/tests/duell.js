// Duelle mit Freunden: herausfordern, annehmen, Punktestand, Ergebnis mit Münzen, Ablehnen, Beenden, Prüfung fremder Angaben.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents',own={authorization:'Bearer owner'},PW='langes-passwort',TAG=864e5;
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const docs=async c=>(await js(N+'/'+c,undefined,own)).documents||[];
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[],raus=[];
// Die Uhr der Seite lässt sich um test.off vorstellen, der Server läuft normal weiter.
const uhr=()=>{const D=Date,ab=()=>+(localStorage.getItem('test.off')||0);window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+ab())}static now(){return D.now()+ab()}}};
const mk=async()=>{const c=await br.newContext({k3:!!process.env.K3,viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.addInitScript(uhr);await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>raus.push(r.postData()||''));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(process.env.K3?6000:2300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),stand=p=>ls(p,'eisen.v1:'+p.uid);
const neu=async(p,u)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:'{"approved":true}'},own);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const [a,b]=await Promise.all([mk(),mk()]);await Promise.all([neu(a,'anna'),neu(b,'bob')]);
await tab(a,'friends');ok('ohne Freunde keine Zeile „Duelle“',!await a.locator('main [data-a=duAuf]').count());await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
await tab(b,'friends');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=chOpen]');await tab(a,'friends');await a.waitForSelector('[data-a=chOpen]');
const lade=async p=>{await p.reload();await tab(p,'friends');await p.waitForSelector('[data-a=chOpen]')};
const seite=async p=>{await lade(p);await p.click('main [data-a=duAuf]');await p.waitForSelector('main [data-a=duNeu]')};
const bis=async f=>{for(let i=0;i<60;i++){if(await f())return true;await new Promise(r=>setTimeout(r,150))}return false};
const zahlen=p=>p.locator('main .dua .duf div>.d').allTextContents().then(l=>l.join(':')),schmal=async(p,n)=>{await p.setViewportSize({width:320,height:640});const w=await p.evaluate(()=>document.documentElement.scrollWidth);await p.setViewportSize({width:390,height:844});ok(n+': 320 px ohne Überlauf',w<=320)};
// Trägt ein Training ein, so wie es nach dem Beenden im Speicher steht. Bis zum Neuladen speichert die Seite nichts mehr, sonst überschriebe sie es.
const train=(p,tage,sets,kg=50)=>p.evaluate(([t,n,w])=>{const k='eisen.v1:'+JSON.parse(localStorage.getItem('eisen.session')).uid,s=JSON.parse(localStorage.getItem(k)),d=Date.now()+t*864e5;s.workouts.push({id:'w'+Math.random().toString(36).slice(2,9),name:'Geheimtraining',start:d,end:d+36e5,prs:[],entries:[{exId:'bank',sets:[{type:'W',w:20,r:10,done:true},...Array.from({length:n},()=>({type:'N',w,r:10,done:true}))]}]});s.workouts.sort((x,y)=>x.start-y.start);s.updatedAt=Date.now()+1;localStorage.setItem(k,JSON.stringify(s));Storage.prototype.setItem=()=>{}},[tage,sets,kg]);
const vor=(p,tage)=>p.evaluate(x=>localStorage.setItem('test.off',x),tage*TAG),muenz=p=>p.evaluate(()=>EISEN.muenzen());

/* ---- Herausfordern ---- */
await a.reload();await a.waitForSelector('.tabs');await a.click('[data-a=alles]');await a.click('.sheet [data-a=alGo][data-n=Duelle]');await a.waitForSelector('main [data-a=duNeu]');ok('mit zwei Tipps über „Mehr“ erreichbar',true);await shot(a,'duell-leer');
await train(a,-1,9);await seite(a);await a.click('main [data-a=duNeu]');await a.waitForSelector('#duW');ok('einziger Freund ist schon gewählt, drei Arten',await a.locator('.duw button').count()===3&&/bob herausfordern/.test(await a.textContent('[data-a=duLos]')));await shot(a,'duell-neu');
await a.click('[data-a=duArt][data-v=saetze]');await a.click('[data-a=duLos]');await a.waitForSelector('main [data-a=duWeg]');ok('wartet auf Antwort',/bob.*noch keine Antwort/.test(await a.textContent('main')));
await a.click('main [data-a=duNeu]');ok('nur ein Duell je Freund',/nur ein Duell auf einmal/.test(await a.textContent('.sheet')));await a.click('.sh-h .ib');

/* ---- Annehmen ---- */
await lade(b);ok('Anfrage auf der Freunde-Seite',/anna fordert dich zum Duell heraus/.test(await b.textContent('main .wart')));await shot(b,'duell-anfrage');
ok('Glocke zählt sie',await b.evaluate(()=>EISEN.lage().l.some(x=>x.g==='duell')));
await b.click('main [data-a=chOpen]');await b.waitForSelector('#chL [data-a=duJa]');await shot(b,'duell-chat');await b.click('#chL [data-a=duJa]');await b.waitForSelector('.ev.ja');ok('im Chat angenommen',/Du nimmst das Duell an/.test(await b.textContent('.ev.ja')));
await seite(a);ok('Anna sieht es laufen, Altes zählt nicht',await zahlen(a)==='0:0'&&/Noch 7 Tage/.test(await a.textContent('main .dua')));

/* ---- Punktestand ---- */
await train(a,0,4);await a.reload();await seite(a);ok('eigener Stand ohne Aufwärmsätze',await zahlen(a)==='4:0'&&/Du liegst vorne/.test(await a.textContent('.dus')));
await seite(b);ok('Bob sieht Annas Stand',await bis(async()=>{if(await zahlen(b)==='0:4')return true;await seite(b);return false})&&/anna liegt vorne/.test(await b.textContent('.dus')));await shot(b,'duell-laeuft');await schmal(b,'Duell');
ok('Trainings selbst gehen nicht hinaus',!raus.some(x=>/Geheimtraining|saetze|"p":4/.test(x))&&!/saetze|Geheimtraining/.test(JSON.stringify(await docs('chats'))));
await train(b,0,6);await b.reload();await seite(b);ok('Bob holt auf',await zahlen(b)==='6:4');await seite(a);ok('Anna sieht es',await bis(async()=>{if(await zahlen(a)==='4:6')return true;await seite(a);return false}));
// Nach dem Training steht der Stand auf der Ergebnisseite
await a.evaluate(()=>{const k='eisen.v1:'+JSON.parse(localStorage.getItem('eisen.session')).uid,s=JSON.parse(localStorage.getItem(k));s.current={id:'jetzt123',name:'Jetzt',start:Date.now(),entries:[{id:'e',exId:'bank',sets:[1,2,3].map(()=>({type:'N',w:60,r:8,done:true}))}]};s.updatedAt=Date.now()+5;localStorage.setItem(k,JSON.stringify(s));Storage.prototype.setItem=()=>{}});await a.reload();await a.waitForSelector('main');await a.waitForTimeout(1500);
await a.evaluate(()=>{EISEN.A.finish()});await a.click('#askOk');await a.waitForSelector('.ende');ok('Ergebnisseite zeigt das Duell',/7/.test(await a.textContent('main .dua .duf'))&&await zahlen(a)==='7:6');await shot(a,'duell-nach-training');await a.click('[data-a=sumDone]');
await seite(b);ok('neuer Stand kommt an',await bis(async()=>{if(await zahlen(b)==='6:7')return true;await seite(b);return false}));

/* ---- Ergebnis ---- */
const ma=await muenz(a),mb=await muenz(b);await vor(a,8);await lade(a);await a.click('main [data-a=duAuf]');await a.waitForSelector('main .dua');ok('zu Ende, Bobs letzter Stand fehlt noch',/letzte Stand von bob/.test(await a.textContent('main .dus'))&&!(await stand(a)).duelle.length);
await vor(b,8);await b.reload();await b.waitForSelector('.sheet .dua');ok('Bob: Fenster mit dem Ergebnis',/Duell verloren/.test(await b.textContent('.sheet'))&&/anna hat gewonnen/.test(await b.textContent('.sheet .dus')));await b.click('.sheet [data-a=close]');
await a.reload();await a.waitForSelector('.sheet .dua');ok('Anna hat gewonnen',/Duell gewonnen/.test(await a.textContent('.sheet'))&&/100 Münzen für dich/.test(await a.textContent('.sheet .dua')));await shot(a,'duell-sieg');await a.click('.sheet [data-a=close]');
ok('100 Münzen für die Siegerin, keine für den Verlierer',await muenz(a)===ma+100&&await muenz(b)===mb);
const da=(await stand(a)).duelle,dbb=(await stand(b)).duelle;ok('beide haben dasselbe Ergebnis',da.length===1&&dbb.length===1&&da[0].ich===7&&da[0].er===6&&dbb[0].ich===6&&dbb[0].er===7&&da[0].id===dbb[0].id);
await seite(a);ok('steht unter „Bisher“, zählt nur einmal',/1 gewonnen, 0 verloren/.test(await a.textContent('main'))&&/7 zu 6/.test(await a.textContent('main'))&&(await stand(a)).duelle.length===1);await shot(a,'duell-bisher');
ok('Eintrag in der Glocke',await a.evaluate(()=>JSON.stringify(localStorage.getItem('eisen.glocke')).includes('Duell gegen bob gewonnen')));

/* ---- Ablehnen, zurückziehen, beenden ---- */
await vor(a,0);await vor(b,0);
await seite(b);await b.click('main [data-a=duNeu]');await b.click('[data-a=duLos]');await b.waitForSelector('[data-a=duWeg]');await seite(a);await b.click('[data-a=duWeg]');await b.waitForSelector('[data-a=duWeg]',{state:'detached'});
await a.click('main [data-a=duJa]');await a.waitForSelector('.toast');ok('Zurückgezogenes lässt sich nicht mehr annehmen',/gibt es nicht mehr/.test(await a.textContent('.toast'))&&await bis(async()=>!await a.locator('main [data-a=duJa]').count()));
await b.click('main [data-a=duNeu]');await b.click('[data-a=duLos]');await b.waitForSelector('[data-a=duWeg]');await seite(a);await a.click('main [data-a=duNein]');await bis(async()=>!await a.locator('main [data-a=duNein]').count());
await seite(b);ok('abgelehnt: nichts läuft',!await b.locator('main .dua,main [data-a=duWeg]').count());await b.click('main [data-a=duNeu]');await b.click('[data-a=duArt][data-v=kg]');await b.click('[data-a=duLos]');await b.waitForSelector('[data-a=duWeg]');await seite(a);await a.click('main [data-a=duJa]');await a.waitForSelector('main .dua');
await train(a,0,3,125);await a.reload();await seite(a);ok('bewegtes Gewicht',/3\.750 kg/.test(await zahlen(a)));await schmal(a,'Gewicht');await shot(a,'duell-kg');
await seite(b);await b.click('[data-a=duAb]');await b.waitForSelector('#askOk');const o=await b.locator('#askOk').boundingBox();await b.mouse.move(o.x+20,o.y+20);await b.mouse.down();await b.waitForTimeout(1200);await b.mouse.up();ok('beendet',await bis(async()=>!await b.locator('main .dua').count()));
await seite(a);ok('auch bei Anna weg, keine Münzen',!await a.locator('main .dua').count()&&await muenz(a)===(await a.evaluate(()=>EISEN.muenzen()))&&(await stand(a)).duelle.length===1);
await a.click('main [data-a=duNeu]');await a.click('.sh-h .ib');await tab(a,'friends');await a.click('main [data-a=frOpen]');await a.waitForSelector('.frk [data-a=duNeu]');await shot(a,'duell-profil');await schmal(a,'Profil');

/* ---- Fremde Angaben ---- */
const src=require('fs').readFileSync(__dirname+'/../../docs/index.html','utf8'),fn=src.slice(src.indexOf('function readDu('),src.indexOf('// Beide Seiten zusammen.')),lies=(l,max)=>a.evaluate(([f,l,max])=>{const E=EISEN,DUTAG=864e5,istId=v=>typeof v==='string'&&/^[\w-]{6,24}$/.test(v);return new Function('E','DUTAG','istId',f+';return readDu')(E,DUTAG,istId)(l,max)},[fn,l,max]);
const t=Date.now(),g={i:'abcdef12',a:'tage',t,p:3,j:1,s:t,e:t+7*TAG,l:{f:'gold',k:[],st:[1,1,1,1,1,1]}};
ok('gültiger Eintrag bleibt',(await lies([g],t+6e4))[0].p===3);
const bad=await lies([{...g,i:'<img>'},{...g,i:'art00001',a:'constructor'},{...g,i:'lang0001',e:t+90*TAG},{...g,i:'kurz0001',e:t+36e5},{...g,i:'frueh001',s:t-9*TAG,e:t-2*TAG},null,5,{...g,i:'text0001',t:'x'}],t+6e4);ok('Unsinniges fällt weg',bad.length===0);
const x=await lies([{...g,p:1e9,z:'1',g:'<b>',l:{f:'<b>',k:['<b>'],st:'x'}},{...g,p:9}],t+6e4);ok('Zahlen begrenzt, doppelte Kennung einmal, Aussehen geprüft',x.length===1&&x[0].p===8&&!x[0].z&&!x[0].g&&!JSON.stringify(x).includes('<b>'));
ok('Müll statt Liste',(await lies({a:1},t)).length===0);
await a.evaluate(()=>{const k='eisen.v1:'+JSON.parse(localStorage.getItem('eisen.session')).uid,s=JSON.parse(localStorage.getItem(k));s.duelle.push({...s.duelle[0]},{id:'<img src=x>',a:'tage',s:1,e:2,ich:9,er:1},{id:'falsch01',a:'__proto__',s:1,e:2,ich:9,er:1},{id:'falsch02',a:'tage',s:1,e:2,ich:'9',er:1});s.updatedAt=Date.now()+99;localStorage.setItem(k,JSON.stringify(s));Storage.prototype.setItem=()=>{}});await a.reload();await a.waitForSelector('.tabs');ok('Sicherung mit falschen Duellen bringt keine Münzen',await a.evaluate(()=>EISEN.duAlle().length)===1);
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
