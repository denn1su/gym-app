// Nachrichten im Chat: antworten, reagieren, bearbeiten, kopieren, mit Tippen, Halten und Wischen.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const docs=async c=>(await js(N+'/'+c,undefined,own)).documents||[];
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[],raus=[];
const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,permissions:['clipboard-read','clipboard-write'],deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));const p=await c.newPage();await p.addLocatorHandler(p.locator('#puJa'),()=>p.click('.sheet .ghost[data-a=close]'));p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>raus.push(r.postData()||''));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(2300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{if(v==='tools')await p.click('.tabs .mitte');await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const neu=async(p,u)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:'{"approved":true}'},own);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const [a,b]=await Promise.all([mk(),mk()]);await Promise.all([neu(a,'anna'),neu(b,'bob')]);
await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
await tab(b,'friends');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=chOpen]');await tab(a,'friends');await a.waitForSelector('[data-a=chOpen]');

const ruck=()=>Promise.all([a,b].map(p=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange'))).catch(()=>{})));
const bis=async f=>{for(let i=0;i<40;i++){if(await f())return true;if(i%4===3)await ruck();await new Promise(r=>setTimeout(r,200))}return false};
const chat=async p=>{await tab(p,'friends');await p.click('[data-a=chOpen]');await p.waitForSelector('#chL')};await chat(a);await chat(b);
const sende=async(p,t)=>{await p.fill('#chTx',t);await p.click('.cbar .los');await p.waitForSelector(`.bl.ich[data-a=chMsg]:has-text("${t}")`)},bl=(p,t)=>p.locator('#chL .bl',{hasText:t}).last(),zu=p=>p.click('.sh-h .ib');
const cdp=new Map();for(const p of[a,b])cdp.set(p,await p.context().newCDPSession(p));
const finger=async(p,el,dx,dy=0,halt=0)=>{const c=cdp.get(p),r=await el.boundingBox(),x=r.x+r.width/2,y=r.y+Math.min(20,r.height/2),s=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});await s('touchStart',x,y);if(halt)await p.waitForTimeout(halt);if(dx||dy)for(let i=1;i<=8;i++){await s('touchMove',x+dx*i/8,y+dy*i/8);await p.waitForTimeout(16)}await s('touchEnd');await p.waitForTimeout(250)};
const text=p=>p.textContent('#chL');

/* ---- Antworten ---- */
await sende(a,'Heute <b>Rücken</b>?');await bis(async()=>/Rücken/.test(await text(b)));
await finger(b,bl(b,'Rücken'),-90);ok('nach links wischen: Antwort-Leiste',/Antwort an anna/.test(await b.textContent('#chZ'))&&!await b.locator('#bd').count());await shot(b,'antworten');
await sende(b,'Bin dabei!');ok('Leiste ist danach weg',!await b.locator('#chZ').isVisible());
ok('Anna sieht das Zitat, HTML bleibt Text',await bis(async()=>/DuHeute <b>Rücken<\/b>\?/.test(await bl(a,'Bin dabei!').locator('.zi').textContent().catch(()=>'')))&&!await a.locator('.zi b b').count());
await a.click('.zi[data-a=chZu]');ok('Tipp auf das Zitat springt hin statt das Menü zu öffnen',await a.locator('.bl.blitz').count()===1&&!await a.locator('#bd').count());
await finger(b,bl(b,'Bin dabei!'),160);ok('nach rechts wischen geht weiter zurück',await b.waitForSelector('#frName').then(()=>true));await chat(b);
await finger(b,bl(b,'Rücken'),-20);ok('kurzes Wischen tut nichts',!await b.locator('#chZ').isVisible());

/* ---- Reagieren ---- */
await finger(b,b.locator('#chL .bl').first(),0,0,600);ok('Halten öffnet das Menü, und es bleibt offen',await b.locator('.emo').count()===1);await shot(b,'menue');ok('fremde Nachricht: kein Löschen und Bearbeiten',!await b.locator('.sheet [data-a=chDel],.sheet [data-a=chBearb]').count());
await b.click('.emo [data-e="💪"]');ok('Reaktion bei beiden',await b.locator('#chL .bl').first().locator('.rk').textContent()==='💪'&&await bis(async()=>await a.locator('.rk').count()===1));
await a.locator('#chL .bl').first().click();await a.click('[data-a=chMehr]');await a.click('.emo [data-e="🥇"]');ok('beide Reaktionen stehen da',await bis(async()=>/💪/.test(await b.locator('.rk').first().textContent())&&/🥇/.test(await b.locator('.rk').first().textContent())));await shot(a,'reaktionen');
await b.locator('#chL .bl').first().click();await b.click('.emo .on');ok('noch einmal tippen nimmt sie zurück',await bis(async()=>await a.locator('.rk').first().textContent()==='🥇'));
await a.reload();await chat(a);ok('Reaktion bleibt nach dem Neustart',await bis(async()=>await a.locator('.rk').count()===1));

/* ---- Bearbeiten und kopieren ---- */
await sende(a,'Um 18 Ur');await a.fill('#chTx','Entwurf');await bl(a,'Um 18').click();await shot(a,'menue-eigen');await a.click('[data-a=chBearb]');ok('Text steht im Feld',await a.inputValue('#chTx')==='Um 18 Ur');await a.fill('#chTx','Um 18 Uhr');await a.click('.cbar .los');
ok('bearbeitet, bei beiden, und der Entwurf ist noch da',await bis(async()=>/Um 18 Uhr.*Bearbeitet/.test(await bl(b,'Um 18').textContent()))&&await a.inputValue('#chTx')==='Entwurf'&&await a.locator('.bl',{hasText:'Um 18'}).count()===1);
await bl(a,'Um 18').click();await a.click('[data-a=chBearb]');await a.click('[data-a=chZw]');ok('Bearbeiten verwerfen',await a.inputValue('#chTx')==='Entwurf'&&!await a.locator('#chZ').isVisible());await a.fill('#chTx','');
const lang='Eine längere Nachricht, wie man sie eben so schreibt, wenn man sich zum Training verabredet';await sende(a,lang);await bl(a,lang).click();await a.click('[data-a=chAntw]');ok('lange Nachricht: Verwerfen bleibt im Bild',await a.evaluate(()=>{const r=document.querySelector('[data-a=chZw]').getBoundingClientRect();return r.left>0&&r.right<=innerWidth}));await a.click('[data-a=chZw]');
await bl(b,'Um 18').click();await b.click('[data-a=chKopie]');ok('kopiert',await b.evaluate(()=>navigator.clipboard.readText())==='Um 18 Uhr');

/* ---- Schreibt gerade ---- */
const an=p=>p.textContent('#chOn');await bis(async()=>await an(a)==='jetzt online'&&await an(b)==='jetzt online');
await b.locator('#chTx').pressSequentially('Ich',{delay:30});ok('schreibt gerade',await bis(async()=>await an(a)==='schreibt gerade …'));await shot(a,'schreibt');
const stand=async()=>(await docs('chats')).find(d=>d.name.includes('/'+b.uid+'_')).updateTime,s1=await stand();await b.locator('#chTx').pressSequentially(' komme',{delay:60});await b.waitForTimeout(400);ok('nicht bei jedem Zeichen ein Schreibzugriff',await stand()===s1);
await b.click('.cbar .los');ok('nach dem Senden vorbei',await bis(async()=>/Ich komme/.test(await text(a))&&await an(a)==='jetzt online'));
await b.locator('#chTx').pressSequentially('Mh',{delay:30});await bis(async()=>await an(a)==='schreibt gerade …');ok('hört man auf, endet es von selbst',await (async()=>{for(let i=0;i<60;i++){if(await an(a)==='jetzt online')return true;await a.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await a.waitForTimeout(250)}})()===true);await b.fill('#chTx','');

/* ---- Löschen und Grenzen ---- */
await a.locator('#chL .bl').first().click();await a.click('[data-a=chDel]');await a.waitForSelector('#bd',{state:'detached'});ok('gelöschtes Original: Zitat ohne Inhalt',await bis(async()=>/nicht mehr da/.test(await text(b)))&&!/Rücken/.test(await text(b)));
await b.context().setOffline(true);await bl(b,'Um 18').click();await b.click('.emo [data-e="👍"]');ok('offline: Reaktion wird zurückgenommen',await bis(async()=>!/👍/.test(await text(b))));await b.context().setOffline(false);
await b.setViewportSize({width:320,height:640});await b.locator('#chL .bl').last().click();await b.waitForTimeout(300);ok('320 px ohne Überlauf',await b.evaluate(()=>document.documentElement.scrollWidth<=320&&document.querySelector('.emo').scrollWidth<=320));await zu(b);
ok('nur verschlüsselt hinaus',!raus.some(x=>/Rücken|💪|🥇|Um 18/.test(x)));
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
