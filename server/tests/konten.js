// Zwischen Konten wechseln ohne neue Anmeldung. Braucht Emulator und server.js, beide frisch gestartet, und Playwright.
const {chromium}=require('./pw');
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-eisen/accounts:',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const own={authorization:'Bearer owner'},PW='langes-passwort';
const adm=async(fn,b)=>(await fetch(A+fn,{method:'POST',headers:{'content-type':'application/json',...own},body:JSON.stringify(b)})).json();
const plans=async()=>((await(await fetch(N+'/plans',{headers:own})).json()).documents||[]).map(d=>({id:d.name.split('/').pop(),enc:d.fields.enc.stringValue}));
(async()=>{
const br=await chromium.launch(),errs=[];
const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'}),p=await c.newPage();await c.route('**/documents/sicher/**',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.waitForTimeout(2200);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const tab=async(p,v)=>{if(v!=='tools'||await p.locator('.pb').count())await p.click(`[data-a=tab][data-v=${v}]`)};
const ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const uid=async p=>(await ls(p,'eisen.session')||{}).uid;
// Konto anlegen. Code und Freigabe setzt der Test direkt, die prüft app.js.
const fill=async(p,m,n)=>{
 await p.click('[data-v=signup]');await p.fill('#acMail',m);await p.fill('#acPw',PW);await p.fill('#acPw2',PW);await p.check('#acOk');await p.click('[type=submit]');await p.waitForSelector('#acCode');
 await adm('update',{localId:await uid(p),emailVerified:true,customAttributes:'{"approved":true}'});
 await tab(p,'tools');await p.reload();await p.waitForSelector('[data-form=setup] #pfName');await p.fill('#pfName',n);await p.click('[type=submit]');await p.click('[data-a=suEnd]');
 await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]');await p.waitForSelector('#pfBio');await p.fill('#pfBio','Bio von '+n);await p.click('[type=submit]');await p.waitForSelector('[data-a=picOpen]');return uid(p)};
const konto=async p=>{await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=sub][data-v=account]')};
const zu=async(p,n)=>{await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=koOpen]');await p.click(`.sheet [data-a=koTo]:has-text("${n}")`);await p.waitForSelector(`.toast:has-text("Angemeldet als ${n}")`);await p.waitForSelector(`.hero:has-text("${n}")`)};
const [a,b]=await Promise.all([mk(),mk()]);
await konto(a);await konto(b);const [ua,ub]=await Promise.all([fill(a,'anna@test.de','anna'),fill(b,'bob@test.de','bob')]);
await tab(a,'friends');await a.fill('#frName','bob');await a.click('[type=submit]');await a.waitForSelector('text=Wartet auf Antwort');
await tab(b,'friends');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=frOpen]');
await a.evaluate(()=>{const k='eisen.v1'+(d=>d?':'+JSON.parse(d):'')(localStorage.getItem('eisen.daten')),S=JSON.parse(window.__eisenExport());S.updatedAt=Date.now()+1e6;S.workouts=[1,2].map(i=>({id:'w'+i,name:'Training '+i,planName:'P',start:Date.now()-i*864e5,end:Date.now()-i*864e5+36e5,prs:[],entries:[{id:'e'+i,exId:'bank',sets:[{type:'N',w:80,r:8,done:true}]}]}));localStorage.setItem(k,JSON.stringify(S));Storage.prototype.setItem=()=>{}});await a.reload();
const frei=async p=>{await tab(p,'tools');await p.click('main [data-a=sub][data-v=settings]');await p.click('main [data-a=shOpen]');await p.waitForSelector('[data-a=shTog]')};
await frei(a);await a.click('[data-a=shTog][data-v=train]');await a.waitForSelector('.toast:has-text("Gespeichert")');
const slot=async()=>((await plans()).find(p=>p.id===`${ua}_${ub}_9`)||{}).enc,s1=await slot();
// Zweites Konto dazu
await tab(a,'tools');await a.click('main [data-a=sub][data-v=settings]');await a.click('main [data-a=koOpen]');ok('aktives Konto steht im Fenster',/anna.*Aktiv/.test(await a.textContent('.sheet')));await a.click('[data-a=koNeu]');await a.waitForSelector('#acPw');
ok('beim Hinzufügen bleibt das alte angemeldet',await uid(a)===ua);await shot(a,'hinzufuegen');await a.click('[data-a=koZu]');await a.waitForSelector('main p:has-text("Angemeldet als")');ok('Abbrechen führt zurück',await uid(a)===ua);
await a.click('[data-a=koOpen]');await a.click('[data-a=koNeu]');await tab(a,'plans');await konto(a);await a.waitForSelector('main p:has-text("Angemeldet als")');ok('nach Verlassen der Seite wieder das eigene Konto',true);
await a.click('[data-a=koOpen]');await a.click('[data-a=koNeu]');await a.fill('#acMail','anna@test.de');await a.fill('#acPw','falsches-passwort');await a.click('[type=submit]');await a.waitForFunction(()=>/stimmt nicht/.test(document.querySelector('#acErr').textContent));ok('falsches Passwort lässt das alte Konto in Ruhe',await uid(a)===ua);
await a.fill('#acPw',PW);await a.click('[type=submit]');await a.waitForSelector('main p:has-text("Angemeldet als")');ok('dasselbe Konto wird nicht doppelt geführt',!(await ls(a,'eisen.konten')||[]).length);
await a.click('[data-a=koOpen]');await a.click('[data-a=koNeu]');const uc=await fill(a,'chef@test.de','chef');
ok('zweites Konto aktiv, erstes wartet',uc!==ua&&await uid(a)===uc&&(await ls(a,'eisen.konten')).map(k=>k.ses.uid).join()===ua);
ok('neues Konto erbt keine Freigabe und keine Bio',(await ls(a,'eisen.me')).shares===0&&!/Bio von anna/.test(await a.textContent('main')));
await a.click('main [data-a=sub][data-v=settings]');await a.click('main [data-a=koOpen]');await shot(a,'wechseln');await a.click('.sh-h .ib');await tab(a,'tools');await shot(a,'profil');
await tab(a,'friends');await a.waitForSelector('text=Noch keine Freunde');ok('neues Konto sieht die Freunde des alten nicht',await a.locator('text=bob').count()===0);
// Jedes Konto hat eigene Trainings, siehe auch daten.js
const v1=async(p,u)=>ls(p,'eisen.v1'+(u?':'+u:''));
await tab(a,'history');ok('neues Konto hat einen leeren Verlauf',await a.locator('.li[data-a=hOpen]').count()===0);
await tab(a,'plans');await a.click('[data-a=useTpl][data-v="0"]');await a.waitForTimeout(900);
ok('Plan nur im zweiten Konto, das andere teilt nichts Neues',(await v1(a,uc)).plans.length===1&&!(await v1(a,ua)).plans.length&&await slot()===s1&&(await plans()).every(p=>!p.id.includes(uc)));
await zu(a,'anna');ok('Wechsel ohne Passwort',await uid(a)===ua&&(await ls(a,'eisen.konten')).map(k=>k.ses.uid).join()===uc);
await tab(a,'history');ok('Verlauf des ersten Kontos wieder da',await a.locator('.li[data-a=hOpen]').count()===2);
await a.click('.li[data-a=hOpen]');await a.click('[data-a=hDel]');{const h=await a.locator('#askOk').boundingBox();await a.mouse.move(h.x+40,h.y+20);await a.mouse.down();await a.waitForTimeout(1300);await a.mouse.up()}
{let s=s1;for(let i=0;i<40&&(!s||s===s1);i++){await a.waitForTimeout(150);s=await slot()}ok('Änderung kommt bei Freunden an',s!==s1&&s.includes('|'))}
await tab(a,'friends');await a.waitForSelector('[data-a=frOpen]');ok('Freunde des ersten Kontos wieder da',/bob/.test(await a.textContent('main')));
// Offene Übertragung bleibt beim richtigen Konto
await a.evaluate(()=>localStorage.setItem('eisen.offen','1'));await zu(a,'chef');ok('offene Übertragung wandert nicht mit',await ls(a,'eisen.offen')===null&&(await ls(a,'eisen.konten'))[0].offen===1);
// Wechsel mitten im Laden, langsame Leitung
await zu(a,'anna');const vor=JSON.stringify(await plans());await a.route('**/documents**',async r=>{await new Promise(x=>setTimeout(x,700));r.continue().catch(()=>{})});
await tab(a,'friends');await a.waitForTimeout(900);await zu(a,'chef');await tab(a,'friends');await a.waitForSelector('text=Noch keine Freunde',{timeout:20000});await a.unroute('**/documents**');
ok('Wechsel mitten im Laden vermischt nichts',await a.locator('text=bob').count()===0&&JSON.stringify(await plans())===vor);
// Freigabe ausschalten und sofort wechseln
await zu(a,'anna');await frei(a);await a.route('**/documents:commit',async r=>{await new Promise(x=>setTimeout(x,900));r.continue().catch(()=>{})});await a.click('[data-a=shTog][data-v=train]');await zu(a,'chef');await a.unroute('**/documents:commit');
ok('gerade ausgeschaltete Freigabe ist beim Wechsel gespeichert',!(await plans()).some(p=>p.id.endsWith('_9')&&p.enc.includes('|')));await frei(a);ok('und das andere Konto gibt nichts frei',await a.locator('[aria-checked=true]').count()===0);
// Zweiter Tab, und während einer Anfrage von dort
const a2=await a.context().newPage();a2.setDefaultTimeout(9000);await a2.goto(B);await tab(a2,'friends');await a2.waitForSelector('text=Noch keine Freunde');await zu(a,'anna');await a2.waitForSelector('[data-a=frOpen]');ok('zweiter Tab wechselt mit',/bob/.test(await a2.textContent('main')));
await a2.route('**/token?key=*',async r=>{await new Promise(x=>setTimeout(x,2500));r.fulfill({status:400,contentType:'application/json',body:'{"error":{"message":"TOKEN_EXPIRED"}}'}).catch(()=>{})});
await a2.evaluate(()=>{const s=JSON.parse(localStorage.getItem('eisen.session'));s.exp=0;localStorage.setItem('eisen.session',JSON.stringify(s))});await tab(a2,'plans');await tab(a2,'friends');await a2.waitForTimeout(300);
await a.evaluate(()=>{const s=JSON.parse(localStorage.getItem('eisen.session'));s.exp=Date.now()+3e6;localStorage.setItem('eisen.session',JSON.stringify(s))});await zu(a,'chef');await a.waitForTimeout(3000);ok('Fehler des alten Kontos meldet das neue nicht ab',await uid(a)===uc);await a2.close();
// Abmelden betrifft nur das aktive Konto
await konto(a);await a.click('[data-a=acOut]');await a.waitForSelector('[data-a=koTo]');ok('nach dem Abmelden steht das andere zur Wahl',!await uid(a)&&/anna/.test(await a.textContent('main')));await shot(a,'abgemeldet');
await a.click('[data-a=koTo]');await a.waitForSelector('.hero:has-text("anna")');ok('ein Tipp genügt',await uid(a)===ua&&!(await ls(a,'eisen.konten')).length);
// Gelöschtes Konto
await tab(a,'tools');await a.click('main [data-a=sub][data-v=settings]');await a.click('main [data-a=koOpen]');await a.click('[data-a=koNeu]');await a.fill('#acMail','chef@test.de');await a.fill('#acPw',PW);await a.click('[type=submit]');await a.click('[data-a=suEnd]');await zu(a,'anna');
await adm('delete',{localId:uc});await a.evaluate(()=>{const k=JSON.parse(localStorage.getItem('eisen.konten'));k[0].ses.exp=0;localStorage.setItem('eisen.konten',JSON.stringify(k))});
await tab(a,'tools');await a.click('main [data-a=sub][data-v=settings]');await a.click('main [data-a=koOpen]');await a.click('.sheet [data-a=koTo]');await a.waitForFunction(()=>!localStorage.getItem('eisen.session'));await konto(a);await a.waitForSelector('#acMail');
ok('nicht mehr gültiges Konto: neu anmelden, Adresse steht da, anderes bleibt',await a.inputValue('#acMail')==='chef@test.de'&&(await ls(a,'eisen.konten')).map(k=>k.ses.uid).join()===ua);
// Vom Gerät nehmen
await a.click('[data-a=koWeg]');await a.click('#askOk');await a.waitForSelector('[data-a=koWeg]',{state:'detached'});ok('Konto vom Gerät abgemeldet, Trainings bleiben',!(await ls(a,'eisen.konten')).length&&(await v1(a,ua)).workouts.length===1);
ok('keine Fehler in der App',errs.length===0);if(errs.length)console.log(errs);await br.close();
})().catch(e=>{console.error(e.message.slice(0,500));process.exit(1)});
