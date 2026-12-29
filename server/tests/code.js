// Code-Mail beim Registrieren: Fehler beim Versand, erneut senden, falsche Adresse. Braucht Emulator und server.js, beide frisch gestartet.
const {chromium}=require('./pw');const B='http://localhost:8099/',PW='langes-passwort';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const mails=async to=>(await(await fetch(B+'mails')).json()).filter(m=>m.to===to);
(async()=>{const b=await chromium.launch(),p=await(await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})).newPage();p.setDefaultTimeout(9000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
const reg=async m=>{await p.fill('#acMail',m);await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('main [type=submit]');await p.waitForSelector('#acCode')},text=()=>p.textContent('main');
await p.goto(B);await p.click('[data-a=tab][data-v=friends]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-a=acStep][data-v=signup]');
await reg('kaputt@test.de');let t=await text();ok('Versand gescheitert: Seite sagt es',/kaputt@test\.de ging nicht hinaus/.test(t)&&!/geschickt/.test(t));
if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/code-fehler.png'});
await p.click('[data-a=acResend]');await p.waitForFunction(()=>document.querySelector('#acErr').textContent.length>5);ok('erneut senden: Fehler steht da',/warte eine Minute/.test(await text())&&!await p.locator('.toast:has-text("Code gesendet")').count());
await p.click('[data-a=acAdr]');await p.waitForSelector('#acPw2');ok('falsche Adresse: neu registrieren, abgemeldet',await p.inputValue('#acMail')===''&&!await p.evaluate(()=>localStorage.getItem('eisen.session')&&JSON.parse(localStorage.getItem('eisen.session'))));
await reg(' Gross@Test.DE ');t=await text();ok('Leerzeichen und Großbuchstaben stören nicht',/an gross@test\.de geschickt/.test(t)&&(await mails('gross@test.de')).length===1);
if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/code-ok.png'});
await p.click('[data-a=acResend]');await p.waitForFunction(()=>/schon unterwegs/.test(document.querySelector('#acErr').textContent));ok('innerhalb einer Minute keine zweite Mail',(await mails('gross@test.de')).length===1);
await fetch(B+'skip?s=70');await p.click('[data-a=acResend]');await p.waitForSelector('text=Code gesendet');const m=await mails('gross@test.de');ok('danach kommt ein neuer Code',m.length===2);
await p.fill('#acCode',/Code: (\d{6})/.exec(m[1].body)[1]);await p.click('main [type=submit]');await p.waitForSelector('#inMsg');ok('neuer Code gilt',true);
ok('keine Fehler in der Konsole',!errs.length);if(errs.length)console.log(errs);await b.close()})().catch(e=>{console.error(e.message.slice(0,400));process.exit(1)});
