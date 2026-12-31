// Dauereinträge im Kalender. Aufruf wie kalender.js.
const {chromium}=require('./pw'),fs=require('fs');const B=process.env.APP||'http://localhost:8098/';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
(async()=>{const br=await chromium.launch(),errs=[];
const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block',timezoneId:'Europe/Berlin',locale:'de-DE'}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-23T12:00:00+01:00')});await p.goto(B);
const S=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('eisen.v1'))),setz=async f=>{await p.evaluate(f);await p.reload();await p.click('[data-a=tab][data-v=history]')};
const shot=async n=>{if(process.env.SHOTS){await p.clock.runFor(3000);await p.waitForTimeout(300);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const T=l=>l.map(x=>new Date(x.t).toLocaleString('sv',{timeZone:'Europe/Berlin'}).slice(0,16)).sort(),zu=()=>p.click('.sh-h .ib'),tag=n=>p.click(`.cal [data-a=tpDay][aria-label^="${n}."]`),mon=n=>p.click(`[data-a=mon][data-v="${n}"]`);
await p.click('[data-a=useTpl][data-v="0"]');await p.click('[data-a=tab][data-v=history]');
await tag(28);ok('Vorgabe: ohne Wiederholung',await p.inputValue('#tpR')==='0'&&!await p.isVisible('#tpE')&&!await p.isVisible('#tpEd'));
await p.fill('#tpT','18:30');await p.selectOption('#tpR','1');ok('Ende wählbar',await p.isVisible('#tpE')&&!await p.isVisible('#tpEd'));await shot('neu');await p.click('#tpOk');await shot('termin');
ok('Fenster nennt den Dauereintrag',/Dauereintrag, jede Woche/.test(await p.textContent('.sheet')));await zu();
let s=await S(),l=T(s.planned);ok('jede Woche bis Ende des Kalenders',l.length===53&&l[0]==='2026-12-28 18:30'&&l[1]==='2027-01-04 18:30'&&l[52]==='2027-12-27 18:30');
ok('Uhrzeit bleibt nach der Zeitumstellung',l.every(x=>x.endsWith('18:30')));ok('Kennungen einmalig und kurz',new Set(s.planned.map(x=>x.id)).size===53&&s.planned.every(x=>x.id.length<=20));
await mon(1);ok('Januar: jeden Montag',await p.locator('.cell.tp').count()===4&&/jede Woche/.test(await p.textContent('.tpc')));await shot('januar');
// Privater Kalender: ein Eintrag mit Wiederholung in Ortszeit
await tag(4);let[dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=tpFile]')]);let ics=fs.readFileSync(await dl.path(),'utf8');ok('Kalenderdatei mit Wiederholung',ics.includes('\r\nDTSTART:20270104T183000\r\n')&&ics.includes('\r\nRRULE:FREQ=WEEKLY;INTERVAL=1\r\n')&&!ics.includes('EXDATE'));
await c.route('https://calendar.google.com/**',r=>r.fulfill({body:'ok'}));const[g]=await Promise.all([c.waitForEvent('page'),p.click('[data-a=tpGoogle]')]);await g.waitForLoadState();{const u=new URL(g.url()).searchParams;ok('Google-Link mit Wiederholung',u.get('recur')==='RRULE:FREQ=WEEKLY;INTERVAL=1'&&u.get('ctz')==='Europe/Berlin'&&/^20270104T183000\//.test(u.get('dates')))}await g.close();
// Nur eins löschen, zurückholen, wieder löschen
await p.click('[data-a=tpDel]');await shot('loeschen');await p.click('#sdE');ok('nur eins gelöscht',(await S()).planned.length===52&&await p.locator('.cell.tp').count()===3);
await p.click('.toast button');ok('Rückgängig',(await S()).planned.length===53&&(await S()).serien[0].aus.length===0);
await tag(4);await p.click('[data-a=tpDel]');await p.click('#sdE');await p.reload();await p.click('[data-a=tab][data-v=history]');await p.click('[data-a=tpDay][aria-label^="28."]');await zu();await mon(1);ok('bleibt nach dem Neuladen gelöscht',await p.locator('.cell.tp').count()===3);
// Nur eins ändern
await tag(11);await p.click('.sheet [data-a=tpNew]');ok('Ändern: erst nur dieses',!await p.isVisible('#tpR'));await p.fill('#tpD','2027-01-12');await p.click('#tpOk');await zu();
l=T((await S()).planned);ok('nur eins verschoben',l.includes('2027-01-12 18:30')&&!l.includes('2027-01-11 18:30')&&l.includes('2027-01-18 18:30')&&l.length===52);
await p.reload();ok('verschoben bleibt',JSON.stringify(T((await S()).planned))===JSON.stringify(l));await p.click('[data-a=tab][data-v=history]');
await tag(28);[dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=tpFile]')]);ics=fs.readFileSync(await dl.path(),'utf8');ok('Kalenderdatei ohne gelöschte und verschobene',ics.includes('EXDATE:20270104T183000\r\n')&&ics.includes('EXDATE:20270111T183000\r\n'));await zu();
// Ab hier alle: Uhrzeit und Ende
await mon(1);await tag(18);await p.click('.sheet [data-a=tpNew]');await p.click('#tpG [data-i="1"]');await p.fill('#tpT','07:00');await p.selectOption('#tpE','1');ok('Ende vorgeschlagen',await p.inputValue('#tpEd')==='2027-04-12');await shot('ab-hier');
await p.fill('#tpEd','2027-01-01');await p.click('#tpOk');ok('Ende vor dem Anfang abgelehnt',await p.locator('#tpOk').count()===1);await p.fill('#tpEd','2027-03-01');await p.click('#tpOk');ok('Ende steht da',/bis 1\. März 2027/.test(await p.textContent('.sheet')));await zu();
l=T((await S()).planned);ok('frühere bleiben, spätere geändert, Ende gilt',l.join()==='2026-12-28 18:30,2027-01-12 18:30,'+['01-18','01-25','02-01','02-08','02-15','02-22','03-01'].map(x=>`2027-${x} 07:00`).join());
// Anderer Abstand
await mon(1);await tag(8);await p.click('.sheet [data-a=tpNew]');await p.click('#tpG [data-i="1"]');await p.selectOption('#tpR','2');await p.fill('#tpEd','2027-04-05');await p.click('#tpOk');await zu();
l=T((await S()).planned);ok('ab hier alle 2 Wochen',l.slice(-7).join()==='2027-01-25 07:00,2027-02-01 07:00,2027-02-08 07:00,2027-02-22 07:00,2027-03-08 07:00,2027-03-22 07:00,2027-04-05 07:00'&&l.length===10);
// Ab einem Tag löschen
await tag(8);await p.click('[data-a=tpDel]');await p.fill('#sdT','2027-03-10');await p.click('#sdA');l=T((await S()).planned);ok('ab dem Tag gelöscht, frühere bleiben',l.length===8&&l[7]==='2027-03-08 07:00');
await p.click('.toast button');ok('Rückgängig holt alle zurück',(await S()).planned.length===10);await tag(8);await p.click('[data-a=tpDel]');await p.click('#sdA');await p.reload();l=T((await S()).planned);ok('ab dem angetippten Termin gelöscht',l.length===5&&l[4]==='2027-02-01 07:00');
ok('Regeln ohne Termine verschwinden',await p.evaluate(()=>window.EISEN.daten.lese(JSON.parse(localStorage.getItem('eisen.v1'))).serien.length)===1);
// Zwei Geräte: Hier hat sich nichts geändert, dort wurde beendet. Verabredete bleiben beim Ändern stehen.
const R=await p.evaluate(()=>{const D=window.EISEN.daten,z=Date.now()+5*864e5,neu=()=>({v:1,updatedAt:1,settings:{setMin:5},plans:[],workouts:[],exercises:[],planned:[],serien:[{id:'r',wo:1,n:0,t:z,bis:'',aus:[],name:'Lauf',min:60}]});
const a=D.lese(neu()),b=D.lese(neu()),e=D.lese({...neu(),serien:[{...neu().serien[0],bis:'2027-01-20'}],planned:JSON.parse(JSON.stringify(a.planned))});
const boese=D.lese({...neu(),serien:[{...neu().serien[0],id:'"><img src=x>',name:'<b>x</b>',aus:['x',1],wo:1},{...neu().serien[0],wo:0},{...neu().serien[0],t:1e300},{...neu().serien[0],n:-1},null,7]});
const mit=D.lese({...neu(),planned:[{id:'x',s:'r',n:1,t:z+9*864e5,min:60,name:'Lauf',mit:['bob']}]}).planned;return{gleich:JSON.stringify(a)===JSON.stringify(b),n:a.planned.length,e:e.planned.length,boese:[boese.serien.length,boese.serien[0].id,boese.serien[0].aus.join()],mit:mit.filter(x=>x.n===1).map(x=>x.id+(x.t-z)/864e5).join(),oft:JSON.stringify(D.lese(JSON.parse(JSON.stringify(a))).planned)===JSON.stringify(a.planned)}});
ok('überall dieselben Termine, zweimal rechnen ändert nichts',R.gleich&&R.oft&&R.n===53);ok('dort beendet: hier auch',R.e===4);ok('manipulierte Regeln fallen weg',R.boese[0]===1&&!/[<>"]/.test(R.boese[1])&&R.boese[2]==='1');ok('Verabredetes bleibt unverändert',R.mit==='x9');
{const X=await p.evaluate(()=>{const D=window.EISEN.daten,k=x=>JSON.parse(JSON.stringify(x)),S0=JSON.parse(D.text()),B=D.verzeichnis(),R=k(S0),r=R.serien[0];r.bis='2027-01-26';R.planned=R.planned.filter(x=>x.t<Date.parse('2027-01-27'));D.abgleich(D.lese(R),B);const n=JSON.parse(D.text());return[S0.planned.length,n.planned.length,n.serien[0].bis]});ok('Abgleich übernimmt das Ende vom anderen Gerät',X.join()==='5,4,2027-01-26')}
// Alter Termin wird Dauereintrag, schmales Handy
await setz(()=>{const s=JSON.parse(localStorage.getItem('eisen.v1'));s.updatedAt+=1e6;s.serien=[];s.planned=[{id:'alt',t:Date.parse('2026-12-30T18:00+01:00'),min:60,name:'Schwimmen',planId:null,dayId:null,mit:[],c:2,auto:0}];localStorage.setItem("eisen.v1",JSON.stringify(s));Storage.prototype.setItem=()=>{}});
await p.setViewportSize({width:320,height:640});await tag(30);await p.click('.sheet [data-a=tpNew]');await p.selectOption('#tpR','4');await p.selectOption('#tpE','1');ok('320 px ohne Überlauf',await p.evaluate(()=>{const s=document.querySelector('.sheet');return s.scrollWidth<=s.clientWidth}));await p.locator('#tpEd').scrollIntoViewIfNeeded();await shot('320');await p.fill('#tpEd','2027-02-24');await p.click('#tpOk');s=await S();ok('aus einem Training wird ein Dauereintrag',T(s.planned).join()==='2026-12-30 18:00,2027-01-27 18:00,2027-02-24 18:00'&&s.planned.some(x=>x.id==='alt')&&s.planned.every(x=>x.name==='Schwimmen'&&x.c===2));
await p.click('.sheet [data-a=tpNew]');await p.click('#tpG [data-i="1"]');await p.selectOption('#tpR','0');await p.click('#tpOk');s=await S();ok('„Nie“ macht daraus wieder eins',s.planned.length===1&&s.serien.length===0&&!s.planned[0].s);
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.message.slice(0,600));process.exit(1)});
