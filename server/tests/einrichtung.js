// Einrichtung nach dem Login: fragt nacheinander ab, was fehlt. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-eisen/accounts:',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1},own={authorization:'Bearer owner'},PW='langes-passwort';
const adm=(fn,b)=>fetch(A+fn,{method:'POST',headers:{'content-type':'application/json',...own},body:JSON.stringify(b)});
(async()=>{
const br=await chromium.launch(),errs=[];
const mk=async(w=390,h=844,x=br)=>{const c=await x.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,serviceWorkers:'block'}),p=await c.newPage();await c.route('**/kilo3d.js*',r=>r.abort());await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.evaluate(()=>document.querySelector('.toast')?.remove());await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const titel=(p,t)=>p.waitForFunction(t=>document.querySelector('.top h1')?.textContent===t,t);
const breit=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
const vor=p=>p.click('[data-form=setup] [type=submit]'),skip=p=>p.click('[data-a=suSkip]');
const konto=async p=>{await p.click('.pb');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]')};
const reg=async(p,m)=>{await konto(p);await p.click('[data-v=signup]');await p.fill('#acMail',m);await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 await adm('update',{localId:(await ls(p,'eisen.session')).uid,emailVerified:true,customAttributes:'{"approved":true}'})};
const login=async(p,m)=>{await konto(p);await p.fill('#acMail',m);await p.fill('#acPw',PW);await p.click('[type=submit]')};
const [a,b]=await Promise.all([mk(),mk(320,568)]);await Promise.all([reg(a,'anna@test.de'),reg(b,'bob@test.de')]);
// Ohne Benutzername geht es nicht weiter, auch nicht nach dem Schließen der App
await a.reload();await titel(a,'Benutzername');ok('Einrichtung startet beim Öffnen von selbst',true);await shot(a,'1-name');
ok('Benutzername ist Pflicht',!await a.locator('[data-a=suSkip],[data-a=suEnd],.tabs').count());
await vor(a);await a.waitForFunction(()=>/3 bis 20/.test(document.querySelector('#acErr').textContent));ok('leerer Name wird abgelehnt',true);
await a.reload();await titel(a,'Benutzername');await a.fill('#pfName','Anna');await vor(a);await titel(a,'Bild und Bio');
ok('Name gespeichert und auffindbar',(await fetch(N+'/usernames/anna',{headers:own})).ok);
// Alle Schritte
await a.setInputFiles('#picFile',{name:'x.png',mimeType:'image/png',buffer:Buffer.from(await a.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=400;const g=c.getContext('2d');g.fillStyle='#7af';g.fillRect(0,0,400,400);return c.toDataURL().split(',')[1]}),'base64')});
await a.waitForSelector('#picEdit:not([hidden])');await a.fill('#pfBio','Montag ist Brusttag');await shot(a,'2-bild');await vor(a);await titel(a,'Dein Ziel');
await a.click('.chip:has-text("Kraft")');await a.click('.chip:has-text("Profi")');await shot(a,'3-ziel');await vor(a);await titel(a,'Dein Körper');
await a.reload();await titel(a,'Dein Körper');ok('nach dem Schließen geht es am selben Schritt weiter',true);
await a.fill('#meB','1995-01-01');await a.click('.chip:has-text("Männlich")');await a.fill('#meH','20');await vor(a);await a.waitForSelector('.toast:has-text("Größe")');ok('falsche Größe hält an',await a.locator('#meH').count()===1);await a.fill('#meH','182');await a.fill('#meW','82,5');await shot(a,'4-koerper');await vor(a);await titel(a,'Dein Training');
await a.click('.chip:has-text("2:00")');await shot(a,'5-training');await vor(a);await titel(a,'Dein Plan');await shot(a,'6-plan');
await a.click('[data-a=suBack]');await titel(a,'Dein Training');await vor(a);await a.click('[data-a=suTpl] >> nth=0');await titel(a,'Was Freunde sehen');
ok('alles ist vorausgewählt, nur die Körperdaten nicht',await a.locator('[aria-checked=true]').count()>=10&&await a.locator('[aria-checked=false]').evaluateAll(l=>l.map(x=>x.dataset.v).join())==='age,h,kg');await shot(a,'7-freigaben');
await a.click('[data-a=suShare][data-v=""]');ok('Alles aus',!await a.locator('[aria-checked=true]').count());await a.click('[data-a=shTog][data-v=train]');await a.click('[data-a=shTog][data-v=pic]');await vor(a);
await a.waitForSelector('.tabs');const S=await a.evaluate(()=>JSON.parse(window.__eisenExport())),M=await ls(a,'eisen.me');
ok('alles gespeichert',S.me.h===182&&S.me.sex==='m'&&S.body[0].w===82.5&&S.settings.rest===120&&S.plans.length===1&&M.username==='anna'&&M.goal==='kraft'&&M.experience==='profi'&&M.bio==='Montag ist Brusttag'&&M.pic.length>100&&M.big.length>M.pic.length&&M.shares===2);
ok('Einrichtung ist abgeschlossen',await ls(a,'eisen.einrichtung')===null);await a.reload();await a.waitForTimeout(1200);ok('kommt danach nicht wieder',await a.locator('.tabs').count()===1);
// Schmales Handy: überspringen, vergebener Name, vorzeitig beenden
await b.reload();await titel(b,'Benutzername');await b.fill('#pfName','anna');await vor(b);await b.waitForFunction(()=>/schon vergeben/.test(document.querySelector('#acErr').textContent));ok('vergebener Name',true);
await b.fill('#pfName','bob');await vor(b);const br_=[];for(const t of ['Bild und Bio','Dein Ziel','Dein Körper','Dein Training','Dein Plan','Was Freunde sehen']){await titel(b,t);br_.push(await breit(b));await shot(b,'schmal-'+t.replace(/\W/g,''));await skip(b)}
ok('passt auf 320 Pixel',br_.every(Boolean));await b.waitForSelector('.tabs');ok('Überspringen gibt nichts frei',(await ls(b,'eisen.me')).shares===0);
// Neue Anmeldung fragt nur, was fehlt
await konto(b);await b.waitForSelector('[data-a=acOut]');await b.click('[data-a=acOut]');await login(b,'bob@test.de');await titel(b,'Bild und Bio');ok('beim nächsten Login wird Fehlendes wieder gefragt, der Name nicht',await b.locator('.fort i').count()===6);await b.click('[data-a=suEnd]');await b.waitForSelector('.tabs');
const c=await mk();await login(c,'anna@test.de');await titel(c,'Dein Körper');ok('neues Gerät: nur Fehlendes',await c.locator('.fort i').count()===3);await c.click('[data-a=suEnd]');await c.waitForSelector('.tabs');
// Aus den Einstellungen noch einmal, mit den vorhandenen Angaben
await a.click('.pb');await a.click('main [data-a=sub][data-v=settings]');await shot(a,'einstellungen');await a.click('[data-a=suAll]');await titel(a,'Benutzername');ok('Angaben sind vorausgefüllt',await a.inputValue('#pfName')==='anna');await vor(a);await titel(a,'Bild und Bio');ok('Bild und Bio sind da',await a.locator('#picNow img').count()===1&&await a.inputValue('#pfBio')==='Montag ist Brusttag');await vor(a);await titel(a,'Dein Ziel');ok('Ziel ist da',await a.locator('.chip.on').count()===2);await a.click('[data-a=suEnd]');await a.waitForSelector('[data-a=suAll]');
ok('Freigaben und Bild bleiben erhalten',await a.evaluate(()=>{const m=JSON.parse(localStorage.getItem('eisen.me'));return m.shares===2&&m.pic.length>100&&m.goal==='kraft'}));
// „Abnehmen“ als Ziel gilt auch fürs Gewicht und wird nicht noch einmal gefragt
ok('mit anderem Ziel kommt die Frage zum Gewicht',await (async()=>{await a.click('.tabs [data-a=alles]');await a.click('#bd [data-n=Einrichtung]');for(const t of ['Benutzername','Bild und Bio','Dein Ziel']){await titel(a,t);await vor(a)}await titel(a,'Dein Körper');return /Was soll dein Gewicht machen/.test(await a.textContent('main'))})());
await a.click('[data-a=suBack]');await titel(a,'Dein Ziel');await a.click('.chip:has-text("Abnehmen")');await vor(a);await titel(a,'Dein Körper');ok('mit „Abnehmen“ nicht',!/Was soll dein Gewicht machen/.test(await a.textContent('main')));await shot(a,'4-abnehmen');await vor(a);await titel(a,'Dein Training');ok('Gewicht soll runter',await a.evaluate(()=>JSON.parse(window.__eisenExport()).me.aim)==='down');await a.click('[data-a=suEnd]');await a.waitForSelector('[data-a=suAll]');
// Laufendes Training wird nicht unterbrochen, abmelden im Pflichtschritt geht
const d=await mk();await reg(d,'dora@test.de');await d.evaluate(()=>{window.EISEN.A.startFree()});await d.reload();await d.waitForTimeout(1500);ok('laufendes Training hat Vorrang',await d.evaluate(()=>window.EISEN.UI.r)==='workout');
const e=await mk();await reg(e,'emil@test.de');await e.reload();await titel(e,'Benutzername');await e.click('[data-a=acOut]');await e.waitForSelector('#acPw');ok('Abmelden im Pflichtschritt',!await ls(e,'eisen.session'));
// Erinnerungen nur, wenn Gerät und Mail-Skript sie können
const b2=await chromium.launch({channel:'chromium'}),f=await mk(390,844,b2);await f.context().grantPermissions(['notifications']);await login(f,'anna@test.de');for(const t of ['Dein Körper','Dein Training','Dein Plan']){await titel(f,t);await skip(f)}await titel(f,'Mitteilungen');ok('Erinnerungen als Schritt, anfangs aus',await f.locator('[data-a=puTog]').count()===11&&!await f.locator('[aria-checked=true]').count());await shot(f,'erinnerungen');await f.click('[data-a=suBack]');await titel(f,'Dein Plan');await skip(f);await vor(f);await f.waitForSelector('.tabs');await b2.close();
// Trainings ohne Konto auf dem Gerät: erst die Frage, wem sie gehören, dann die Einrichtung
const g=await mk();await g.evaluate(()=>window.EISEN.tplPlan(0));await login(g,'bob@test.de');await g.waitForSelector('.sheet [data-a=zuTo]');ok('erst die Frage nach dem Konto',!await g.locator('[data-form=setup]').count());await g.waitForTimeout(800);await g.click('.sheet [data-a=zuTo]');await titel(g,'Bild und Bio');ok('danach die Einrichtung, der Plan ist schon da',await g.locator('.fort i').count()===5);
// Tour: Die Einrichtung geht vor, danach öffnet sie sich einmal. Ein vorhandenes Konto sieht sie auch einmal.
{const b3=await require('playwright').chromium.launch(),t=await mk(390,844,b3),dran=()=>t.evaluate(()=>window.EISEN.UI.r);
await t.evaluate(()=>localStorage.setItem('eisen.sprache','de'));await t.reload();await t.waitForSelector('main.to');await t.click('.top [data-a=toEnd]');await login(t,'bob@test.de');await titel(t,'Bild und Bio');await t.evaluate(()=>localStorage.removeItem('eisen.tour'));await t.reload();await titel(t,'Bild und Bio');await t.waitForTimeout(800);ok('Tour wartet auf die Einrichtung',await dran()==='setup');
await t.click('[data-a=suEnd]');await t.waitForSelector('main.to');ok('danach öffnet sie sich',true);await t.click('.top [data-a=toEnd]');
await t.evaluate(()=>localStorage.removeItem('eisen.tour'));await t.reload();await t.waitForSelector('main.to');await t.click('.top [data-a=toEnd]');await t.reload();await t.waitForTimeout(1500);ok('angemeldet nur einmal',await dran()==='home');await b3.close()}
// Android im Browser: Installieren steht vor den Mitteilungen und entfällt in der installierten App. Ging dabei die Erlaubnis verloren, fragt Eisento dort noch einmal, aber nur einmal.
{const c=await br.newContext({viewport:{width:412,height:839},userAgent:require('./pw').devices['Pixel 7'].userAgent,serviceWorkers:'block'});await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));
await c.addInitScript(()=>{const alt=window.matchMedia.bind(window);window.matchMedia=q=>q==='(display-mode: standalone)'?{matches:localStorage.getItem('test.app')==='1'}:alt(q);Object.defineProperty(Notification,'permission',{get:()=>'default'})});
const t=await c.newPage();t.setDefaultTimeout(9000);t.on('pageerror',e=>errs.push(e.message));await t.goto(B);await login(t,'anna@test.de');await t.waitForFunction(()=>(JSON.parse(localStorage.getItem('eisen.me')||'null')||{}).username);await t.waitForTimeout(1500);
await t.evaluate(()=>localStorage.setItem('eisen.push',JSON.stringify({je:{[EISEN.uid()]:{g:1}}})));await t.reload();await t.waitForTimeout(1500);
const alle=async()=>{const l=[];await t.evaluate(()=>EISEN.go('settings'));await t.click('[data-a=suAll]');await titel(t,'Benutzername');await vor(t);for(let i=0;i<9;i++){await t.waitForTimeout(400);if(await t.evaluate(()=>EISEN.UI.r)!=='setup')break;l.push(await t.textContent('.top h1'));await skip(t)}return l};
const im=await alle();ok('Android im Browser: erst installieren, dann Mitteilungen',im.includes('Als App')&&im.indexOf('Mitteilungen')===im.indexOf('Als App')+1);
await t.evaluate(()=>localStorage.setItem('test.app','1'));await t.reload();await t.waitForTimeout(1500);ok('ohne Verlust keine neue Frage',!await t.locator('#puJa').count());const app=await alle();ok('installiert entfällt der Schritt',!app.includes('Als App')&&app.includes('Mitteilungen'));
await t.evaluate(()=>localStorage.setItem('eisen.push',JSON.stringify({weg:true,je:{[EISEN.uid()]:{g:1}}})));await t.reload();await t.waitForSelector('#puJa');ok('Erlaubnis beim Installieren verloren: fragt noch einmal',true);
await t.click('.sheet .ghost');await t.reload();await t.waitForTimeout(2500);ok('danach nicht wieder',!await t.locator('#puJa').count());await c.close()}
ok('keine Fehler '+errs.join(),!errs.length);await br.close();
})().catch(e=>{console.log('ABBRUCH',e);process.exit(1)});
