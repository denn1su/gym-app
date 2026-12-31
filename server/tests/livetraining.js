// Live-Training: einladen, mitmachen mit denselben Übungen, Sätze sofort beim anderen, Ergebnis, Beenden, Verwerfen, Ablehnen, Funkloch, Prüfung fremder Angaben.
// Auf Handys unter 600 Punkten Höhe steht die Zeile unter dem Knopf, damit er so weit oben bleibt wie ohne sie.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const docs=async c=>(await js(N+'/'+c,undefined,own)).documents||[];
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[],raus=[];
const uhr=()=>{const D=Date,ab=()=>+(localStorage.getItem('test.off')||0);window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+ab())}static now(){return D.now()+ab()}}};
const mk=async()=>{const c=await br.newContext({k3:!!process.env.K3,viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE',serviceWorkers:'block'});await c.addInitScript(uhr);await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.setDefaultTimeout(9000);p.schreibt=0;p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{raus.push(r.postData()||'');if(/documents:commit/.test(r.url()))p.schreibt++});await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(process.env.K3?6000:2300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),stand=p=>ls(p,'eisen.v1:'+p.uid);
const neu=async(p,u)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:'{"approved":true}'},own);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const [a,b]=await Promise.all([mk(),mk()]);await Promise.all([neu(a,'anna'),neu(b,'bob')]);
const bis=async(f,s=10)=>{for(let i=0;i<s*10;i++){if(await f())return true;await new Promise(r=>setTimeout(r,100))}return false};
const zeile=p=>p.locator('main .ztz').textContent({timeout:300}).catch(()=>''),hat=(p,r,s)=>bis(async()=>r.test(await zeile(p)),s),da=(p,s)=>p.locator(s).count();
const weiter=async p=>{await p.waitForSelector('main.tr,[data-a=resume]');if(!await da(p,'main.tr'))await p.click('[data-a=resume]')};
const mehr=async p=>{await p.click('[data-a=alles]');await p.click('.sheet [data-a=alGo][data-n="Live-Training"]')};
const satz=async(p,kg,r)=>{await p.fill('.win',String(kg));await p.fill('.rin',String(r));await p.locator('.rin').blur();await p.click('.fertig')};
const ende=async p=>{await p.click('.wtop [data-a=finish]');await p.click('#askOk');await p.waitForSelector('.ende')};
const passt=async(p,n)=>{for(const[w,h]of[[320,568],[320,640],[390,844]]){await p.setViewportSize({width:w,height:h});await p.evaluate(()=>EISEN.render());const x=await p.evaluate(()=>({b:document.documentElement.scrollWidth,f:document.querySelector('.fertig').getBoundingClientRect().bottom+scrollY,w:document.querySelector('.wbar').getBoundingClientRect().top,z:document.querySelector('.ztz').getBoundingClientRect().height,u:document.querySelector('.ztz').getBoundingClientRect().top>document.querySelector('.fertig').getBoundingClientRect().top}));ok(`${n}: ${w} × ${h} passt (${Math.round(x.w-x.f)} frei)`,x.b<=w&&x.z>=44&&x.z<50&&(h<600?x.u:x.f<=x.w))}await p.setViewportSize({width:390,height:844});await p.evaluate(()=>EISEN.render())};

await mehr(a);await a.waitForSelector('.sheet >> text=mindestens einen Freund');ok('ohne Freunde: Hinweis',true);await a.click('.sh-h .ib');
await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
await tab(b,'friends');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=chOpen]');await a.reload();await tab(a,'friends');await a.waitForSelector('[data-a=chOpen]');
for(const p of[a,b])await p.evaluate(()=>EISEN.A.useTpl({v:0}));

/* ---- Einladen ---- */
await tab(a,'home');await mehr(a);await a.waitForSelector('.sheet [data-a=startDay]');await a.locator('.sheet [data-a=startDay]').first().click();await a.waitForSelector('#ztW');
ok('erst Training wählen, dann geht die Einladung auf',/bob einladen/.test(await a.textContent('#ztW')));await shot(a,'live-einladen');
await a.click('[data-a=ztLos]');ok('wartet auf Antwort',await hat(a,/bob.*noch nicht geantwortet/));
const uebA=await a.evaluate(()=>EISEN.ztJetzt().p.map(x=>x.name));
await satz(a,60,8);await passt(a,'Zeile wartet');await a.waitForTimeout(1500);

/* ---- Mitmachen ---- */
await tab(b,'home');await b.reload();await b.waitForSelector('.sheet [data-a=ztJa]');ok('Einladung geht von selbst auf',/anna trainiert gerade/.test(await b.textContent('.sheet'))&&/Gleiche Übungen/.test(await b.textContent('.sheet')));await shot(b,'live-einladung');
ok('Glocke zählt sie',await b.evaluate(()=>EISEN.lage().l.some(x=>x.g==='live')));
ok('vor der Zusage keine Gewichte dabei',await b.evaluate(async()=>{const f=EISEN.lage();return !JSON.stringify(f).includes('60')}));
await b.click('.sh-h .ib');await tab(b,'friends');ok('steht auf der Freunde-Seite',/Live-Training/.test(await b.textContent('main .wart')));await shot(b,'live-freunde');
await b.click('main [data-a=chOpen]');await b.waitForSelector('#chL [data-a=ztFrage]');await shot(b,'live-chat');await b.click('#chL [data-a=ztFrage]');await b.click('.sheet [data-k=mit]');
await b.waitForSelector('main.tr');ok('dieselben Übungen',JSON.stringify(await b.evaluate(()=>EISEN.ztJetzt().p.map(x=>x.name)))===JSON.stringify(uebA));
ok('Bob sieht Annas ersten Satz',await hat(b,/anna1\/\d.*60 kg × 8/));ok('Anna sieht, dass Bob dabei ist',await hat(a,/bob/)&&!/geantwortet/.test(await zeile(a)));

/* ---- Sätze in Echtzeit ---- */
let t=Date.now();await satz(b,42.5,10);ok('Bobs Satz ist bei Anna',await hat(a,/42,5 kg × 10/,6));console.log('     nach',Date.now()-t,'ms');
t=Date.now();await satz(a,62.5,7);ok('Annas zweiter Satz ist bei Bob',await hat(b,/anna2\/\d.*62,5 kg × 7/,6));console.log('     nach',Date.now()-t,'ms');await shot(b,'live-training');await passt(b,'Zeile läuft');
const s0=a.schreibt;await a.click('[data-a=wStep][data-v="1"]');await a.click('[data-a=wStep][data-v="1"]');await a.waitForTimeout(2000);ok('Gewicht einstellen schickt nichts',a.schreibt===s0);
await a.fill('.win','71');await satz(b,45,9);ok('Eingabe bleibt stehen, wenn der andere fertig ist',await hat(a,/45 kg × 9/,6)&&await a.inputValue('.win')==='71');
await b.locator('[data-a=toEx][data-e="1"]').last().click();ok('Wechsel der Übung kommt an',await hat(a,/0\/\d/,6));
await a.click('main .ztz');await a.waitForSelector('#ztB');ok('Fenster zeigt alle Sätze',/42,5 kg × 10, 45 kg × 9/.test(await a.textContent('#ztB')));await satz(b,30,12);ok('und bleibt aktuell',await bis(async()=>/30 kg × 12/.test(await a.textContent('#ztB')),6));await shot(a,'live-fenster');
await a.setViewportSize({width:320,height:568});ok('Fenster: 320 px ohne Überlauf',await a.evaluate(()=>{const s=document.querySelector('.sheet');return s.scrollWidth<=s.clientWidth}));await a.setViewportSize({width:390,height:844});
await a.click('.sheet [data-a=chOpen]');await a.waitForSelector('#chL .ev.ja');await a.click('.chk [data-a=back]');await a.click('.pill');await satz(b,31,11);ok('nach dem Chat geht es live weiter',await hat(a,/31 kg × 11/,8));
await a.reload();await weiter(a);ok('nach dem Neuladen wieder da',await hat(a,/31 kg × 11/));
await b.context().setOffline(true);await satz(b,32,10);await b.waitForTimeout(3000);await b.context().setOffline(false);ok('Satz aus dem Funkloch kommt nach',await hat(a,/32 kg × 10/,40));
ok('auf dem Server nur verschlüsselt',!/42\.5|Bankdr|"zt"/.test(JSON.stringify(await docs('chats')))&&!raus.some(x=>/"zt"|42\.5/.test(x)));

/* ---- Ende ---- */
await ende(b);ok('Karte am Ende, Anna trainiert noch',await bis(async()=>/anna trainiert noch/.test(await b.textContent('#ztN'))));await shot(b,'live-ende-1');ok('Anna sieht „fertig“',await hat(a,/ist fertig: 5 Sätze/));
await satz(a,65,6);ok('Karte läuft mit',await bis(async()=>/2 ?Sätze|3Sätze/.test((await b.textContent('#ztN .er')).replace(/\s/g,'')),8));
await ende(a);ok('beide fertig',/Zusammen .* bewegt/.test(await a.textContent('#ztN'))&&await bis(async()=>/Zusammen .* bewegt/.test(await b.textContent('#ztN')),8));await shot(a,'live-ende-2');
for(const p of[a,b])await p.click('[data-a=sumDone]');ok('Training ist ganz normal gespeichert',(await stand(a)).workouts.length===1&&(await stand(b)).workouts.length===1&&!JSON.stringify(await stand(a)).includes('42.5'));

/* ---- Ablehnen, zurückziehen, beenden, verwerfen ---- */
const los=async p=>{await tab(p,'friends');await p.click('main [data-a=frOpen]');await p.click('.frk [data-a=ztNeu]')},frei=async p=>{await p.click('.sheet [data-a=startFree]');await p.waitForSelector('#ztW');await p.click('[data-a=ztLos]');await hat(p,/noch nicht geantwortet/)};
await shot(b,'live-start');await tab(b,'friends');await b.click('main [data-a=frOpen]');await shot(b,'live-profil');await los(b);await frei(b);await a.reload();await a.waitForSelector('.sheet [data-a=ztNein]');await a.click('.sheet [data-a=ztNein]');t=Date.now();ok('abgelehnt: Zeile verschwindet',await bis(async()=>!await da(b,'main .ztz'),25));console.log('     nach',Date.now()-t,'ms');
await b.click('[data-a=wMenu]');await b.click('.sheet [data-a=ztNeu]');await b.click('[data-a=ztLos]');await hat(b,/noch nicht geantwortet/);await a.reload();await a.waitForSelector('.sheet [data-k=frei]');
await b.click('main .ztz');await b.click('[data-a=ztAus]');await b.waitForTimeout(800);await a.click('.sheet [data-k=frei]');ok('Zurückgezogenes lässt sich nicht mehr annehmen',/gibt es nicht mehr/.test(await a.textContent('.toast'))&&!(await stand(a)).current);
await b.click('[data-a=wMenu]');await b.click('.sheet [data-a=ztNeu]');await b.click('[data-a=ztLos]');await hat(b,/noch nicht geantwortet/);await a.evaluate(()=>EISEN.A.startFree());await a.reload();await weiter(a);ok('Einladung im laufenden Training',await hat(a,/bob.*lädt dich live ein/));await shot(a,'live-im-training');
await a.click('main .ztz');await a.click('.sheet [data-a=ztJa]');ok('ohne Übung: sucht noch aus',await hat(b,/anna.*sucht eine Übung aus/));
await b.click('main .ztz');await b.click('[data-a=ztAus]');ok('beendet: bei beiden weg, Trainings laufen weiter',await bis(async()=>!await da(a,'main .ztz')&&!await da(b,'main .ztz'))&&!!(await stand(a)).current&&!!(await stand(b)).current);
await a.click('[data-a=wMenu]');await a.click('.sheet [data-a=ztNeu]');await a.click('[data-a=ztLos]');await hat(a,/noch nicht geantwortet/);await b.reload();await weiter(b);await hat(b,/lädt dich live ein/);await b.click('main .ztz');await b.click('.sheet [data-a=ztJa]');await hat(b,/sucht eine Übung aus/);
await a.evaluate(()=>{EISEN.A.wDiscard()});const o=await a.locator('#askOk').boundingBox();await a.mouse.move(o.x+20,o.y+20);await a.mouse.down();await a.waitForTimeout(1200);await a.mouse.up();ok('verworfen: endet auch bei Bob',await bis(async()=>!await da(b,'main .ztz')));

/* ---- Alte Stände werden gelöscht ---- */
await tab(a,'home').catch(()=>{});await a.evaluate(()=>EISEN.A.startFree());await a.click('[data-a=wMenu]');await a.click('.sheet [data-a=ztNeu]');await a.click('[data-a=ztLos]');await hat(a,/noch nicht geantwortet/);
const w0=a.schreibt;await a.evaluate(()=>localStorage.setItem('test.off',7*36e5));await a.reload();ok('nach 6 Stunden beim Öffnen gelöscht',await bis(()=>a.schreibt>w0));await weiter(a);ok('und nicht mehr zu sehen',!await da(a,'main .ztz'));await a.evaluate(()=>localStorage.removeItem('test.off'));

/* ---- Fremde Angaben ---- */
const src=require('fs').readFileSync(__dirname+'/../../docs/index.html','utf8'),fn=src.slice(src.indexOf('function readZt('),src.indexOf('// Passt der Chat nicht mehr')),lies=(z,max)=>a.evaluate(([f,z,max])=>{const E=EISEN,istId=v=>typeof v==='string'&&/^[\w-]{6,24}$/.test(v),istText=(v,m)=>typeof v==='string'&&v.length>0&&v.length<=m;return new Function('E','istId','istText',f+';return readZt')(E,istId,istText)(z,max)},[fn,z,max]);
const j=Date.now(),g={i:'abcdef12',t:j,j:1,g:'geraet12',w:'w1',l:{f:'gold',k:[],st:[1,1,1,1,1,1]},s:{a:j,z:0,d:0,n:1,kg:480,c:0,e:[{x:'Bankdrücken',o:3,s:[['N',60,8]]}]}};
const g1=await lies(g,j);ok('gültiger Stand bleibt, zweimal gelesen gleich',g1.s.e[0].s[0][1]===60&&JSON.stringify(await lies(g1,j))===JSON.stringify(g1));
ok('Unsinn fällt weg',!await lies({...g,i:'<img>'},j)&&!await lies({...g,t:'x'},j)&&!await lies([1],j)&&!await lies('x',j)&&(await lies({...g,s:'x',p:'y',w:'<b>',g:'<b>',l:5},j)).s===undefined);
const x=await lies({...g,t:j+9e9,s:{a:1,z:'1',n:1e12,kg:-5,c:99,notiz:'geheim',e:[{x:5,o:1e9,s:[['X','60',1e9],['N'],7]},...Array(90).fill({x:'a',o:1,s:Array(90).fill(['N',1,1])})]}},j);
ok('Zahlen und Längen begrenzt, Unbekanntes weg',x.t===j&&x.s.z===0&&x.s.n===2000&&x.s.kg===0&&x.s.c===39&&x.s.e.length===40&&x.s.e[1].s.length===20&&x.s.e[0].o===50&&x.s.e[0].s.length===1&&x.s.e[0].s[0][0]==='N'&&x.s.e[0].s[0][2]===1000&&!JSON.stringify(x).includes('geheim'));
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
