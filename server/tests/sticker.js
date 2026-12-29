// Sticker im Chat: aussuchen, senden, antworten, reagieren, löschen, Prüfung fremder Sticker, stilles Bild bei reduzierter Bewegung und offline.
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
const tab=(p,v)=>p.click(`[data-a=tab][data-v=${v}]`),ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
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
const plus=async p=>{await p.click('[data-a=chAdd]');await p.click('[data-a=stAuf]');await p.waitForSelector('.stkg')},st=p=>p.locator('#chL .stk'),schick=async(p,k)=>{await plus(p);await p.click(`[data-a=stSend][data-v=${k}]`);await p.waitForSelector('#bd',{state:'detached'})};
const da=(p,n)=>bis(async()=>await st(p).count()===n&&!/Wird gesendet/.test(await p.textContent('#chL'))),geladen=(p,s)=>bis(()=>p.evaluate(s=>[...document.querySelectorAll(s)].every(i=>i.complete&&i.naturalWidth>0),s));

/* ---- Kilo steht als Figur auf leeren Seiten, auf der Startseite ist er im Bild. Alles andere prüft kilo.js ---- */
await a.click('.chk [data-a=back]');for(const[v,n]of[['home',0],['plans',1],['history',1],['friends',0],['tools',1]]){await tab(a,v);await a.waitForTimeout(300);ok((n?'Kilo auf ':'kein Kilo auf ')+v,await a.locator('main .kilo').count()===n&&await geladen(a,'main .kilo')&&await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await shot(a,'ki-'+v)}
await tab(a,'home');for(let i=0;i<5;i++){await a.waitForSelector('.hero.bild>img[src$="-lauf.webp"]',{timeout:8e3});ok('Startbild mit Kilo',/img\/kilo\/start-/.test(await a.getAttribute('.hero.bild>img','src'))&&await geladen(a,'.hero.bild>img'));await a.click('.hero.bild>img',{position:{x:300,y:60}})}
await chat(a);

/* ---- Aussuchen und senden ---- */
await plus(a);const L=await a.locator('[data-a=stSend]').evaluateAll(l=>l.map(b=>[b.dataset.v,b.getAttribute('aria-label')]));ok('16 Sticker mit Wortlaut',L.length===16&&new Set(L.map(x=>x[0])).size===16&&L.every(x=>x[1]));
ok('alle Bilder da',await geladen(a,'.stkg img'));for(const[k]of L){const r=await a.evaluate(async k=>(await fetch(`img/kilo/s-${k}-still.webp`)).ok,k);if(!r)ok('stilles Bild '+k,false)}
await shot(a,'st-wahl');await zu(a);raus.length=0;await schick(a,'heben');ok('Sticker kommt an',await da(b,1)&&await da(a,1));ok('Bild wird angezeigt',await geladen(b,'#chL .stk img')&&await b.locator('#chL img[alt="Sticker: Neuer Rekord!"]').count()===1);
ok('nur verschlüsselt hinaus',!raus.some(x=>/sticker|heben|Rekord/i.test(x)));await shot(b,'st-chat');

/* ---- Antworten, reagieren, löschen ---- */
await st(b).click();ok('Menü ohne Kopieren und Bearbeiten',!await b.locator('.sheet [data-a=chKopie],.sheet [data-a=chBearb],.sheet [data-a=chDel]').count()&&await b.locator('.sheet .stv').count()===1);await b.click('.emo [data-e="🔥"]');ok('Reaktion darauf',await bis(async()=>await a.locator('.rk').count()===1));
await st(b).click();await b.click('[data-a=chAntw]');await schick(b,'klatsch');ok('Sticker antwortet mit Zitat',await da(a,2)&&/Sticker: Neuer Rekord!/.test(await a.locator('.stk .zi').textContent()));ok('Antwort ist erledigt',await b.locator('#chZ').isHidden());await shot(a,'st-antwort');
await sende(a,'Alter Text');await bl(a,'Alter Text').click();await a.click('[data-a=chBearb]');await schick(a,'hi');ok('Bearbeiten bleibt stehen',await da(b,3)&&await a.inputValue('#chTx')==='Alter Text'&&!await a.locator('#chZ').isHidden());await a.click('[data-a=chZw]');
await st(a).first().click();await a.click('[data-a=chDel]');await a.waitForSelector('#bd',{state:'detached'});ok('für beide gelöscht',await da(b,2)&&/nicht mehr da/.test(await b.locator('.stk .zi').textContent()));
await b.reload();await chat(b);ok('nach dem Neuladen noch da',await da(b,2));

/* ---- Unbekanntes wird verworfen, auch bei verändertem Aufruf ---- */
for(const k of ['gibtsnicht','__proto__','../../x','"><img src=x onerror=alert(1)>',''])await a.evaluate(k=>{document.body.insertAdjacentHTML('beforeend','<i id="bd" hidden></i>');EISEN.A.stSend({v:k});const e=document.querySelector('i#bd');if(e)e.remove()},k);
await a.waitForTimeout(600);ok('unbekannte Kennung geht nicht hinaus',await st(a).count()===2);
const q=require('fs').readFileSync(__dirname+'/../../docs/index.html','utf8'),teil=(v,n)=>{const i=q.indexOf(v);return q.slice(i,q.indexOf(n,i)+n.length)};
const lese=new Function('E',teil('const CHAT_MAX','\n')+teil('const STICKER','\n')+teil('const istText','\n')+teil('const istId','\n')+teil('function readMsg','\n}')+';return readMsg')({readDaten:()=>null}),M=x=>lese({i:'abcdefgh',t:5,k:'sticker',...x},9);
ok('fremde Sticker streng geprüft',M({st:'hi'}).st==='hi'&&[undefined,null,1,'','HI','__proto__','constructor',['hi'],{toString:()=>'hi'},'hi"><b>'].every(s=>M({st:s})===null)&&JSON.stringify(M({st:'hi',x:'<b>',z:'<b>',n:'y'}))==='{"i":"abcdefgh","t":5,"k":"sticker","st":"hi"}');

/* ---- Offline, reduzierte Bewegung, schmal ---- */
await plus(a);await a.context().setOffline(true);await a.click('[data-a=stSend][data-v=cool]');ok('offline: Sticker bleibt nicht stehen',await bis(async()=>await st(a).count()===2));await a.context().setOffline(false);
await b.evaluate(async()=>{for(const k of await caches.keys()){const c=await caches.open(k);for(const r of await c.keys())if(r.url.endsWith('s-cool.webp'))await c.delete(r)}});await b.context().route('**/s-cool.webp',r=>r.abort());await b.reload();await chat(b);await schick(a,'cool');ok('bewegtes Bild fehlt: stilles springt ein',await da(b,3)&&await geladen(b,'#chL .stk img')&&/s-cool-still/.test(await st(b).last().locator('img').getAttribute('src')));
await b.emulateMedia({reducedMotion:'reduce'});await b.reload();await chat(b);await da(b,3);ok('reduzierte Bewegung: stille Bilder',(await b.locator('#chL .stk img').evaluateAll(l=>l.map(i=>i.getAttribute('src')))).every(s=>/-still\.webp$/.test(s)));
await a.setViewportSize({width:320,height:640});ok('320 px ohne Überlauf',await a.evaluate(()=>document.documentElement.scrollWidth<=320));await plus(a);ok('320 px Auswahl ohne Überlauf',await a.evaluate(()=>document.documentElement.scrollWidth<=320&&document.querySelector('.stkg').scrollWidth<=320));await zu(a);
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
