// Code-Mail beim Registrieren: Fehler beim Versand, erneut senden, falsche Adresse. Braucht Emulator und server.js, beide frisch gestartet.
const {chromium}=require('./pw');const B='http://localhost:8099/',PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const mails=async to=>(await(await fetch(B+'mails')).json()).filter(m=>m.to===to);
(async()=>{const b=await chromium.launch(),p=await(await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})).newPage();p.setDefaultTimeout(9000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
const reg=async m=>{await p.fill('#acMail',m);await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('main [type=submit]');await p.waitForSelector('#acCode')},text=()=>p.textContent('main');
await p.goto(B);await p.click('[data-a=tab][data-v=friends]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-a=acStep][data-v=signup]');
await reg('kaputt@test.de');let t=await text();const fehler=t;ok('Versand gescheitert: Seite sagt es',/kaputt@test\.de ging nicht hinaus/.test(t)&&!/geschickt/.test(t));
if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/code-fehler.png'});
await p.click('[data-a=acResend]');await p.waitForFunction(()=>document.querySelector('#acErr').textContent.length>5);ok('erneut senden: Fehler steht da',/warte eine Minute/.test(await text())&&!await p.locator('.toast:has-text("Code gesendet")').count());
await p.click('[data-a=acAdr]');await p.waitForSelector('#acPw2');ok('falsche Adresse: neu registrieren, abgemeldet',await p.inputValue('#acMail')===''&&!await p.evaluate(()=>localStorage.getItem('eisen.session')&&JSON.parse(localStorage.getItem('eisen.session'))));
await reg(' Gross@Test.DE ');t=await text();ok('Leerzeichen und Großbuchstaben stören nicht',/an gross@test\.de geschickt/.test(t)&&(await mails('gross@test.de')).length===1);
ok('Hilfe passt zum echten Betreff, nicht nach einem Fehler',(await mails('gross@test.de'))[0].subject.includes(/nach „([^“]+)“/.exec(t)[1].replace(/ EISEN$/,''))&&!/Such sonst/.test(fehler));
if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/code-ok.png'});
await p.click('[data-a=acResend]');await p.waitForFunction(()=>/schon unterwegs/.test(document.querySelector('#acErr').textContent));ok('innerhalb einer Minute keine zweite Mail',(await mails('gross@test.de')).length===1);
await fetch(B+'skip?s=70');await p.click('[data-a=acResend]');await p.waitForSelector('text=Code gesendet');const m=await mails('gross@test.de');ok('danach kommt ein neuer Code',m.length===2);
await p.fill('#acCode',/Code: (\d{6})/.exec(m[1].body)[1]);await p.click('main [type=submit]');await p.waitForSelector('main #pfName');ok('neuer Code gilt, danach geht es ohne Freigabe weiter',!(await mails('owner@test.de')).length);
// Zweiter Weg: Link von Firebase
const links=async()=>(await(await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-eisen/oobCodes')).json()).oobCodes.filter(x=>x.requestType==='VERIFY_EMAIL');
await p.click('[data-a=suEnd]').catch(()=>{});await p.evaluate(()=>{EISEN.closeSheet();EISEN.A.acAdr()});await p.waitForSelector('#acPw2');await reg('link@test.de');await p.click('[data-a=acLink]');await p.waitForSelector('text=Link ist angetippt');
if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/code-link.png'});
const l=(await links()).filter(x=>x.email==='link@test.de');ok('Link nur an die eigene Adresse',l.length===1&&(await links()).length===1);
await p.click('main [type=submit]');await p.waitForFunction(()=>/noch nicht angetippt/.test(document.querySelector('#acErr').textContent));ok('ohne Antippen kein Weiterkommen',await p.locator('main #pfName').count()===0);
await p.click('[data-a=acCode]');await p.waitForSelector('#acCode');await fetch(B+'skip?s=70');await p.click('[data-a=acLink]');await p.waitForSelector('text=Link ist angetippt');
const n=(await links()).filter(x=>x.email==='link@test.de').pop();await fetch(n.oobLink);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForSelector('main #pfName');ok('nach dem Link geht es von selbst weiter',true);
await p.fill('main #pfName','link.us');await p.click('main [type=submit]');await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username==='link.us');ok('Name mit Punkt eingetragen',true);
// Zu viele auf einmal: Die Seite sagt es, später geht es weiter
await p.evaluate(()=>{EISEN.closeSheet();EISEN.A.acAdr()});await p.waitForSelector('#acPw2');const prop=o=>fetch(B+'prop',{method:'POST',body:JSON.stringify(o)}).then(r=>r.json());const h=JSON.parse((await prop({})).neueKonten);await prop({neueKonten:JSON.stringify({...h,n:100})});
await reg('spaet@test.de');await p.waitForFunction(()=>!document.querySelector('main [type=submit]').disabled);await p.fill('#acCode',/Code: (\d{6})/.exec((await mails('spaet@test.de'))[0].body)[1]);await p.click('main [type=submit]');await p.waitForSelector('text=Gerade melden sich sehr viele an');ok('Grenze erreicht: Seite erklärt es',!/undefined/.test(await text()));
if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/voll.png'});
await prop({neueKonten:'{}'});await p.click('[data-a=acReload]');await p.waitForSelector('main #pfName');ok('später geht es an derselben Stelle weiter',true);
ok('keine Fehler in der Konsole',!errs.length);if(errs.length)console.log(errs);await b.close()})().catch(e=>{console.error(e.message.slice(0,400));process.exit(1)});
