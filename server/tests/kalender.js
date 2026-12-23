// Geplante Trainings ohne Konto. Braucht einen Server für docs/: python3 -m http.server 8098 -d docs
const {chromium,devices}=require('playwright'),fs=require('fs');const B='http://localhost:8098/';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
(async()=>{const br=await chromium.launch(),errs=[];
const mk=async o=>{const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block',timezoneId:'Europe/Berlin',locale:'de-DE',...o}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:new Date('2026-12-23T12:00:00+01:00')});await p.goto(B);return p};
const shot=async(p,n)=>{if(process.env.SHOTS){await p.clock.runFor(3000);await p.waitForTimeout(400);await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})}};
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('eisen.v1')));
const p=await mk();
// Alte Daten ohne "planned" müssen weiter laden
await p.evaluate(()=>{localStorage.setItem('eisen.v1',JSON.stringify({v:1,updatedAt:1,exercises:[],plans:[],workouts:[],body:[],settings:{}}))});await p.reload();
await p.click('[data-a=useTpl][data-v="0"]');await p.click('[data-a=tab][data-v=home]');ok('Start: nichts geplant, kein Vorschlag',/Nichts\s+geplant/.test(await p.textContent('.hero'))&&await p.locator('main [data-a=tpNew]').count()===1&&await p.locator('.sl').count()===0);await shot(p,'start-leer');await p.click('[data-a=chooseDay]');await shot(p,'start-wahl');ok('sofort trainieren möglich',await p.locator('.sheet [data-a=startDay]').count()===3&&await p.locator('.sheet [data-a=startFree]').count()===1);await p.click('.sh-h .ib');await p.click('[data-a=tab][data-v=history]');
ok('vergangener Tag nicht planbar',await p.locator('.cal .cell').nth(21).evaluate(e=>e.tagName)==='DIV');
await p.click('[data-a=tpDay][aria-label^="26."]');await shot(p,'planen');
await p.click('#tpW .chip:nth-child(2)');await p.fill('#tpT','18:30');await p.selectOption('#tpM','75');await p.click('#tpOk');await shot(p,'termin');
let x=(await S(p)).planned[0];ok('gespeichert',x.t===Date.parse('2026-12-26T18:30+01:00')&&x.min===75&&!!x.dayId);
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=tpFile]')]);const ics=fs.readFileSync(await dl.path(),'utf8');
ok('Kalenderdatei',ics.includes('\r\nDTSTART:20261226T173000Z\r\nDTEND:20261226T184500Z\r\n')&&ics.includes('SUMMARY:🏋️ Gym: '+x.name)&&/DESCRIPTION:Pull\\n/.test(ics)&&ics.split('\r\n').every(l=>Buffer.byteLength(l)<=75)&&ics.endsWith('END:VCALENDAR\r\n'));
await p.context().route('https://calendar.google.com/**',r=>r.fulfill({body:'ok'}));
const [g]=await Promise.all([p.context().waitForEvent('page'),p.click('[data-a=tpGoogle]')]);await g.waitForLoadState();const u=new URL(g.url()).searchParams;ok('Google-Link',u.get('dates')==='20261226T173000Z/20261226T184500Z'&&u.get('text')==='🏋️ Gym: '+x.name&&/^Pull\n/.test(u.get('details')));await g.close();
await p.click('.sheet [data-a=tpNew]');await p.fill('#tpD','2026-12-20');await p.click('#tpOk');ok('Vergangenheit abgelehnt',await p.locator('#tpOk').count()===1);
await p.fill('#tpD','2027-01-05');await p.click('#tpOk');x=(await S(p)).planned;ok('geändert statt doppelt',x.length===1&&x[0].rev===1&&/Geändert/.test(await p.textContent('.sheet')));await p.click('.sh-h .ib');
await p.click('[data-a=mon][data-v="1"]');ok('nächster Monat',/Januar/.test(await p.textContent('h1'))&&await p.locator('.cell.tp').count()===1);await shot(p,'januar');
await p.click('.cell.tp');await p.click('[data-a=tpDel]');const h=await p.locator('#askOk').boundingBox();await p.mouse.move(h.x+50,h.y+20);await p.mouse.down();await p.clock.runFor(1200);await p.mouse.up();ok('gelöscht',(await S(p)).planned.length===0);
// Heute geplant: Startseite zeigt genau dieses Training
await p.click('[data-a=mon][data-v="-1"]');await p.click('[data-a=tpDay][aria-label^="23."]');await p.click('#tpW .chip:nth-child(3)');await p.click('#tpOk');await p.click('.sh-h .ib');
await p.click('[data-a=tpDay][aria-label^="26."]');await p.click('#tpOk');await p.click('.sh-h .ib');await shot(p,'verlauf');
await p.click('[data-a=tab][data-v=home]');const pl=(await S(p)).planned[0];ok('Startseite',/Heute um 18:00 Uhr/.test(await p.textContent('.hero'))&&await p.getAttribute('.sl','data-d')===pl.dayId);await shot(p,'start');
{await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('eisen.v1'));s.updatedAt+=1e6;s.planned=[{...s.planned[1]},{id:'fr',t:Date.now()+2*864e5,min:45,name:'Schwimmen',planId:null,dayId:null,mit:['bob'],c:2,auto:0}];localStorage.setItem('eisen.v1',JSON.stringify(s));window.__alt=localStorage.setItem;Storage.prototype.setItem=()=>{}});await p.reload();
ok('Start: nächster Termin statt Tag',/Nächstes Training/.test(await p.textContent('.hero'))&&/Schwimmen/.test(await p.textContent('.hero'))&&/25\.12/.test(await p.textContent('.hero'))&&await p.locator('.sl').count()===0);await shot(p,'start-spaeter')}
await p.setViewportSize({width:320,height:640});await p.click('[data-a=tab][data-v=history]');ok('320 px ohne Überlauf',await p.evaluate(()=>document.documentElement.scrollWidth<=320));await p.click('[data-a=tpNew]');await shot(p,'planen-320');ok('320 px Formular',await p.evaluate(()=>{const s=document.querySelector('.sheet');return s.scrollWidth<=s.clientWidth}));
// Eigener Plan mit „Tag 1“: der Eintrag heißt wie der Plan
{const q=await mk();await q.click('[data-a=useTpl][data-v="0"]');await q.evaluate(()=>{const s=JSON.parse(localStorage.getItem('eisen.v1'));s.updatedAt=Date.now()+1e6;s.plans.push({id:'w',name:'Winterplan',days:[{id:'w1',name:'Tag 1',items:[{id:'i',exId:'bank',sets:4,repMin:6,repMax:8,rest:90}]},{id:'w2',name:'Tag 2',items:[]},{id:'w3',name:'Rücken',items:[]}]});s.planned=[{id:'alt',t:Date.now()+3*864e5,min:60,name:'Tag 1',planId:'w',dayId:'w1',mit:[]}];localStorage.setItem('eisen.v1',JSON.stringify(s));localStorage.setItem=()=>{}});await q.reload();
await q.click('[data-a=tab][data-v=history]');ok('alter Eintrag „Tag 1“ heißt jetzt „Brust“',/Brust/.test(await q.textContent('.tpc')));
await q.click('[data-a=tpDay][aria-label^="23."]');await q.selectOption('#tpP','w');ok('„Tag 1“ wird „Brust“',await q.inputValue('#tpN')==='Brust');await q.click('#tpW .chip:nth-child(3)');ok('Tag „Rücken“ bleibt',await q.inputValue('#tpN')==='Rücken');await q.click('#tpW .chip:nth-child(2)');ok('leerer Tag heißt wie der Plan',await q.inputValue('#tpN')==='Winterplan');await q.click('#tpW .chip:nth-child(1)');await q.click('#tpF [data-i="4"]');await shot(q,'plan-wahl');
await q.fill('#tpN','Brust <b>x</b>');await q.click('#tpW .chip:nth-child(2)');ok('eigener Name bleibt',await q.inputValue('#tpN')==='Brust <b>x</b>');await q.selectOption('#tpP','');ok('ohne Plan',await q.inputValue('#tpN')==='Freies Training'&&!await q.isVisible('#tpW'));
await q.selectOption('#tpP','w');await q.click('#tpW .chip:first-child');await q.click('#tpOk');await shot(q,'eintrag');const y=(await S(q)).planned[1];ok('Farbe und Plan gespeichert',y.c===4&&y.dayId==='w1'&&y.name==='Brust');await q.click('.sh-h .ib');await shot(q,'farben');
await q.click('[data-a=tpOpen]');await q.click('.sheet [data-a=startDay]');ok('gestartetes Training heißt wie geplant',(await S(q)).current.name==='Brust')}
// iPhone: Apple zuerst, Datei wird direkt geöffnet
const {defaultBrowserType,...ip}=devices['iPhone 14'];const i=await mk(ip);await i.click('[data-a=useTpl][data-v="0"]');await i.click('[data-a=tab][data-v=history]');await i.click('[data-a=tpNew]');await i.click('#tpOk');ok('iPhone: Apple Kalender',/Apple Kalender/.test(await i.textContent('.sheet .menu')));
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.message.slice(0,500));process.exit(1)});
