// „Mit Live-Training“ beim Planen: Häkchen, Hinweis vor der Zusage, Start ohne Einladen und Zusagen, gleichzeitiger Start, Ausschalten, ohne Häkchen passiert nichts.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const docs=async c=>(await js(N+'/'+c,undefined,own)).documents||[];
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[],raus=[];
const mk=async()=>{const c=await br.newContext({k3:!!process.env.K3,viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE',serviceWorkers:'block'});await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.setDefaultTimeout(9000);p.schreibt=0;p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{raus.push(r.postData()||'');if(/documents:commit/.test(r.url()))p.schreibt++});await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(process.env.K3?6000:2300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),stand=p=>ls(p,'eisen.v1:'+p.uid);
const neu=async(p,u)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:'{"approved":true}'},own);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const [a,b]=await Promise.all([mk(),mk()]);await Promise.all([neu(a,'anna'),neu(b,'bob')]);
const bis=async(f,s=10)=>{for(let i=0;i<s*10;i++){if(await f())return true;await new Promise(r=>setTimeout(r,100))}return false};
const zeile=p=>p.locator('main .ztz').textContent({timeout:300}).catch(()=>''),hat=(p,r,s)=>bis(async()=>r.test(await zeile(p)),s),da=(p,s)=>p.locator(s).count();
const satz=async(p,kg,r)=>{await p.fill('.win',String(kg));await p.fill('.rin',String(r));await p.locator('.rin').blur();await p.click('.fertig')};

await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
await tab(b,'friends');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=chOpen]');await a.reload();await tab(a,'friends');await a.waitForSelector('[data-a=chOpen]');
for(const p of[a,b])await p.evaluate(()=>EISEN.A.useTpl({v:0}));
const pl=async p=>(await stand(p)).planned||[],cur=async p=>(await stand(p)).current,zu=p=>p.click('.sh-h .ib'),live=p=>p.isVisible('#tpL');
const plane=async(n,an)=>{await tab(a,'history');await a.evaluate(()=>EISEN.A.tpNew({}));await a.fill('#tpN',n);await a.click('#tpB .chip:has-text("bob")');if(an)await a.check('#tpLc');await a.click('#tpOk');await a.waitForSelector('.sheet:has-text("Gemeinsam geplant")');await bis(async()=>(await pl(a)).some(x=>x.name===n&&x.mit.length))};
const annehmen=async n=>{await b.reload();await tab(b,'friends');const k=b.locator('main .wart',{hasText:n});await k.waitFor();const t=await k.textContent();await k.locator('[data-a=ibAdd]').click();await b.waitForSelector('.sheet:has-text("Gemeinsam geplant")');return t};
const start=async(p,n)=>p.evaluate(x=>{EISEN.closeSheet(true);EISEN.A.startDay(x)},await p.evaluate(([k,n])=>{const x=JSON.parse(localStorage.getItem(k)).planned.find(x=>x.name===n);return{p:x.planId||'',d:x.dayId||'',x:x.id}},['eisen.v1:'+p.uid,n]));
const weg=async p=>{await p.evaluate(()=>{EISEN.A.wDiscard()});const o=await p.locator('#askOk').boundingBox();await p.mouse.move(o.x+20,o.y+20);await p.mouse.down();await p.waitForTimeout(1200);await p.mouse.up();await bis(async()=>!await cur(p))};

/* ---- Häkchen ---- */
await a.evaluate(()=>EISEN.A.tpNew({}));await a.waitForSelector('#tpB .chip:has-text("bob")');ok('ohne Freund kein Häkchen',!await live(a));
await a.click('#tpB .chip:has-text("bob")');ok('mit einem Freund da und nicht gesetzt',await live(a)&&!await a.isChecked('#tpLc'));
await a.check('#tpLc');await a.locator('#tpL').scrollIntoViewIfNeeded();await shot(a,'termin-haken');
await a.setViewportSize({width:320,height:568});ok('320 px ohne Überlauf',await a.evaluate(()=>{const s=document.querySelector('.sheet');return s.scrollWidth<=s.clientWidth}));await a.setViewportSize({width:390,height:844});
await a.click('#tpB .chip:has-text("Nur ich")');ok('nur ich: wieder weg',!await live(a));
await a.evaluate(()=>{const f=EISEN.freunde;EISEN.freunde=()=>[...f(),{id:'zwei',name:'carla'}]});await a.click('#tpB .chip:has-text("bob")');await a.click('#tpB .chip:has-text("carla")');ok('zu dritt: kein Häkchen, dafür ein Hinweis',!await live(a)&&/nur zu zweit/.test(await a.textContent('#tpB p')));await a.reload();

/* ---- Planen, zusagen, beide starten ---- */
await plane('Eins',true);ok('steht im Termin',/Mit Live-Training/.test(await a.textContent('.sheet')));await shot(a,'termin-anna');await zu(a);
ok('Bob liest es vor der Zusage',/Mit Live-Training.*Gewichte/.test(await annehmen('Eins')));ok('und danach im Termin',/Mit Live-Training/.test(await b.textContent('.sheet'))&&(await pl(b))[0].live==='anna');await zu(b);
await start(a,'Eins');ok('Anna startet: Einladung geht von selbst hinaus',await hat(a,/bob.*noch nicht geantwortet/));ok('Merker ist weg',!(await cur(a)).live);
await satz(a,60,8);await a.waitForTimeout(1200);ok('allein geht kein Gewicht hinaus',await a.evaluate(()=>!!document.querySelector('main .ztz'))&&/noch nicht/.test(await zeile(a)));
await b.reload();await b.waitForSelector('.sheet [data-k=plan]');ok('Bob bekommt sein geplantes Training angeboten',/Eins/.test(await b.textContent('.sheet')));await shot(b,'termin-einladung');await zu(b);
await start(b,'Eins');ok('Bob startet und ist ohne Nachfrage dabei',await hat(b,/anna1\/\d.*60 kg × 8/));await satz(b,40,10);ok('Anna sieht Bobs Satz',await hat(a,/40 kg × 10/,8));
await weg(b);ok('verworfen: endet bei Anna',await bis(async()=>!await da(a,'main .ztz')));await weg(a);

/* ---- Bob zuerst ---- */
await start(b,'Eins');ok('Bob zuerst: lädt Anna ein',await hat(b,/anna.*noch nicht geantwortet/));await start(a,'Eins');ok('Anna ist dabei',await hat(a,/bob/)&&await hat(b,/anna0\/\d/));await satz(b,41,9);ok('Satz kommt an',await hat(a,/41 kg × 9/,8));await weg(a);await bis(async()=>!await da(b,'main .ztz'));await weg(b);await a.waitForTimeout(1500);

/* ---- Beide im selben Moment: Keiner sieht vor dem Schreiben die Einladung des anderen ---- */
const halt=[];for(const p of[a,b])await p.route('**/documents:commit',async r=>{if(halt.length<2){halt.push(1);await bis(()=>halt.length>1,6)}await r.continue()});
await Promise.all([start(a,'Eins'),start(b,'Eins')]);ok('gleichzeitig: beide verbunden',await hat(a,/bob0\/\d/,12)&&await hat(b,/anna0\/\d/,12));for(const p of[a,b])await p.unroute('**/documents:commit');
await satz(a,61,7);await satz(b,42,6);ok('Sätze in beide Richtungen',await hat(b,/61 kg × 7/,8)&&await hat(a,/42 kg × 6/,8));
await a.click('main .ztz');await a.click('[data-a=ztAus]');ok('beendet bei beiden',await bis(async()=>!await da(a,'main .ztz')&&!await da(b,'main .ztz')));await weg(a);await weg(b);

/* ---- Funkloch beim Start ---- */
await a.context().setOffline(true);await start(a,'Eins');await a.waitForTimeout(1500);ok('ohne Netz: gemerkt',!!(await cur(a)).live&&!await da(a,'main .ztz'));await a.context().setOffline(false);ok('mit Netz geht die Einladung nach',await hat(a,/bob/,30));await weg(a);await a.waitForTimeout(1200);

/* ---- Ausschalten ---- */
await tab(a,'history');const id=(await pl(a))[0].id;await a.evaluate(v=>EISEN.A.tpNew({v}),id);ok('beim Ändern gesetzt',await live(a)&&await a.isChecked('#tpLc'));await a.uncheck('#tpLc');await a.click('#tpOk');
await a.waitForSelector('.sheet [data-a=terminNeu]');ok('aus: Hinweis zum neu Senden',!/Mit Live-Training/.test(await a.textContent('.sheet'))&&/erfährt von der Änderung/.test(await a.textContent('.sheet')));await a.click('.sheet [data-a=terminNeu]');await bis(async()=>!(await pl(a))[0].alt.length);await zu(a);
ok('neue Einladung ohne Live-Training',!/Live-Training/.test(await annehmen('Eins'))&&!(await pl(b))[0].live&&(await pl(b)).length===1);
await b.click('.sheet [data-a=tpNew]');await b.check('#tpLc');await b.click('#tpOk');ok('Bob kann es bei sich einschalten, ohne neu zu senden',(await pl(b))[0].live==='anna'&&!await da(b,'.sheet [data-a=terminNeu]'));await b.click('.sheet [data-a=tpNew]');await b.uncheck('#tpLc');await b.click('#tpOk');await zu(b);

/* ---- Ohne Häkchen ---- */
const vor=[a.schreibt,b.schreibt];await start(a,'Eins');await start(b,'Eins');await satz(a,60,8);await a.waitForTimeout(2500);ok('ohne Häkchen geht nichts hinaus',!await da(a,'main .ztz')&&!await da(b,'main .ztz')&&!(await cur(a)).live);
ok('auf dem Server nur verschlüsselt',!/42\.5|Bankdr|"zt"|"live"/.test(JSON.stringify([await docs('chats'),await docs('plans')])));
const T=await a.evaluate(()=>{const g={k:'termin',i:'abc',n:'x',s:Date.now()+1e6,m:60},r=l=>EISEN.readTermin({...g,l}).live;return[r(1),r('1'),r({}),r(undefined)]});ok('fremdes Häkchen nur als 1',T.join()==='1,0,0,0');
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
