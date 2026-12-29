// Eigene Daten als Karte im Chat: Auswahl, Vorschau, Senden, Löschen, Prüfung fremder Karten.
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
const tab=async(p,v)=>{if(v==='tools')await p.click('.tabs .mitte');await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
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
const text=(p,s='#chL')=>p.textContent(s);
const plus=async p=>{await p.click('[data-a=chAdd]');await p.click('[data-a=daAuf]');await p.waitForSelector('.sheet h2,.sheet p')},w=(p,k)=>p.click(`[data-a=daWahl][data-v=${k}]`),karte=p=>p.locator('#chL .bl.kt').last();
const taste=async()=>(await a.locator('#daW .chip.on').allTextContents()).join();

/* ---- Nichts eingetragen ---- */
await plus(b);ok('ohne Daten: Hinweis statt Karte',/noch nichts eingetragen/.test(await text(b,'.sheet'))&&!await b.locator('[data-a=daSend]').count());await zu(b);

/* ---- Auswahl ---- */
await a.evaluate(()=>{
  const k='eisen.v1',s=JSON.parse(localStorage.getItem(k)),d=new Date(),vor=new Date(d.getFullYear(),d.getMonth()-1,12,12).getTime(),t=Date.now();
  s.me={...s.me,bday:'1990-03-04',sex:'m',h:181};s.body=[{t:vor,w:82},{t,w:83.4}];
  s.meas=[{t:vor,arm:37.5,waist:86,neck:39,chest:101},{t,arm:38.2,waist:84,neck:39,chest:102.5}];
  s.workouts=[{id:'w1aaaaaa',planId:null,dayId:null,name:'Geheimtag',planName:'',start:t-36e5,end:t-6e5,entries:[{exId:s.workouts?.[0]?.entries?.[0]?.exId||'bank',sets:[{type:'N',w:100,r:5,done:true}]}],prs:[{exId:'bank',kind:'Gewicht',txt:'100 kg'}]}];
  localStorage.setItem(k,JSON.stringify(s));
});
await a.reload();await chat(a);await plus(a);
ok('nur Erfolge vorausgewählt',await taste()==='Erfolge');ok('Vorschau zeigt keine Körperdaten',!/83,4|38,2/.test(await text(a,'#daW .vor')));await shot(a,'da-start');
await w(a,'e');ok('nichts gewählt: Senden gesperrt',await a.locator('#daLos').isDisabled());
await w(a,'arm');await w(a,'kg');await w(a,'fat');let v=await text(a,'#daW .vor');ok('Vorschau folgt der Auswahl',/38,2 cm/.test(v)&&/83,4 kg/.test(v)&&/geschätzt/.test(v)&&!/84 cm/.test(v)&&!/seit/.test(v));
await w(a,'diff');v=await text(a,'#daW .vor');ok('Veränderung zum früheren Monat',/\+1,4 kg seit/.test(v)&&/\+0,7 cm seit/.test(v)&&/−[\d,]+ Punkte seit/.test(v));await shot(a,'da-wahl');
raus.length=0;await a.click('[data-a=daSend]');await a.waitForSelector('#bd',{state:'detached'});
ok('Karte kommt an',await bis(async()=>/83,4 kg/.test(await karte(b).textContent().catch(()=>''))));
v=await karte(b).textContent();ok('nur das Gewählte',/anna/.test(v)&&/38,2 cm/.test(v)&&!/84 cm|181|Trainings|102,5/.test(v));await shot(b,'da-karte');
ok('Freigaben unverändert',!(await docs('plans')).length);

/* ---- Alles ---- */
await plus(a);await w(a,'alle');await shot(a,'da-alles');v=await text(a,'#daW .vor');ok('alles gewählt',/181 cm/.test(v)&&/84 cm/.test(v)&&/100 kg/.test(v));ok('Geburtstag, Geschlecht, Trainingsname nie dabei',!/1990|Männlich|Geheimtag/.test(v));
await a.click('[data-a=daSend]');ok('lange Karte gekürzt',await bis(async()=>/weitere ansehen/.test(await karte(b).textContent().catch(()=>''))));
await karte(b).click();ok('Tippen zeigt alles',/181 cm/.test(await text(b,'.sheet')));await shot(b,'da-ganz');await b.click('.emo [data-e="🔥"]');ok('Reaktion darauf',await bis(async()=>await a.locator('.rk').count()===1));
await karte(b).click();await b.click('[data-a=chAntw]');await sende(b,'Stark!');ok('Zitat ohne Werte',/Karte mit Daten/.test(await b.locator('.zi').last().textContent()));
ok('nur verschlüsselt hinaus',!raus.some(x=>/daten|83[.,]4|38[.,]2|bank/i.test(x)));
ok('Mitteilung ohne Werte',await a.evaluate(()=>{const s=[...document.scripts].map(x=>x.textContent).join('');return /daten: \(\) => 'Hat dir eine Karte mit Daten geschickt\.'/.test(s)}));

/* ---- Prüfung fremder Karten ---- */
const lese=o=>a.evaluate(o=>EISEN.readDaten(o),o);
ok('Unsinn wird verworfen',await lese(null)===null&&await lese('x')===null&&await lese({k:[['kg','<b>1</b>'],['kg',1e9],['sex',1],['__proto__',5],7]})===null);
const f1=await lese({x:1,bday:'1990',e:[1e99,-5,'7',[['<img src=x onerror=1>'.repeat(9),{}],3]],w:'x',k:[['arm',40,9e15,'ja',5,9e15],['arm',41]]});
ok('nur bekannte Angaben in Grenzen',JSON.stringify(Object.keys(f1).sort())==='["e","k"]'&&f1.e[0]<=1e5&&f1.e[1]===0&&f1.e[3][0][0].length<=60&&JSON.stringify(f1.k)==='[["arm",40,null,0]]');

/* ---- Löschen, offline, schmal ---- */
await karte(a).click();await a.click('[data-a=chDel]');await a.waitForSelector('#bd',{state:'detached'});ok('für beide gelöscht',await bis(async()=>await b.locator('#chL .bl.kt').count()===1));
await plus(a);await a.context().setOffline(true);await a.click('[data-a=daSend]');ok('offline: Karte bleibt nicht stehen',await bis(async()=>await a.locator('#chL .bl.kt').count()===1));await a.context().setOffline(false);
await a.setViewportSize({width:320,height:640});await plus(a);await w(a,'alle');ok('320 px ohne Überlauf',await a.evaluate(()=>document.documentElement.scrollWidth<=320&&document.querySelector('#daW').scrollWidth<=320));await zu(a);
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
