// Sticker im Chat: aussuchen, Vorschau, eigener und ohne Text, senden, antworten, reagieren, löschen, Prüfung fremder Sticker, stilles Bild bei reduzierter Bewegung und offline.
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
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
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
const plus=async p=>{await p.click('.cbar [data-a=stAuf]');await p.waitForSelector('.stkg')},st=p=>p.locator('#chL .stk'),waehl=async(p,k)=>{for(const g of await p.locator('[data-a=stGr]').all()){await g.click();const b=p.locator(`[data-a=stWahl][data-v=${k}]`);if(await b.count()){await b.click();return p.waitForSelector('#stTx')}}throw Error('fehlt: '+k)},schick=async(p,k,x)=>{await plus(p);await waehl(p,k);if(x!==undefined)await p.fill('#stTx',x);await p.click('.sheet [type=submit]');await p.waitForSelector('#bd',{state:'detached'})};
const da=(p,n)=>bis(async()=>await st(p).count()===n&&!/Wird gesendet/.test(await p.textContent('#chL'))),geladen=(p,s)=>bis(()=>p.evaluate(s=>[...document.querySelectorAll(s)].every(i=>i.complete&&i.naturalWidth>0),s));

/* ---- Ferrito steht als Figur auf leeren Seiten, auf der Startseite ist er im Bild. Alles andere prüft kilo.js ---- */
await a.click('.chk [data-a=back]');for(const[v,n]of[['home',0],['plans',1],['history',1],['friends',0],['tools',1]]){await tab(a,v);await a.waitForTimeout(300);ok((n?'Ferrito auf ':'kein Ferrito auf ')+v,await a.locator('main .kilo').count()===n&&await geladen(a,'main .kilo')&&await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await shot(a,'ki-'+v)}
await tab(a,'home');for(let i=0;i<5;i++){await a.waitForSelector('.hero.bild>img[src$="-lauf.webp"],.hero.bild>img[src*="img/start/"]',{timeout:8e3});ok('Startbild mit Ferrito',(/img\/kilo\/start-/.test(await a.getAttribute('.hero.bild>img','src'))||await a.locator('.hero.bild canvas').count()===1)&&await geladen(a,'.hero.bild>img'));await a.click('.hero.bild>img',{position:{x:300,y:60}})}
await chat(a);

/* ---- Aussuchen und senden ---- */
await plus(a);const L=[];for(const g of await a.locator('[data-a=stGr]').all()){await g.click();L.push(...await a.locator('[data-a=stWahl]').evaluateAll(l=>l.map(b=>[b.dataset.v,b.getAttribute('aria-label')])));await a.evaluate(()=>document.querySelectorAll('.stkg img').forEach(i=>i.loading='eager'));ok('Gruppe '+await g.textContent()+': Bilder da, nichts läuft über',await geladen(a,'.stkg img')&&await a.evaluate(()=>[...document.querySelectorAll('.stkg text')].every(t=>{const b=t.getBBox();return b.x>=0&&b.x+b.width<=360&&b.y+b.height<=364})));await shot(a,'st-wahl-'+L.length)}
ok('120 verschiedene Sticker mit Vorschlag',L.length===120&&new Set(L.map(x=>x[0])).size===120&&L.every(x=>x[1]));
for(const[k]of L)for(const t of['','-still']){const r=await a.evaluate(async([k,t])=>(await fetch(`img/kilo/st/${k}${t}.webp`)).ok,[k,t]);if(!r)ok('Bild fehlt: '+k+t,false)}
await a.locator('[data-a=stGr]').first().click();
await shot(a,'st-wahl');await zu(a);raus.length=0;await schick(a,'heben');ok('Sticker kommt an',await da(b,1)&&await da(a,1));ok('Bild wird angezeigt',await geladen(b,'#chL .stk img')&&await b.locator('#chL img[alt="Sticker: Neuer Rekord!"]').count()===1);
ok('nur verschlüsselt hinaus',!raus.some(x=>/sticker|heben|Rekord|"st":\[/i.test(x)));
/* ---- Vorschau: Vorschlag, eigener Text, ohne Text ---- */
const vt=()=>a.locator('#stV text').allTextContents();await plus(a);await waehl(a,'heben');ok('Vorschau zeigt den Vorschlag',(await vt()).join(' ')==='NEUER REKORD!'&&await a.locator('.stc .on').textContent()==='Neuer Rekord!'&&await geladen(a,'#stV img'));await a.locator('.stc .chip').nth(1).click();ok('anderer Vorschlag',(await vt()).join()==='SCHWER!');await a.click('.stc [data-v=""]');ok('ohne Text',!(await vt()).length&&await a.locator('.stc .on').textContent()==='Ohne Text');
await a.fill('#stTx','Morgen um sechs im Gym, ja?');ok('eigener Text in zwei Zeilen',(await vt()).length===2&&(await vt()).join(' ')==='MORGEN UM SECHS IM GYM, JA?'&&!await a.locator('.stc .on').count());ok('Senden ohne Scrollen zu sehen',await a.locator('.sheet [type=submit]').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));await shot(a,'st-vorschau');await zu(a);
for(const[x,alt,n]of[['','Sticker',0],['<b>Müß & "x"</b>','Sticker: <b>Müß & "x"</b>',1]]){const v=await st(a).count();await schick(a,'pizza',x);ok('kommt an: '+(x||'ohne Text'),await da(b,v+1)&&await b.locator('#chL .stk img').last().getAttribute('alt')===alt&&!!await st(b).last().locator('text').count()===!!n&&!await b.locator('#chL .stk b').count())}
for(let i=0;i<2;i++){const v=await st(a).count();await st(a).last().click();await a.click('[data-a=chDel]');await da(a,v-1);await da(b,v-1)}await shot(b,'st-chat');

/* ---- Antworten, reagieren, löschen ---- */
await st(b).click();ok('Menü ohne Kopieren und Bearbeiten',!await b.locator('.sheet [data-a=chKopie],.sheet [data-a=chBearb],.sheet [data-a=chDel]').count()&&await b.locator('.sheet .stv').count()===1);await b.click('.emo [data-e="🔥"]');ok('Reaktion darauf',await bis(async()=>await a.locator('.rk').count()===1));
await st(b).click();await b.click('[data-a=chAntw]');await schick(b,'klatsch');ok('Sticker antwortet mit Zitat',await da(a,2)&&/Sticker: Neuer Rekord!/.test(await a.locator('.stk .zi').textContent()));ok('Antwort ist erledigt',await b.locator('#chZ').isHidden());await shot(a,'st-antwort');
await sende(a,'Alter Text');await bl(a,'Alter Text').click();await a.click('[data-a=chBearb]');await schick(a,'hi');ok('Bearbeiten bleibt stehen',await da(b,3)&&await a.inputValue('#chTx')==='Alter Text'&&!await a.locator('#chZ').isHidden());await a.click('[data-a=chZw]');
await st(a).first().click();await a.click('[data-a=chDel]');await a.waitForSelector('#bd',{state:'detached'});ok('für beide gelöscht',await da(b,2)&&/nicht mehr da/.test(await b.locator('.stk .zi').textContent()));
await b.reload();await chat(b);ok('nach dem Neuladen noch da',await da(b,2));

/* ---- Unbekanntes wird verworfen, auch bei verändertem Aufruf ---- */
for(const k of ['gibtsnicht','__proto__','../../x','"><img src=x onerror=alert(1)>',''])await a.evaluate(k=>{document.body.insertAdjacentHTML('beforeend','<i id="bd" hidden></i>');EISEN.A.stSend({v:k,x:'a'});const e=document.querySelector('i#bd');if(e)e.remove()},k);
await a.waitForTimeout(600);ok('unbekannte Kennung geht nicht hinaus',await st(a).count()===2);
const q=require('fs').readFileSync(__dirname+'/../../docs/index.html','utf8'),teil=(v,n)=>{const i=q.indexOf(v);return q.slice(i,q.indexOf(n,i)+n.length)};
const lese=new Function('E','const $t=a=>a;$t.st={};'+teil('const CHAT_MAX','\n')+teil('const STICKER_ART','\n];\n')+teil('const STICKER =','\n')+teil('const stRein','\n')+teil('const istText','\n')+teil('const istId','\n')+teil('function readMsg','\n}')+';return readMsg')({readDaten:()=>null,kiloLook:x=>({f:x.f==='rot'?'rot':'blau',k:[]}),kiloStufen:x=>Array.isArray(x)&&x.length===6&&x.every(n=>Number.isInteger(n)&&n>=0&&n<=5)?x.slice():[0,0,0,0,0,0]}),M=x=>lese({i:'abcdefgh',t:5,k:'sticker',...x},9);
ok('fremde Sticker streng geprüft',M({st:'hi'}).st==='hi'&&[undefined,null,1,'','HI','__proto__','constructor',['hi'],{toString:()=>'hi'},'hi"><b>'].every(s=>M({st:s})===null)&&JSON.stringify(M({st:'hi',x:'',z:'<b>',n:'y'}))==='{"i":"abcdefgh","t":5,"k":"sticker","st":"hi","x":""}');
ok('fremdes Aussehen streng geprüft',M({st:'hi',x:''}).l===undefined&&['x',5,null].every(l=>M({st:'hi',l}).l===undefined)&&JSON.stringify(M({st:'hi',l:{f:'<b>',k:['<img>'],st:[9,'x'],y:1}}).l)==='{"f":"blau","k":[],"st":[0,0,0,0,0,0]}'&&JSON.stringify(M({st:'hi',l:{f:'rot',st:[1,2,3,4,5,0]}}).l.st)==='[1,2,3,4,5,0]');
ok('alte Sticker behalten ihren Text',M({st:'heben'}).x==='Neuer Rekord!'&&M({st:'heben',x:5}).x==='Neuer Rekord!');
ok('fremder Text wird gekürzt und gesäubert',[...M({st:'hi',x:'😀'.repeat(999)}).x].length===40&&M({st:'hi',x:'a\u202eb\u0000\n  c'}).x==='ab c'&&M({st:'hi',x:'e'+'\u0316'.repeat(200)}).x.length<=3);

/* ---- Offline, reduzierte Bewegung, schmal ---- */
await plus(a);await a.context().setOffline(true);await waehl(a,'cool');await a.click('.sheet [type=submit]');ok('offline: Sticker bleibt nicht stehen',await bis(async()=>await st(a).count()===2));await a.context().setOffline(false);
await b.evaluate(async()=>{for(const k of await caches.keys()){const c=await caches.open(k);for(const r of await c.keys())if(r.url.endsWith('st/cool.webp'))await c.delete(r)}});await b.context().route('**/st/cool.webp',r=>r.abort());await b.reload();await chat(b);await schick(a,'cool');ok('bewegtes Bild fehlt: stilles springt ein',await da(b,3)&&await geladen(b,'#chL .stk img')&&/st\/cool-still/.test(await st(b).last().locator('img').getAttribute('src')));
await b.emulateMedia({reducedMotion:'reduce'});await b.reload();await chat(b);await da(b,3);ok('reduzierte Bewegung: stille Bilder',(await b.locator('#chL .stk img').evaluateAll(l=>l.map(i=>i.getAttribute('src')))).every(s=>/-still\.webp$/.test(s)));
await a.setViewportSize({width:320,height:640});ok('320 px ohne Überlauf',await a.evaluate(()=>document.documentElement.scrollWidth<=320));await plus(a);ok('320 px Auswahl ohne Überlauf',await a.evaluate(()=>document.documentElement.scrollWidth<=320&&document.querySelector('.stkg').scrollWidth<=320));await shot(a,'st-wahl-320');await waehl(a,'boxen');await a.waitForTimeout(500);ok('320 px Vorschau: Senden zu sehen',await a.evaluate(()=>document.documentElement.scrollWidth<=320&&document.querySelector('.sheet [type=submit]').getBoundingClientRect().bottom<=innerHeight));await shot(a,'st-vorschau-320');await zu(a);await shot(a,'st-leiste-320');
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
