// Freigaben für Freunde sind vorausgewählt an, gelten aber erst nach der Bestätigung. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('playwright'),{sperre}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-eisen/accounts:',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1},own={authorization:'Bearer owner'},PW='langes-passwort';
const adm=(fn,b)=>fetch(A+fn,{method:'POST',headers:{'content-type':'application/json',...own},body:JSON.stringify(b)});
const geteilt=async()=>((await(await fetch(N+'/plans',{headers:own})).json()).documents||[]).filter(d=>d.name.endsWith('_9')).length;
(async()=>{
const br=await chromium.launch({args:['--disable-features=LocalNetworkAccessChecks']}),errs=[],html=await(await fetch(B)).text();
// Nachgebaute ältere Fassungen kommen über route(), Chromium sperrt ihnen sonst den Zugriff auf den Emulator.
// Die Tour stört hier nicht, die Frage nach den Freigaben kommt wie bei echten Nutzern.
const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'});await sperre(c);await c.route('**/kilo3d.js*',r=>r.abort());await c.addInitScript(()=>localStorage.getItem('eisen.sprache')||localStorage.setItem('eisen.sprache','de'));await c.addInitScript(()=>localStorage.setItem('eisen.tour','{"ok":1}'));await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));return seite(c)};
const fassung=async(p,...e)=>{let h=html;for(const [a,b] of e){if(!h.includes(a))throw Error('nicht gefunden: '+a);h=h.replace(a,b)}await p.context().unroute(B);await p.context().route(B,r=>r.fulfill({contentType:'text/html',body:h}))};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(500);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const me=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('eisen.me')||'null')||{});
// Neu öffnen: ein frischer Tab, sessionStorage ist dann wie nach dem Schließen der App leer.
const seite=async c=>{const p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));return p};
const auf=async p=>{const n=await seite(p.context());await p.close();await n.goto(B);return n};
const titel=(p,t)=>p.waitForFunction(t=>document.querySelector('.top h1')?.textContent===t,t),fenster=p=>p.waitForSelector('.sheet [data-a=shJa]');
const an=(p,w)=>p.locator(w+' [data-a=shTog][aria-checked=true]').count(),bis=async f=>{for(let i=0;i<50;i++){if(await f())return true;await new Promise(r=>setTimeout(r,150))}return false};
const reg=async(p,n)=>{await p.goto(B);await p.click('.pb');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',n+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 await adm('update',{localId:await p.evaluate(()=>JSON.parse(localStorage['eisen.session']).uid),emailVerified:true,customAttributes:'{"approved":true}'});await p.reload();await titel(p,'Benutzername');await p.fill('#pfName',n);await p.click('[data-form=setup] [type=submit]');await titel(p,'Bild und Bio')};
let [a,b]=await Promise.all([mk(),mk()]);
// Alte Fassung: kennt weder die Vorauswahl noch das Level
const L="const ALLES = ['erfolge', 'level', ",ohneLevel=[L,"const ALLES = ['erfolge', "],VORHER=[['    koerperNeu();\n',''],['share_k: 1, ',''],[".filter(k => !KOERPER.includes(k))]) }; return",']) }; return']],ALT=[ohneLevel,...VORHER,['share_known: ALLES, ','']];
const aus=(p,w)=>p.locator(w+' [data-a=shTog][aria-checked=false]').evaluateAll(l=>l.map(x=>x.dataset.v).join());
await fassung(a,...ALT);await Promise.all([reg(a,'anna'),reg(b,'bob')]);
// Einrichtung: alles vorausgewählt, gespeichert erst mit dem Knopf
for(const t of ['Bild und Bio','Dein Ziel','Dein Körper','Dein Training','Dein Plan']){await titel(b,t);await b.click('[data-a=suSkip]')}await titel(b,'Was Freunde sehen');
ok('Einrichtung: alles ist vorausgewählt, nur die Körperdaten nicht',await an(b,'main')===10&&await aus(b,'main')==='age,h,kg');ok('vor der Bestätigung ist nichts gespeichert',(await me(b)).shares===0);
await b.click('[data-a=shTog][data-v=bio]');await b.waitForTimeout(500);ok('Abwählen speichert noch nichts',(await me(b)).shares===0&&await an(b,'main')===9);await shot(b,'freigaben-einrichtung');await b.click('[data-form=setup] [type=submit]');await b.waitForSelector('.tabs');ok('mit „Fertig“ gilt die Auswahl',(await me(b)).shares===9);
b=await auf(b);await b.waitForTimeout(3000);ok('danach fragt kein Fenster mehr',!await b.locator('#bd').count());
// Anna ist ein bestehendes Konto mit wenigen Freigaben und einem Freund
await a.click('[data-a=suEnd]');await a.waitForSelector('.tabs');await a.evaluate(()=>EISEN.A.shOpen());await a.click('main [data-a=shTog][data-v=age]');await a.waitForSelector('.toast:has-text("Gespeichert")');ok('bestehendes Konto mit einer Freigabe',(await me(a)).shares===1);
await a.click('[data-a=tab][data-v=friends]');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');await b.click('[data-a=tab][data-v=friends]');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=frOpen]');
await a.click('[data-a=tab][data-v=friends]');await a.waitForSelector('[data-a=frOpen]');ok('vor dem Update sieht Bob Annas Alter',await bis(async()=>await geteilt()===2));
await fassung(a);a=await auf(a);await fenster(a);await a.waitForTimeout(400);
ok('Update nimmt die alte Freigabe des Alters beim Freund zurück',(await me(a)).shares===0&&await bis(async()=>await geteilt()===1));ok('nach dem Update kommt einmal das Fenster, Körperdaten aus',await an(a,'.sheet')===10&&await aus(a,'.sheet')==='age,h,kg'&&/Was Freunde sehen/.test(await a.textContent('.sheet h3')));await shot(a,'freigaben-fenster');await a.locator('[data-a=shJa]').scrollIntoViewIfNeeded();await shot(a,'freigaben-fenster-unten');
await a.click('.sh-h .ib');await a.reload();await a.waitForTimeout(3000);ok('geschlossen: nichts freigegeben, im selben Öffnen keine zweite Frage',(await me(a)).shares===0&&!await a.locator('#bd').count());
a=await auf(a);await fenster(a);ok('beim nächsten Öffnen wieder',true);await a.click('.sheet [data-a=shTog][data-v=bio]');await a.click('.sheet [data-a=shTog][data-v=h]');await a.click('[data-a=shJa]');ok('bestätigt: Auswahl samt selbst eingeschalteter Größe',await bis(async()=>(await me(a)).shares===10));ok('Freund bekommt es verschlüsselt',await bis(async()=>await geteilt()===2));
await a.waitForSelector('.toast:has-text("Gespeichert")');a=await auf(a);await a.waitForTimeout(3000);ok('danach nicht mehr',!await a.locator('#bd').count());
await a.evaluate(()=>EISEN.A.shOpen());await a.waitForSelector('main [data-a=shTog]');ok('Gewicht ist aus geblieben, Größe bleibt an',await aus(a,'main')==='bio,age,kg');
// Neue Angabe: Das Fenster zeigt nur sie
let c=await mk();await fassung(c,ohneLevel);await reg(c,'carl');await c.click('[data-a=suEnd]');await c.waitForSelector('.tabs');c=await auf(c);await fenster(c);await c.click('[data-a=shNein]');await c.waitForSelector('.toast:has-text("Gespeichert")');ok('„So lassen“ gibt nichts frei',(await me(c)).shares===0);
await fassung(c);c=await auf(c);await fenster(c);ok('neue Angabe: Fenster zeigt nur sie, vorausgewählt',await c.locator('.sheet [data-a=shTog]').count()===1&&await an(c,'.sheet')===1&&/Neu für Freunde/.test(await c.textContent('.sheet h3')));await shot(c,'freigaben-neu');
await c.click('[data-a=shJa]');ok('bestätigt: nur sie kommt dazu',await bis(async()=>(await me(c)).shares===1));
// Wer Körperdaten schon bestätigt hatte, wird nur danach neu gefragt. Alles andere bleibt.
let e=await mk();await fassung(e,...VORHER);await reg(e,'emil');await e.click('[data-a=suEnd]');await e.waitForSelector('.tabs');await e.evaluate(()=>EISEN.A.shOpen());for(const [k,n] of [['train',1],['kg',2],['age',3]]){await e.click(`main [data-a=shTog][data-v=${k}]`);await bis(async()=>(await me(e)).shares===n)}
await fassung(e);e=await auf(e);await fenster(e);ok('Körperdaten: Fenster fragt nur nach dem bisher Freigegebenen, nichts vorausgewählt',await aus(e,'.sheet')==='age,kg'&&await an(e,'.sheet')===0&&/Körperdaten/.test(await e.textContent('.sheet h3'))&&(await me(e)).shares===1);await shot(e,'freigaben-koerper');
await e.click('.sheet [data-v=age]');await e.click('[data-a=shJa]');await e.waitForSelector('.toast:has-text("Gespeichert")');e=await auf(e);await e.waitForTimeout(3000);await e.evaluate(()=>EISEN.A.shOpen());await e.waitForSelector('main [data-a=shTog]');ok('nur das selbst Eingeschaltete kommt dazu, danach keine Frage mehr',!await e.locator('#bd').count()&&(await me(e)).shares===2&&await e.getAttribute('main [data-v=age]','aria-checked')==='true');
// Im Training stört das Fenster nicht
let d=await mk();await reg(d,'dora');await d.click('[data-a=suEnd]');await d.waitForSelector('.tabs');await d.evaluate(()=>EISEN.A.startFree());d=await auf(d);await d.waitForTimeout(3000);ok('im Training kommt keine Frage',!await d.locator('#bd').count()&&await d.evaluate(()=>EISEN.UI.r)==='workout');
ok('keine Fehler '+errs.join(),!errs.length);await br.close();
})().catch(e=>{console.log('ABBRUCH',e);process.exit(1)});
