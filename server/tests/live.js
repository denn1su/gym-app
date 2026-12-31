// Offener Chat mit stehender Verbindung statt Nachfragen, mit Rückfall auf Nachfragen, und der Filter für anstößige Texte in der App.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright. Die Wortliste selbst prüft filter.js.
const{chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1},klar=s=>s.replace(/[a-z]/gi,c=>String.fromCharCode(c.charCodeAt(0)+(c.toLowerCase()<'n'?13:-13)));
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

/* ---- Live ---- */
ok('ohne Chat keine Verbindung',!a.hoert&&!await a.evaluate(()=>!!window.EISENLIVE));
await chat(a);await chat(b);ok('Chat öffnet die Verbindung',await bis(()=>a.hoert>0&&b.hoert>0));await a.waitForTimeout(3000);
const l0=a.lesen;await a.waitForTimeout(13000);ok(`13 Sekunden Ruhe: keine Abfrage (${a.lesen-l0})`,a.lesen===l0);
let t=Date.now();await sende(b,'Bist du da?');ok('Nachricht ist sofort da',await bis(async()=>/Bist du da/.test(await text(a)),4));console.log('     nach',Date.now()-t,'ms, Abfragen',a.lesen-l0);
await bis(async()=>await b.textContent('#chOn')==='jetzt online');await b.locator('#chTx').pressSequentially('Ich',{delay:30});ok('schreibt gerade',await bis(async()=>await a.textContent('#chOn')==='schreibt gerade …',5));await b.fill('#chTx','');
ok('gelesen kommt an',await bis(()=>b.evaluate(()=>!!document.querySelector('.bl.ich .hs.zwei'))));
// Verlassen, verdeckt, zurück
await tab(a,'friends');await a.waitForTimeout(6000);const h0=a.hoert,l1=a.lesen;await sende(b,'Hallo?');await a.waitForTimeout(3000);ok('Chat verlassen: Verbindung zu',a.hoert===h0&&a.lesen===l1);
await chat(a);ok('wieder geöffnet: alles da',await bis(async()=>/Hallo\?/.test(await text(a))));
const sicht=(p,v)=>p.evaluate(v=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))},v);
await a.waitForTimeout(2500);await sicht(a,'hidden');await a.waitForTimeout(1500);const l2=a.lesen;await sende(b,'Im Hintergrund');await a.waitForTimeout(3000);ok('App im Hintergrund: hört nicht zu',!/Im Hintergrund/.test(await text(a)));
await sicht(a,'visible');ok('zurück: sofort da',await bis(async()=>/Im Hintergrund/.test(await text(a)),4));
await a.waitForTimeout(2500);await sende(b,'Und live');ok('und wieder live',await bis(async()=>/Und live/.test(await text(a)),3));
// Rückfall
await tab(a,'friends');await a.waitForTimeout(6000);await a.route('**/Listen/channel**',r=>r.abort());await a.reload();await a.waitForSelector('[data-a=tab]');await chat(a);await a.waitForTimeout(2000);
await sende(b,'Ohne Verbindung');ok('Verbindung gesperrt: Nachfragen springt ein',await bis(async()=>/Ohne Verbindung/.test(await text(a)),22));
await a.unroute('**/Listen/channel**');
await a.route('**/lib/live/live.js*',r=>r.abort());await a.reload();await chat(a);await sende(b,'Ohne Datei');ok('Datei fehlt: Nachfragen springt ein',await bis(async()=>/Ohne Datei/.test(await text(a)),22));await a.unroute('**/lib/live/live.js*');
ok('nichts zusätzlich auf dem Gerät gespeichert',!(await a.evaluate(async()=>(await indexedDB.databases()).map(d=>d.name).filter(n=>/fire|heart/i.test(n)).join())));

// Kommt etwas an, während der Finger wischt, wird erst danach gezeichnet
{const c=await a.context().newCDPSession(a),el=a.locator('#chL .bl:not(.ich)').last(),q=await el.boundingBox(),s=(type,dx)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:q.x+30+dx,y:q.y+15}]});await a.waitForTimeout(2500);
await el.evaluate(e=>window.__el=e);await s('touchStart',0);const w=sende(b,'Beim Wischen');for(let i=1;i<=20;i++){await s('touchMove',i*5);await a.waitForTimeout(80)}ok('beim Wischen bleibt der Verlauf stehen',await a.evaluate(()=>window.__el.isConnected));await s('touchEnd');await w;await a.waitForTimeout(800);if(!await a.locator('#chL').count())await chat(a);ok('danach ist alles da',await bis(async()=>/Beim Wischen/.test(await text(a))))}

/* ---- Filter beim Senden ---- */
const boese=klar('Qh Uheraf0ua'),zahl=async()=>await a.locator('.bl.ich').count(),n0=await zahl();
await a.reload();await chat(a);await a.fill('#chTx',boese);await a.click('.cbar .los');await a.waitForSelector('text=Nicht gesendet');await shot(a,'filter-senden');
ok('Anstößiges geht nicht hinaus, der Text bleibt stehen',await a.inputValue('#chTx')===boese&&await zahl()===n0);
await a.fill('#chTx','');await a.click('[data-a=stAuf]');await a.locator('[data-a=stWahl]').first().click();await a.fill('#stTx',boese);await a.click('.sheet [type=submit]');await a.waitForTimeout(500);ok('auch nicht auf einem Sticker',await zahl()===n0&&await a.locator('#stTx').count()===1);await a.click('.sh-h .ib');
await sende(a,'Scheiße war das schwer');await a.locator('.bl.ich',{hasText:'schwer'}).click();await a.click('[data-a=chBearb]');await a.fill('#chTx',boese);await a.click('.cbar .los');await a.waitForTimeout(600);ok('auch nicht beim Bearbeiten',/schwer/.test(await text(a))&&await a.inputValue('#chTx')===boese);await a.click('[data-a=chZw]');

/* ---- Filter beim Empfangen: Bob hat eine App ohne Filter ---- */
await b.evaluate(()=>{window.EISENFILTER=()=>false});await a.waitForTimeout(4500);await sende(b,boese);const zu=a.locator('.bl.zud');ok('fremde Nachricht ist verdeckt',await bis(async()=>await zu.count()===1)&&!(await text(a)).includes(boese));await shot(a,'verdeckt');
await sende(b,'x '+boese+' <img src=x>');await bis(async()=>await zu.count()===2);
await zu.first().click({delay:700});ok('gehalten: Menü zeigt sie nicht',!(await a.textContent('.sheet').catch(()=>'')).includes(boese));if(await a.locator('#bd').count())await a.click('.sh-h .ib');if(await zu.count()===2)await zu.first().click();ok('Tipp zeigt sie',await bis(async()=>(await text(a)).includes(boese))&&await zu.count()===1);
await tab(a,'friends');await tab(a,'tools');await a.click('main [data-v=settings]');await a.locator('[data-a=setTog][data-v=filter]').scrollIntoViewIfNeeded();await shot(a,'filter-schalter');await a.click('[data-a=setTog][data-v=filter]');await chat(a);ok('Schalter aus: nichts verdeckt',await bis(async()=>(await text(a)).includes('<img src=x>'))&&await zu.count()===0&&!await a.locator('#chL img[src=x]').count());

/* ---- Name und Bio ---- */
const r=await a.evaluate(async w=>[window.EISENFILTER(w,true),window.EISENFILTER('anna',true)],klar('uvgyre_88'));ok('Nutzername: streng, aber nicht übertrieben',r[0]&&!r[1]);
await tab(a,'tools');await a.click('main [data-v=settings]');await a.click('main [data-a=sub][data-v=account]').catch(()=>{});if(await a.locator('#pfBio').count()){await a.fill('#pfBio',boese);await a.locator('[data-form=profile] [type=submit]').click();ok('Bio wird nicht gespeichert',await bis(async()=>/In der Bio steht/.test(await a.textContent('body'))));}else ok('Bio-Feld gefunden',false);
ok('Chats liegen nur verschlüsselt auf dem Server',!JSON.stringify(await docs('chats')).includes(boese));
ok('keine Fehler in der App',!errs.length);if(errs.length)console.log(errs);
await br.close();
})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
