// Benutzername ist Pflicht: Wunschname kommt nach der Freigabe von selbst, sonst fragt die App. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-eisen/accounts:',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const own={authorization:'Bearer owner'},PW='langes-passwort';
const adm=async(fn,b)=>(await fetch(A+fn,{method:'POST',headers:{'content-type':'application/json',...own},body:JSON.stringify(b)})).json();
const names=async()=>((await(await fetch(N+'/usernames',{headers:own})).json()).documents||[]).map(d=>d.name.split('/').pop()).sort().join();
(async()=>{
const br=await chromium.launch(),errs=[];
const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'}),p=await c.newPage();await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(600);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{if(v==='tools')await p.click('.tabs .mitte');await p.click(`[data-a=tab][data-v=${v}]`)};
// Konto mit bestätigter Adresse und Freigabe, aber noch ohne Benutzernamen
const neu=async(p,m,wunsch)=>{
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.click('[data-v=signup]');await p.fill('#acMail',m);await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 await adm('update',{localId:await p.evaluate(()=>JSON.parse(localStorage['eisen.session']).uid),emailVerified:true,customAttributes:'{"approved":true}'});
 if(wunsch)await p.evaluate(w=>localStorage.setItem('eisen.wish',JSON.stringify(w)),wunsch);
 await p.reload()};
const [a,b,c]=await Promise.all([mk(),mk(),mk()]);
await neu(a,'anna@test.de','anna');await a.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username==='anna');
ok('Wunschname wird nach der Freigabe von selbst eingetragen',await names()==='anna'&&!await a.locator('#pfName').count());await a.click('[data-a=suEnd]');
await neu(b,'bob@test.de','anna');await b.waitForSelector('[data-form=setup] #pfName');ok('vergebener Wunschname: App fragt beim Öffnen',await b.inputValue('[data-form=setup] #pfName')==='anna');await shot(b,'name-pflicht');
await b.click('[data-form=setup] [type=submit]');await b.waitForSelector('text=schon vergeben');ok('vergebener Name wird abgelehnt',await names()==='anna');
await b.fill('[data-form=setup] #pfName','');await b.click('[data-form=setup] [type=submit]');await b.waitForSelector('text=3 bis 20 Zeichen, nur a–z, 0–9, _ und Punkt');ok('leerer Name wird abgelehnt',await names()==='anna');
await b.reload();await b.waitForSelector('[data-form=setup] #pfName');ok('App fragt beim nächsten Öffnen wieder und lässt sich nicht umgehen',!await b.locator('.tabs,[data-a=suSkip],[data-a=suEnd]').count());
await b.fill('#pfName','Bob');await b.click('[type=submit]');await b.click('[data-a=suEnd]');await tab(b,'friends');await b.waitForSelector('#frName');ok('Name gespeichert',await names()==='anna,bob');
await neu(c,'carl@test.de');await c.waitForSelector('[data-form=setup] #pfName');for(const n of['.carl','carl.','carl..x','c.','carl-x']){await c.fill('[data-form=setup] #pfName',n);await c.click('[data-form=setup] [type=submit]');await c.waitForFunction(()=>/Kein Punkt am Anfang/.test(document.querySelector('#acErr').textContent));await c.evaluate(()=>{document.querySelector('#acErr').textContent=''})}ok('Punkt am Rand oder doppelt wird abgelehnt',await names()==='anna,bob');await c.fill('[data-form=setup] #pfName','Carl.x');await c.click('[data-form=setup] [type=submit]');await c.click('[data-a=suEnd]');ok('bestehendes Konto ohne Namen wählt einen',await names()==='anna,bob,carl.x');
await tab(a,'friends');await a.fill('#frName','carl.x');await a.click('[type=submit]');await a.waitForSelector('text=Wartet auf Antwort');ok('danach über die Suche zu finden',true);
await c.reload();await c.waitForTimeout(1500);ok('mit Namen fragt die App nicht mehr',!await c.locator('[data-form=setup]').count());
ok('keine Skriptfehler',!errs.length);if(errs.length)console.log(errs);
await br.close()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
