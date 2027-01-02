// Gelesene Chats bleiben gelesen: nach Abmelden und Anmelden, in einem frischen Browser, mit und ohne Lesebestätigung.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const{chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const docs=async c=>(await js(N+'/'+c,undefined,own)).documents||[];
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[];
const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE',serviceWorkers:'block'});await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.setDefaultTimeout(9000);p.lesen=0;p.hoert=0;p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(/documents\/chats\//.test(r.url())&&r.method()==='GET')p.lesen++;if(/Listen\/channel/.test(r.url()))p.hoert++});await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(900);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{if(await p.locator('#chL').count())await p.click('.chk [data-a=back]');await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),text=p=>p.textContent('#chL');
const neu=async(p,u)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('main [type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:'{"approved":true}'},own);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const[a,b]=await Promise.all([mk(),mk()]);await Promise.all([neu(a,'anna'),neu(b,'bob')]);
await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
await tab(b,'friends');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=chOpen]');await tab(a,'friends');await a.waitForSelector('[data-a=chOpen]');
const bis=async(f,s=8)=>{for(let i=0;i<s*10;i++){if(await f())return true;await new Promise(r=>setTimeout(r,100))}return false};
const chat=async p=>{await tab(p,'friends');await p.click('[data-a=chOpen]');await p.waitForSelector('#chL')};
const sende=async(p,t)=>{await p.fill('#chTx',t);await p.click('.cbar .los');await p.waitForSelector(`.bl.ich[data-a=chMsg]:has-text("${t}")`)};


const neueN=p=>p.evaluate(()=>window.EISEN.ungelesen()),glocke=p=>p.evaluate(()=>{const l=window.EISEN.lage();return l?l.l.filter(e=>e.k.startsWith('chat:')).length:-1});
const rein=async p=>{await p.fill('#acMail','anna@test.de');await p.fill('#acPw',PW);await p.click('main [type=submit]');await p.waitForFunction(()=>{const l=window.EISEN.lage&&window.EISEN.lage();return !!l},null,{timeout:15000});await p.waitForTimeout(800)};
const frisch=async()=>{const p=await mk();p.uid=a.uid;await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');if(!await p.locator('#acMail').count())await p.click('[data-v=login]');await rein(p);return p};
await chat(a);await chat(b);await sende(b,'eins');await sende(b,'zwei');await bis(async()=>/zwei/.test(await text(a)));await a.waitForTimeout(2500);
await a.evaluate(()=>window.EISEN.A.acOut({}));await a.waitForSelector('#acMail');await rein(a);ok('abgemeldet und wieder angemeldet: nichts neu',await neueN(a)===0&&await glocke(a)===0);
let c=await frisch();ok('frischer Browser: nichts neu',await neueN(c)===0&&await glocke(c)===0);await c.context().close();
await sende(b,'drei');c=await frisch();ok('nur wirklich Neues zählt',await neueN(c)===1);await c.context().close();

/* ---- Ohne Lesebestätigung ---- */
await a.evaluate(()=>window.EISEN.A.setTog({v:'gelesen'}));await a.waitForTimeout(1500);await a.reload();await a.waitForFunction(()=>!!window.EISEN.lage());if(await a.locator('[data-a=suEnd]').count())await a.click('[data-a=suEnd]');await chat(a);await bis(async()=>/drei/.test(await text(a)));await sende(b,'vier');await bis(async()=>/vier/.test(await text(a)));await a.waitForTimeout(800);await tab(a,'home');
await a.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'))});await a.waitForTimeout(2000);
c=await frisch();ok('Lesebestätigung aus: trotzdem nichts neu',await neueN(c)===0);await c.context().close();
await b.waitForTimeout(1500);ok('und der Freund sieht nicht, dass gelesen wurde',!await b.locator('.bl.ich',{hasText:'vier'}).locator('.hs.zwei').count());
ok('keine Fehler in der App',!errs.length);if(errs.length)console.log(errs);
await br.close();
})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
