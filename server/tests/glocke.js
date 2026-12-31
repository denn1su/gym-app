// Glocke und Seite „Neues“: Anfragen, Einladungen, Antworten, Nachrichten, Anmeldungen, Rechte, Updates und der Tipp zu den Mitteilungen.
// Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',own={authorization:'Bearer owner'},PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const bis=async f=>{for(let i=0;i<60;i++){if(await f())return true;await new Promise(r=>setTimeout(r,150))}return false};
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[];
const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Berlin',locale:'de-DE',permissions:['notifications']});await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));await c.addInitScript(()=>{let s=localStorage.getItem('test.sub');const mk=e=>({endpoint:e,toJSON:()=>({keys:{p256dh:'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',auth:'tBHItJI5svbpez7KI4CCXg'}}),unsubscribe:async()=>{localStorage.removeItem('test.sub');s=null;return true}});PushManager.prototype.getSubscription=async()=>s&&mk(s);PushManager.prototype.subscribe=async()=>{s=s||'https://fcm.googleapis.com/fcm/send/'+Math.random().toString(36).slice(2);localStorage.setItem('test.sub',s);return mk(s)}});const p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(2300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k),text=p=>p.innerText('main');
const n=p=>p.evaluate(()=>{const e=document.querySelector('[data-a=glocke] .nz');return e?+e.textContent:0}),auf=async p=>{await tab(p,'home');await p.click('[data-a=glocke]');await p.waitForSelector('main .neu,main .empty')};
const rechte=(p,attr)=>js(A+'projects/demo-eisen/accounts:update',{localId:p.uid,emailVerified:true,customAttributes:JSON.stringify({approved:true,...attr})},own);
const neu=async(p,u,attr)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',u+'@test.de');await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 p.uid=(await ls(p,'eisen.session')).uid;await rechte(p,attr);
 await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),u);await p.reload();await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await p.click('[data-a=suEnd]')};
const [a,b]=await Promise.all([mk(),mk()]);
/* ---- Ohne Konto ---- */
ok('neu auf dem Gerät: Glocke da, nichts zu melden',await a.locator('[data-a=glocke]').count()===1&&await n(a)===0);
for(const v of['plans','history','friends','tools','home']){await tab(a,v);if(await a.locator('[data-a=glocke]').count()!==1)ok('Glocke auf '+v,false)}
await auf(a);ok('leere Seite erklärt sich',/Gerade nichts Neues/.test(await text(a)));await a.click('[data-a=back]');ok('zurück auf den Start',await a.locator('[data-a=glocke]').count()===1);
await Promise.all([neu(a,'anna',{admin:true}),neu(b,'bob',{})]);
/* ---- Einmal fragen, dann ist alles an ---- */
const pu=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('eisen.push'))||{}),alleAn=async(p,l)=>{const c=await pu(p);return l.every(k=>c[k]===true)},ACHT=['vor','woche','erfolge','chat','freunde','konto','neu'];
await Promise.all([a,b].map(p=>p.waitForSelector('#puJa')));await shot(b,'frage');ok('vorher ist nichts eingeschaltet',!await b.evaluate(()=>localStorage.getItem('test.sub')));
await b.click('.sheet .ghost');ok('„Jetzt nicht“: aus, der Tipp steht in der Glocke',await bis(async()=>await n(b)===1)&&!(await pu(b)).chat);await b.reload();await b.waitForTimeout(1500);ok('es wird nicht noch einmal gefragt',!await b.locator('#bd').count());
await b.click('[data-a=glocke]');ok('Tipp steht da',/Alles einschalten/.test(await text(b)));await b.click('.neu:has-text("Mitteilungen")');ok('und führt zur richtigen Seite',await b.evaluate(()=>EISEN.UI.r)==='push');await tab(b,'home');ok('danach gesehen',await n(b)===0);
await a.click('#puJa');ok('„Erlauben“: alles an, auch für Admins',await bis(()=>alleAn(a,[...ACHT,'admin'])));await tab(a,'home');await auf(a);ok('kein Tipp mehr, nur das neue Konto von Bob',!/Alles einschalten/.test(await text(a))&&/neues Konto/.test(await text(a)));await tab(a,'home');ok('danach gesehen, auch beim Admin',await n(a)===0);
await a.evaluate(()=>EISEN.A.sub({v:'push'}));await a.click('[data-a=puTog][data-v=erfolge]');await bis(async()=>!(await pu(a)).erfolge);await a.reload();await a.waitForTimeout(2000);ok('bewusst Ausgeschaltetes bleibt aus, ohne Nachfrage',!(await pu(a)).erfolge&&!await a.locator('#bd').count()&&await n(a)===0);
await a.evaluate(()=>{const c=JSON.parse(localStorage.getItem('eisen.push'));c.neu=false;localStorage.setItem('eisen.push',JSON.stringify(c))});await a.reload();ok('eine später dazugekommene Art geht von selbst an',await bis(()=>alleAn(a,['neu']))&&!(await pu(a)).erfolge);
/* ---- Freundschaft ---- */
await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
await b.reload();ok('Anfrage zählt',await bis(async()=>await n(b)===1));await shot(b,'start');await b.click('[data-a=glocke]');ok('Anfrage steht da',await bis(async()=>/anna möchte mit dir befreundet sein/.test(await text(b)))&&await b.locator('.frisch').count()===1);
await b.click('.neu:has-text("anna")');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('.fkn');await auf(b);ok('erledigt ist sie weg',!/möchte mit dir/.test(await text(b)));
await a.reload();ok('Zusage kommt bei Anna an',await bis(async()=>/bob hat deine Anfrage angenommen/.test(JSON.stringify(await ls(a,'eisen.glocke')))));
await a.reload();await a.waitForTimeout(1500);ok('nur einmal',(JSON.stringify(await ls(a,'eisen.glocke')).match(/Anfrage angenommen/g)||[]).length===1);
/* ---- Nachricht und Einladung ---- */
await a.evaluate(id=>EISEN.A.chOpen({v:id}),b.uid);await a.fill('#chTx','Kommst du <b>heute</b>?');await a.click('.los');await a.waitForSelector('.bl .hs');
const m=new Date(Date.now()+2*864e5),tag=new Date(m-m.getTimezoneOffset()*6e4).toISOString().slice(0,10);await a.click('.chk [data-a=back]');await tab(a,'history');await a.click('[data-a=tpNew]');await a.fill('#tpD',tag);await a.fill('#tpN','Beintag');await a.fill('#tpT','18:00');
await a.click('#tpB .chip:has-text("bob")');await a.click('#tpOk');await a.waitForSelector('text=Einladung gesendet');await a.waitForTimeout(600);
await b.reload();ok('Nachricht und Einladung zählen einzeln',await bis(async()=>await n(b)===2)||(console.log(await n(b)),0));await b.click('[data-a=glocke]');await bis(async()=>/lädt dich/.test(await text(b)));
const tx=await text(b);ok('Einladung und Nachricht stehen da',/anna lädt dich zum Training ein/.test(tx)&&/Neue Nachricht von anna/.test(tx));ok('Text eines Freundes bleibt Text',tx.includes('<b>heute</b>'));await shot(b,'neues');
await b.setViewportSize({width:320,height:640});ok('320 px ohne Überlauf',await b.evaluate(()=>document.documentElement.scrollWidth<=320));await b.setViewportSize({width:390,height:844});
await b.click('.neu:has-text("Neue Nachricht")');ok('Tipp öffnet den Chat',await bis(async()=>await b.evaluate(()=>EISEN.UI.r)==='chat'));await tab(b,'friends').catch(()=>b.evaluate(()=>EISEN.A.tab({v:'friends'})));
await b.click('[data-a=ibAdd]');await b.waitForSelector('text=Training eingetragen');await b.waitForTimeout(1500);
await a.reload();ok('Zusage steht bei Anna',await bis(async()=>/bob ist dabei/.test(JSON.stringify(await ls(a,'eisen.glocke')))));
await a.evaluate(()=>EISEN.closeSheet());await auf(a);await shot(a,'anna');ok('mit Zeitpunkt',/bob ist dabei[\s\S]*Heute, \d\d:\d\d/.test(await text(a)));ok('Zusage steht nicht doppelt als Nachricht da',!/Neue Nachricht/.test(await text(a)));
await a.click('.neu:has-text("bob ist dabei")');ok('Tipp öffnet das Training',await a.waitForSelector('#bd').then(()=>true));await a.evaluate(()=>EISEN.closeSheet());
/* ---- Löschen ---- */
await auf(a);await a.click('.nl:has-text("bob ist dabei") [data-a=glDel]');ok('einzeln gelöscht, der Rest bleibt',!/ist dabei/.test(await text(a))&&/hat deine Anfrage angenommen/.test(await text(a)));
await a.evaluate(()=>EISEN.A.tab({v:'home'}));await a.reload();await a.waitForTimeout(1800);await auf(a);ok('bleibt weg, auch als Nachricht',!/ist dabei|Neue Nachricht/.test(await text(a)));
await a.evaluate(id=>EISEN.A.chOpen({v:id}),b.uid);await a.fill('#chTx','Eins');await a.click('.los');await a.waitForSelector('.bl:has-text("Eins") .hs');await a.click('.chk [data-a=back]');
await b.reload();await bis(async()=>await n(b)===1);await b.click('[data-a=glocke]');await b.waitForSelector('text=Neue Nachricht von anna');await b.click('[data-a=glLeer]');await b.click('#askOk');ok('alle gelöscht',/Gerade nichts Neues/.test(await text(b)));await shot(b,'leer');
await b.reload();await b.waitForTimeout(1800);ok('auch nach dem Neuladen',await n(b)===0);
await a.evaluate(id=>EISEN.A.chOpen({v:id}),b.uid);await a.fill('#chTx','Zwei');await a.click('.los');await a.waitForSelector('.bl:has-text("Zwei") .hs');await a.click('.chk [data-a=back]');await b.reload();ok('eine neue Nachricht meldet sich wieder',await bis(async()=>await n(b)===1));await auf(b);await shot(b,'loeschen');await b.evaluate(id=>EISEN.A.chOpen({v:id}),a.uid);await b.waitForSelector('text=Zwei');await b.click('.chk [data-a=back]');
/* ---- Anmeldung und Rechte ---- */
const w=await js(A+'accounts:signUp?key=k',{email:'w@test.de',password:PW,returnSecureToken:true});await js(A+'projects/demo-eisen/accounts:update',{localId:w.localId,emailVerified:true},own);const wt=(await js(A+'accounts:signInWithPassword?key=k',{email:'w@test.de',password:PW,returnSecureToken:true})).idToken;
await js(B+'script',{do:'state',token:wt});await js('http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents:commit',{writes:[{update:{name:'projects/demo-eisen/databases/(default)/documents/public/'+w.localId,fields:{username:{stringValue:'wilma'},pub:{stringValue:'P'}}}}]},own);
await Promise.all([a.reload(),b.reload()]);ok('Admin sieht neue Konten',await bis(async()=>await n(a)===1));await a.click('[data-a=glocke]');ok('mit Namen',await bis(async()=>/wilma/.test(await text(a))));
await auf(b);await b.waitForTimeout(1200);ok('andere sehen sie nicht',!/neues Konto|neue Konten|wilma/.test(await text(b)));
await a.click('.neu:has-text("wilma")');ok('Tipp öffnet den Admin-Bereich',await a.waitForSelector('[data-a=admUser]').then(()=>true));
await rechte(b,{admin:true});await b.evaluate(()=>{const s=JSON.parse(localStorage.getItem('eisen.session'));s.exp=0;localStorage.setItem('eisen.session',JSON.stringify(s))});await b.reload();ok('neue Rechte',await bis(async()=>/Du bist jetzt Admin/.test(JSON.stringify(await ls(b,'eisen.glocke')))));
/* ---- Update ---- */
const alt=()=>b.evaluate(()=>{const o=JSON.parse(localStorage.getItem('eisen.glocke'));for(const k in o)o[k].v='alt';localStorage.setItem('eisen.glocke',JSON.stringify(o))}),steht=async()=>(JSON.stringify(await ls(b,'eisen.glocke')).match(/Neu in EISENTO/g)||[]).length;
const vor=await steht();await b.context().route('**/neu.json*',r=>r.fulfill({contentType:'application/json',body:'{"id":"andere","text":"x"}'}));await alt();await b.reload();await b.waitForTimeout(900);ok('Text einer anderen Version zählt nicht',await steht()===vor);
await b.context().unroute('**/neu.json*');await b.reload();ok('Update steht da',await bis(async()=>await steht()===1));await b.reload();await b.waitForTimeout(900);ok('nur einmal',await steht()===1);
const VER=await b.evaluate(()=>EISEN.VERSION);await b.context().route('**/neu.json*',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({id:VER,text:'Mit Seite in der Tour',tour:'probe'})}));await b.evaluate(()=>{const o=JSON.parse(localStorage.getItem('eisen.glocke'));for(const k in o){o[k].v='alt';o[k].l=[]}localStorage.setItem('eisen.glocke',JSON.stringify(o))});
await b.goto(B+'?z=glocke');ok('Tipp auf die Update-Mitteilung öffnet „Neues“',await bis(async()=>/Mit Seite in der Tour/.test(await text(b))));ok('ohne Tour nur Text',!await b.locator('button.neu:has-text("Mit Seite")').count());
await b.evaluate(()=>{EISEN.tourHat=i=>i==='probe';EISEN.tourAuf=i=>window.auf=i;EISEN.render()});await b.click('button.neu:has-text("Mit Seite")');ok('mit Tour öffnet sich die Seite',await b.evaluate(()=>window.auf)==='probe');await b.context().unroute('**/neu.json*');
/* ---- Passwort, vom Service Worker gemerkt ---- */
await b.evaluate(async u=>{const c=await caches.open('push-eisen');await c.put('glocke',new Response(JSON.stringify([{k:'p',u,t:Date.now()},{k:'p',u:'fremd',t:Date.now()}])))},b.uid);await b.reload();ok('Passwort-Warnung nur für das eigene Konto',await bis(async()=>/Neues Passwort angefordert/.test(JSON.stringify(await ls(b,'eisen.glocke'))))&&await b.evaluate(async()=>{const l=await(await(await caches.open('push-eisen')).match('glocke')).json();return l.length===1&&l[0].u==='fremd'}));
/* ---- Unsinn im Speicher, Abmelden ---- */
await auf(b);await b.click('.nl:has-text("Mitteilungen") [data-a=glDel]').catch(()=>{});await tab(b,'home');await b.click('[data-a=glocke]');ok('Tipp bleibt ausgeblendet',!/Alles einschalten/.test(await text(b)));
for(const s of['kein json','[]','{"'+b.uid+'":{"l":5,"ges":"x","aus":null}}','{"'+b.uid+'":{"l":[null,{"x":5},{"k":"a","t":9e15,"x":"<img src=x onerror=alert(1)>","g":"\\"><b>"}]}}']){await b.evaluate(s=>localStorage.setItem('eisen.glocke',s),s);await b.reload();await auf(b)}ok('Unsinn im Speicher bleibt harmlos',!await b.locator('main img').count());
await tab(b,'tools');await b.click('main [data-a=sub][data-v=settings]');await b.click('main [data-a=sub][data-v=account]');await b.click('[data-a=acOut]');await b.click('#askOk',{timeout:1500}).catch(()=>{});await bis(async()=>!await ls(b,'eisen.session'));await auf(b);ok('abgemeldet: nichts vom Konto zu sehen',!/anna|Passwort|Admin/.test(await text(b)));
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
