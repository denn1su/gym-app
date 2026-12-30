// Freunde und Chats ohne Internet: letzter Stand, verschlüsselt auf dem Gerät, nur zum Lesen, weg nach dem Abmelden. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const bis=async f=>{for(let i=0;i<60;i++){if(await f())return true;await new Promise(r=>setTimeout(r,150))}return false};
(async()=>{
const br=await chromium.launch(),errs=[];
const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE',serviceWorkers:'block'});await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));await p.goto(B);return p};
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const neu=async(p,u)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:'{"approved":true}'},own);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(700);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
// Nur die Dienste fallen aus, die Seite selbst kommt sonst aus dem Service Worker.
const aus=async p=>{p.netz=0;await p.context().route(u=>u.port==='9099'||u.port==='8085'||u.pathname==='/script',r=>p.netz?r.fallback():r.abort())},an=p=>{p.netz=1};
const stand=(p,u)=>p.evaluate(async u=>{const c=await caches.open('freunde-eisen'),r=await c.match(u);return r?r.text():''},u);
const sende=async(p,t)=>{await p.fill('#chTx',t);await p.click('.cbar .los');await p.waitForSelector(`.bl.ich[data-a=chMsg]:has-text("${t}")`)};
const X='<img src=x onerror=window.PWN=1>';
const [a,b]=await Promise.all([mk(),mk()]);await Promise.all([neu(a,'anna'),neu(b,'bob')]);
await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
await tab(b,'friends');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=chOpen]');await b.click('[data-a=chOpen]');await sende(b,'Morgen Beine? '+X);
await tab(a,'friends');await a.click('[data-a=chOpen]');await a.waitForSelector('.bl:has-text("Morgen Beine")');await sende(a,'Klar');await a.waitForTimeout(2500);
await a.click('[data-a=back]');await a.waitForSelector('[data-a=chOpen]');ok('Stand liegt auf dem Gerät',await bis(async()=>!!await stand(a,a.uid)));
const t=await stand(a,a.uid);ok('verschlüsselt, kein Klartext',!/bob|Beine/.test(t)&&!/bob|Beine/.test(Buffer.from(t,'base64').toString('latin1')));

await aus(a);await a.reload();await tab(a,'friends');await a.waitForSelector('main:has-text("Ohne Internet. Stand: Heute")');
ok('Freunde ohne Internet zu sehen',await a.locator('.fk:has-text("bob")').count()===1);ok('niemand gilt als online',await a.locator('.fk .on').count()===0);ok('keine Suche, keine Anfragen',await a.locator('#frName').count()===0);await shot(a,'on1');
await a.click('[data-a=chOpen]');await a.waitForSelector('.chl:has-text("Morgen Beine")');const c=await a.textContent('.chl');ok('Chat lesbar, fremdes HTML bleibt Text',c.includes('Klar')&&c.includes('onerror')&&!await a.evaluate(()=>window.PWN));await shot(a,'on2');
ok('nichts zu schreiben oder anzutippen',await a.locator('#chTx').count()===0&&await a.locator('.chl[inert]').count()===1);
await a.click('[data-a=frOpen]');await a.waitForSelector('.prof:has-text("bob")');ok('Profil ohne „Freund entfernen“',await a.locator('[data-a=frDel]').count()===0);await shot(a,'on3');
an(a);await a.evaluate(()=>dispatchEvent(new Event('online')));ok('mit Internet wieder alles da',await bis(async()=>await a.locator('[data-a=frDel]').count()===1));
await tab(a,'friends');await a.waitForSelector('#frName');await a.click('[data-a=chOpen]');await sende(a,'Wieder da');await a.click('[data-a=back]');ok('schreiben geht wieder',true);

// Bob entfernt Anna: Nach dem nächsten Laden steht nichts mehr von Bob auf ihrem Gerät
await b.click('[data-a=back]');await b.click('[data-a=frOpen]');await b.click('[data-a=frDel]');const q=await b.locator('#askOk').boundingBox();await b.mouse.move(q.x+20,q.y+20);await b.mouse.down();await b.waitForTimeout(1200);await b.mouse.up();await b.waitForSelector('main:has-text("Noch keine Freunde")');ok('Bob hat Anna entfernt',true);
ok('Anna sieht es',await bis(async()=>{await tab(a,'home');await tab(a,'friends');await a.waitForSelector('#frName');return await a.locator('.fk').count()===0}));await a.waitForTimeout(500);
a.netz=0;await a.reload();await tab(a,'friends');await a.waitForSelector('main:has-text("Ohne Internet")');ok('entfernter Freund fehlt auch ohne Internet',!/bob/.test(await a.textContent('main')));
// Abmelden löscht den Stand
an(a);await a.reload();await a.evaluate(()=>EISEN.A.acOut({}));ok('nach dem Abmelden ist der Stand weg',await bis(async()=>!await stand(a,a.uid)));
await a.waitForTimeout(600);ok('und bleibt weg',!await stand(a,a.uid));
ok('keine Skriptfehler '+errs,!errs.length);await br.close()})().catch(e=>{console.error(e.message);process.exit(1)});
