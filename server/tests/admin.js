// Admin-Bereich: Rechte direkt am Mail-Skript und der Ablauf in der App. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const own={authorization:'Bearer owner'},PW='langes-passwort';
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const S=(what,o={})=>js(B+'script',{do:what,...o}),mails=()=>js(B+'mails'),skip=s=>fetch(B+'skip?s='+s);
const last=async to=>(await mails()).filter(m=>m.to===to).pop(),codeOf=async to=>/Code: (\d+)/.exec((await last(to)).body)[1];
const konto=async uid=>((await js(A+'projects/demo-eisen/accounts:lookup',{localId:[uid]},own)).users||[])[0];
const rein=async m=>(await js(A+'accounts:signInWithPassword?key=k',{email:m,password:'x'.repeat(12),returnSecureToken:true})).idToken;
const neu=async(m,attr)=>{const u=await js(A+'accounts:signUp?key=k',{email:m,password:'x'.repeat(12),returnSecureToken:true});
 if(attr)await js(A+'projects/demo-eisen/accounts:update',{localId:u.localId,emailVerified:true,customAttributes:JSON.stringify(attr)},own);return{id:u.localId,t:await rein(m)}};
const name=(uid,n)=>js(N+':commit',{writes:[['usernames/'+n,{uid}],['public/'+uid,{username:n,pub:'P'}]].map(([k,v])=>({update:{name:'projects/demo-eisen/databases/(default)/documents/'+k,fields:Object.fromEntries(Object.entries(v).map(([a,x])=>[a,{stringValue:x}]))}}))},own);
const da=async p=>(await fetch(N+'/'+p,{headers:own})).status===200;
const no=async(n,p,c='not_allowed')=>{const r=await p;ok(n,r.error===c&&!r.users)};
(async()=>{
const anna=await neu('anna@test.de',{approved:true}),bob=await neu('bob@test.de',{approved:true}),adm=await neu('adm@test.de',{approved:true,admin:true}),adm2=await neu('adm2@test.de',{approved:true,admin:true});
await name(anna.id,'anna');await name(bob.id,'bob');await name(adm.id,'adm');
const halb=await neu('halb@test.de',{admin:true});
// Wer ist kein Admin
for(const w of['adminList','adminDecide','adminDelete','adminSet']){await no(w+' ohne Anmeldung',S(w,{uid:bob.id,yes:true}),'not_signed_in');await no(w+' als Nutzer',S(w,{token:anna.t,uid:bob.id,yes:true}))}
await no('Admin-Vermerk ohne Zulassung reicht nicht',S('adminList',{token:halb.t}));
const f=await neu('owner@test.de');await no('Adresse des Betreibers ohne Bestätigung',S('adminList',{token:f.t}));
await S('state',{token:f.t});ok('und wird nicht von selbst zugelassen',!(await konto(f.id)).customAttributes);
await js(A+'projects/demo-eisen/accounts:delete',{localId:f.id},own);
// Admin, aber nicht Betreiber
const l=await S('adminList',{token:adm.t});ok('Admin sieht Liste mit Namen',l.ok&&l.owner===false&&l.users.length===5&&l.users.find(u=>u.id===anna.id).name==='anna');
ok('Liste enthält nur Nötiges',l.users.every(u=>Object.keys(u).join()==='id,email,name,msg,at,state,role'));
await no('Admin ernennt keinen Admin',S('adminSet',{token:adm.t,uid:anna.id,yes:true}));
await no('Admin löscht keinen Admin',S('adminDelete',{token:adm.t,uid:adm2.id}));
await no('Admin löscht sich hier nicht selbst',S('adminDelete',{token:adm.t,uid:adm.id}));
await no('unbekanntes Konto',S('adminDelete',{token:adm.t,uid:'gibtsnicht'}),'gone');
await no('Entscheidung ohne offene Anfrage',S('adminDecide',{token:adm.t,uid:anna.id,yes:false}),'already_decided');
ok('Admin löscht Nutzer, Mail kommt',(await S('adminDelete',{token:adm.t,uid:bob.id})).ok&&!await konto(bob.id)&&!await da('usernames/bob')&&!await da('public/'+bob.id)&&await da('deleted/'+bob.id)&&/gelöscht/.test((await last('bob@test.de')).body));
const emil=await neu('emil@test.de',{approved:true});await skip(400);await no('Eigenes Konto löschen braucht frische Anmeldung',S('deleteAccount',{token:anna.t}),'reauth_required');ok('Anna noch da',!!await konto(anna.id));ok('Admin löscht auch ohne frische Anmeldung',(await S('adminDelete',{token:adm.t,uid:emil.id})).ok&&!await konto(emil.id));await skip(-400);
// Betreiber ist nur, wer die Adresse bestätigt hat
const g=await neu('owner@test.de',{approved:true});await js(A+'projects/demo-eisen/accounts:update',{localId:g.id,emailVerified:false},own);
ok('unbestätigte Betreiberadresse hat keine Sonderrolle',(await S('adminList',{token:adm.t})).users.find(u=>u.id===g.id).role===''&&(await S('adminDelete',{token:adm.t,uid:g.id})).ok&&!await konto(g.id));
// In der App
const br=await chromium.launch(),errs=[];const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'}),p=await c.newPage();await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(2200);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const nav=async(p,v)=>{await p.click('.tabs .mitte');await p.click('#bd [data-v=tools]');await p.click('main [data-a=sub][data-v=settings]');await p.click(`[data-a=sub][data-v=${v}]`)};
const reg=async(p,m)=>{await nav(p,'account');await p.click('[data-v=signup]');await p.fill('#acMail',m);await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');await p.waitForFunction(()=>!document.querySelector('[type=submit]').disabled);
 for(let i=0;i<20&&!await last(m);i++)await p.waitForTimeout(200);await p.fill('#acCode',await codeOf(m));await p.click('[type=submit]')};
const bitte=async(p,m,n)=>{await reg(p,m);await p.waitForSelector('#inMsg');await p.fill('#pfName',n);await p.fill('#inMsg','<b>Hi</b> aus dem Gym');await p.click('[type=submit]');await p.waitForSelector('text=Warte auf Freigabe')};
const [o,c,d]=await Promise.all([mk(),mk(),mk()]);
await reg(o,'owner@test.de');await o.waitForSelector('[data-form=setup] #pfName');ok('Betreiber ohne eigene Freigabe drin',true);
await o.fill('#pfName','chef');await o.click('[type=submit]');await o.click('[data-a=suEnd]');await o.click('.tabs .mitte');await o.click('#bd [data-v=tools]');await o.waitForSelector('[data-a=picOpen]');
await bitte(c,'carl@test.de','carl');await bitte(d,'dora@test.de','dora');
ok('Nutzer sieht keinen Admin-Bereich',await c.locator('[data-v=admin]').count()===0);
await o.evaluate(()=>{window.EISEN_OWNER.mail='owner@test.de'});
await o.click('[data-a=tab][data-v=plans]');await o.click('.tabs .mitte');await o.click('#bd [data-v=tools]');await shot(o,'admin-profil');await o.click('main [data-a=sub][data-v=settings]');await o.click('[data-a=sub][data-v=admin]');await o.waitForSelector('[data-a=admYes]');
ok('zwei Anfragen, Text ohne HTML',await o.locator('[data-a=admYes]').count()===2&&await o.locator('.card b').count()===0);await shot(o,'admin-liste');
const card=n=>o.locator('.card',{hasText:n}),row=n=>o.locator('.li',{hasText:n});
await card('carl').locator('[data-a=admYes]').click();await o.waitForFunction(()=>document.querySelectorAll('[data-a=admYes]').length===1);ok('Carl zugelassen, Mail kam',/zugelassen/.test((await last('carl@test.de')).body));
await c.click('[data-a=acReload]');await c.click('[data-a=suEnd]');ok('Carl ist drin',true);
await card('dora').locator('[data-a=admNo]').click();const b=await o.locator('#askOk').boundingBox();await o.mouse.move(b.x+20,b.y+20);await o.mouse.down();await o.waitForSelector('text=Keine offenen Anfragen');await o.mouse.up();ok('Dora abgelehnt',/nicht zugelassen/.test((await last('dora@test.de')).body));
await row('anna').click();await shot(o,'admin-nutzer');await o.click('[data-k=plus]');await o.fill('#admPw','falsch');await o.click('.sheet [type=submit]');await o.waitForFunction(()=>/stimmt nicht/.test(document.querySelector('#acErr').textContent));ok('falsches Passwort: nichts geändert',!/admin/.test((await konto(anna.id)).customAttributes));
await o.fill('#admPw',PW);await o.click('.sheet [type=submit]');await o.waitForSelector('.sheet',{state:'detached'});await row('anna').locator('.tag').waitFor();ok('Anna ist Admin',(await S('adminList',{token:anna.t})).ok);
const chef=(await S('adminList',{token:anna.t})).users.find(u=>u.role==='owner');await no('Admin löscht den Betreiber nicht',S('adminDelete',{token:anna.t,uid:chef.id}));await no('Admin entzieht dem Betreiber nichts',S('adminSet',{token:anna.t,uid:chef.id,yes:false}));
await row('anna').click();await o.click('[data-k=minus]');await o.fill('#admPw',PW);await o.click('.sheet [type=submit]');await o.waitForFunction(()=>!document.querySelector('.sheet')&&/anna/.test(document.querySelector('main').textContent));await no('Rechte sofort weg',S('adminList',{token:anna.t}));
await row('anna').click();await o.click('[data-a=admDel]');await shot(o,'admin-loeschen');
// Altes Mail-Skript: dann fragt die App nach dem Passwort
await o.route('**/script',async r=>/adminDelete/.test(r.request().postData()||'')?r.fulfill({json:{error:'reauth_required'}}):r.continue());
const halt=async()=>{const b=await o.locator('#askOk').boundingBox();await o.mouse.move(b.x+20,b.y+20);await o.mouse.down();await o.waitForSelector('#askOk',{state:'detached'});await o.mouse.up()};
await halt();await o.waitForSelector('#admPw');ok('altes Mail-Skript: Passwortabfrage statt Fehler',!!await konto(anna.id));await o.unroute('**/script');await o.click('.sh-h .ib');
await row('anna').click();await o.click('[data-a=admDel]');await halt();await o.waitForFunction(()=>document.querySelector('[data-a=admUser]')&&!/anna/.test(document.querySelector('main').textContent));ok('Anna gelöscht',!await konto(anna.id));
await row('chef').click();ok('sich selbst nur ansehen',await o.locator('[data-a=admAsk]').count()===0);
await c.click('.tabs .mitte');await c.click('#bd [data-v=tools]');await c.waitForSelector('[data-a=picOpen]');await c.waitForTimeout(500);
// Ernannt, während die App offen ist: erscheint ohne neue Anmeldung, verschwindet nach dem Entzug
const cid=await c.evaluate(()=>JSON.parse(localStorage.getItem('eisen.session')).uid),setz=a=>js(A+'projects/demo-eisen/accounts:update',{localId:cid,customAttributes:JSON.stringify(a)},own),spaeter=()=>c.evaluate(()=>{const n=Date.now;Date.now=()=>n()+61e3});
await setz({approved:true,admin:true});await spaeter();await c.click('[data-a=tab][data-v=plans]');await c.click('.tabs .mitte');await c.click('#bd [data-v=tools]');await c.click('main [data-a=sub][data-v=settings]');await c.waitForSelector('[data-v=admin]');ok('neuer Admin sieht den Bereich ohne neue Anmeldung',true);
await c.click('[data-v=admin]');await c.waitForSelector('[data-a=admUser]');ok('und die Nutzer',true);
await setz({approved:true});await spaeter();await c.click('.tabs .mitte');await c.click('#bd [data-v=tools]');await c.click('main [data-a=sub][data-v=settings]');await c.waitForSelector('[data-v=admin]',{state:'detached'});await c.click('.tabs .mitte');await c.click('#bd [data-v=tools]');ok('nach dem Entzug weg, weiter angemeldet',await c.locator('[data-a=picOpen]').count()>0);
// Nutzer mit einer anderen Schreibweise der Betreiberadresse: Eintrag da, Rechte nicht
await c.evaluate(()=>{const k='eisen.session',s=JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify({...s,email:'appkonto@gmail.com'}))});
await c.addInitScript(()=>{let v;Object.defineProperty(window,'EISEN_OWNER',{get:()=>v,set:o=>{v={...o,mail:'app.konto@googlemail.com'}}})});await c.reload();await nav(c,'admin');await c.waitForSelector('text=mit denselben Punkten');ok('andere Schreibweise wird erklärt',await c.locator('[data-a=admUser]').count()===0);
ok('keine Fehler in der App',errs.length===0);if(errs.length)console.log(errs);await br.close();
})().catch(e=>{console.error(e.message.slice(0,500));process.exit(1)});
