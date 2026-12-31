// Konto löschen über die Webseite, ohne App. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw'),fs=require('fs'),D=require('path').join(__dirname,'../../docs/');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',own={authorization:'Bearer owner'};
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const da=async m=>!!((await js(A+'projects/demo-eisen/accounts:lookup',{email:[m]},own)).users||[]).length,mails=async m=>(await js(B+'mails')).filter(x=>x.to===m);
(async()=>{
const seite=fs.readFileSync(D+'konto-loeschen.html','utf8'),app=fs.readFileSync(D+'index.html','utf8');
ok('gleiche Skript-Adresse wie in der App',/const SKRIPT = '([^']+)'/.exec(seite)[1]===/script: '([^']+)'/.exec(app)[1]);
for(const m of['anna@test.de','bob@test.de']){const u=await js(A+'accounts:signUp?key=k',{email:m,password:'x'.repeat(12),returnSecureToken:true});await js(A+'projects/demo-eisen/accounts:update',{localId:u.localId,emailVerified:true,customAttributes:'{"approved":true}'},own)}
const br=await chromium.launch(),errs=[];const mk=async(o={})=>{const p=await(await br.newContext({viewport:{width:390,height:844},locale:'de-DE',serviceWorkers:'block',...o})).newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&p.url().includes('konto-loeschen'))errs.push(m.text())});await p.goto(B+'konto-loeschen.html');return p};
const shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:`${process.env.SHOTS}/${n}.png`,fullPage:true})},fehler=(p,t)=>p.waitForFunction(t=>document.querySelector('#err').textContent.includes(t),t);
const p=await mk();ok('nennt App und Betreiber, was gelöscht wird und was bleibt',/Eisento von Dennis Urbanczyk[\s\S]*Das wird gelöscht[\s\S]*Das bleibt/.test(await p.textContent('body')));await shot(p,'loeschen-start');
await p.fill('#mail','keine');await p.click('#f1 .btn');await fehler(p,'ungültig');
await p.fill('#mail',' Anna@Test.de ');await p.click('#f1 .btn');await p.waitForSelector('#f2:not([hidden])');const c=/: (\d{8})\n/.exec((await mails('anna@test.de'))[0].body)[1];await shot(p,'loeschen-code');
await p.fill('#code','123');await p.click('#f2 .weg');await fehler(p,'falsch');await p.fill('#code',c.replace(/^./,x=>(+x+1)%10));await p.click('#f2 .weg');await fehler(p,'falsch');ok('falscher Code löscht nichts',await da('anna@test.de'));
await p.fill('#code',c);await p.click('#f2 .weg');await p.waitForSelector('#fertig:not([hidden])');ok('gelöscht, andere bleiben',!await da('anna@test.de')&&await da('bob@test.de'));await shot(p,'loeschen-fertig');
const e=await mk({viewport:{width:320,height:640}});await e.evaluate(()=>localStorage.setItem('eisen.sprache','en'));await e.reload();ok('Sprache wie in der App',/Delete account/.test(await e.textContent('h1')));await e.fill('#mail','<img src=x onerror=alert(1)>@x.y');await e.click('#f1 .btn');await fehler(e,'valid');
await e.fill('#mail','<b>x</b>@x.y');await e.click('#f1 .btn');await e.waitForSelector('#f2:not([hidden])');ok('Eingabe erscheint als Text, unbekannte Adresse verrät nichts',await e.locator('#an b b').count()===0&&/If there is an account/.test(await e.textContent('#an')));
ok('passt auf kleine Handys',await e.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await e.click('#l');ok('auf Deutsch umgeschaltet',/Konto löschen/.test(await e.textContent('h1')));await shot(e,'loeschen-klein');
// Installierte App: Der Service Worker zeigt hier nicht die App
const w=await mk({serviceWorkers:'allow'});await w.goto(B);await w.evaluate(()=>navigator.serviceWorker.ready.then(()=>navigator.serviceWorker.controller||new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r))));await w.goto(B+'konto-loeschen.html');ok('auch mit installierter App erreichbar',await w.locator('#f1').count()===1);
ok('keine Fehler in der Konsole',!errs.length);if(errs.length)console.log(errs);await br.close()
})().catch(e=>{console.error(e.message.slice(0,500));process.exit(1)});
