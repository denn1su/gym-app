// Melden und Blockieren: Rechte am Mail-Skript und in den Zugriffsregeln, Ablauf in der App, auch mit einem Skript, das beides noch nicht kennt.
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
const tab=async(p,v)=>{await p.click(`[data-a=tab][data-v=${v}]`)},ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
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
const S=(what,o={})=>js(B+'script',{do:what,...o}),mails=()=>js(B+'mails'),text=(p,s='main')=>p.textContent(s);
const tok=async u=>(await js(A+'projects/demo-eisen/accounts:lookup',{localId:[u]},own),await (u===a.uid?a:b).evaluate(()=>JSON.parse(localStorage.getItem('eisen.session')).at));
const pair=()=>[a.uid,b.uid].sort().join('_'),fs=async()=>(await docs('friendships'))[0];
// Als angemeldeter Nutzer direkt an die Datenbank, an der App vorbei
const DN='projects/demo-eisen/databases/(default)/documents/friendships/';
const roh=async(t,w)=>(await fetch(N+':commit',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+t},body:JSON.stringify({writes:[w]})})).status;
const st=x=>({stringValue:x}),halte=async p=>{const k=await p.locator('#askOk').boundingBox();await p.mouse.move(k.x+20,k.y+20);await p.mouse.down();await p.waitForSelector('#askOk',{state:'detached'});await p.mouse.up()};
const freunde=async()=>{await tab(a,'friends');await a.fill('#frName','bob');await a.click('main [type=submit]');await a.waitForSelector('text=Wartet auf Antwort');await tab(b,'home');await b.reload();await tab(b,'friends');await b.click('[data-a=frAns][data-y="1"]');await b.waitForSelector('[data-a=chOpen]');await a.reload();await tab(a,'friends');await a.waitForSelector('[data-a=chOpen]')};
const ta=await tok(a.uid),tb=await tok(b.uid);

/* ---- Eine Nachricht melden ---- */
await sende(b,'Du <b>Idiot</b>');await sende(b,'Geheim: 4711');ok('Nachricht da',await bis(async()=>/4711/.test(await text(a))));
const m=t=>a.locator('#chL .bl',{hasText:t}).last();
await sende(a,'Lass das');await m('Lass das').click();ok('eigene Nachricht: kein Melden',!await a.locator('.sheet [data-a=mdAuf]').count());await a.click('.sh-h .ib');
await m('Idiot').click();await shot(a,'md-menue');await a.click('.sheet [data-a=mdAuf]');ok('ohne Grund gesperrt',await a.locator('#mdLos').isDisabled());
await a.click('[data-v=hass]');await a.fill('#mdTx','Schon <i>zweimal</i>');await shot(a,'md-formular');await a.click('#mdLos');await a.waitForSelector('text=Deine Meldung ist angekommen');await shot(a,'md-danke');
let R=await docs('reports');const F=R[0].fields;ok('genau diese eine Nachricht',R.length===1&&F.x.stringValue==='Du <b>Idiot</b>'&&!JSON.stringify(R).includes('4711')&&F.nf.stringValue==='anna'&&F.nt.stringValue==='bob'&&F.g.stringValue==='hass');
const mail=(await mails()).pop();ok('Mail ohne Inhalt',/bob wurde gemeldet/.test(mail.subject)&&!/Idiot|zweimal/.test(mail.body));
for(const[n,t]of[['Gemeldeter',tb],['Meldender',ta]])ok(n+' kommt nicht an die Meldung',(await fetch(N+'/reports/'+R[0].name.split('/').pop(),{headers:{authorization:'Bearer '+t}})).status===403&&(await S('reportDone',{token:t,id:R[0].name.split('/').pop()})).error==='not_allowed'&&(await S('adminList',{token:t})).error==='not_allowed');

/* ---- Rechte und Grenzen am Skript ---- */
const no=async(n,p,c)=>ok(n,(await p).error===c);
await no('Melden ohne Anmeldung',S('report',{to:b.uid,g:'hass'}),'not_signed_in');await no('Blockieren ohne Anmeldung',S('block',{to:b.uid}),'not_signed_in');
await no('sich selbst melden',S('report',{token:ta,to:a.uid,g:'hass'}),'not_allowed');await no('sich selbst blockieren',S('block',{token:ta,to:a.uid}),'not_allowed');
await no('Fremde ohne Kontakt melden',S('report',{token:ta,to:'fremd',g:'hass'}),'not_allowed');await no('unbekanntes Konto blockieren',S('block',{token:ta,to:'fremd'}),'gone');await no('Pfad als Kennung',S('block',{token:ta,to:'a/../b'}),'not_allowed');await no('unbekannter Grund',S('report',{token:ta,to:b.uid,g:'__proto__'}),'error');
const heisst=n=>fetch(N+'/public/'+b.uid+'?updateMask.fieldPaths=username',{method:'PATCH',headers:{'content-type':'application/json',...own},body:JSON.stringify({fields:{username:{stringValue:n}}})});
await heisst('bob.com');await S('report',{token:ta,to:b.uid,g:'spam',text:'x'.repeat(9999),x:{a:1},t:'nein'});R=await docs('reports');ok('Längen begrenzt, Unsinn fällt weg',R.some(d=>d.fields.text.stringValue.length===500&&d.fields.x.stringValue===''&&d.fields.t.stringValue==='0'));ok('Name mit Punkt wird in der Mail kein Link',/bob . com wurde gemeldet/.test((await mails()).pop().subject));await heisst('bob');
for(let i=0;i<8;i++)await S('report',{token:ta,to:b.uid,g:'spam'});await no('nach 10 Meldungen ist Schluss',S('report',{token:ta,to:b.uid,g:'spam'}),'TOO_MANY_ATTEMPTS_TRY_LATER');ok('Mails sind begrenzt',(await mails()).filter(x=>/gemeldet/.test(x.subject)).length<=5);

/* ---- Blockieren aus dem Chat ---- */
await a.click('.sheet [data-a=blJa]');await shot(a,'bl-frage');await halte(a);await a.waitForSelector('main [data-a=blAuf]');await shot(a,'bl-liste-freunde');
let f=await fs();ok('Skript hinterlässt eine abgelehnte Anfrage von Bob',f.name.endsWith(pair())&&f.fields.status.stringValue==='declined'&&f.fields.from.stringValue===b.uid&&f.fields.block.integerValue==='1');
ok('Chat bei beiden gelöscht',!(await docs('chats')).length&&!(await docs('plans')).length);
// Bob versucht es an der App vorbei
const sagt=async(n,w)=>ok('Regeln: Bob kann '+n,await roh(tb,w)===403);
await sagt('die Blockierung nicht löschen',{delete:DN+pair()});await sagt('nicht neu anfragen',{update:{name:DN+pair(),fields:{status:st('pending')}},updateMask:{fieldPaths:['status']}});await sagt('nicht selbst annehmen',{update:{name:DN+pair(),fields:{status:st('accepted')}},updateMask:{fieldPaths:['status']}});
await sagt('nicht schreiben',{update:{name:DN.replace('friendships','chats')+b.uid+'_'+a.uid,fields:{from:st(b.uid),to:st(a.uid),enc:st('x')}}});await sagt('den Vermerk nicht ändern',{update:{name:DN+pair(),fields:{block:{integerValue:'0'}}},updateMask:{fieldPaths:['block']}});
ok('zurück blockieren hebt es nicht auf',(await S('block',{token:tb,to:a.uid})).ok&&(await fs()).fields.from.stringValue===b.uid);await no('keine Mitteilung an Anna',S('pushFreund',{token:tb,to:a.uid}),'not_allowed');
await b.reload();await tab(b,'friends');await b.waitForSelector('#frName');await b.waitForSelector('text=Noch keine Freunde');ok('Bob sieht Anna nicht mehr und keinen Hinweis',!/anna|lockiert/i.test(await text(b)));
await b.fill('#frName','anna');await b.click('main [type=submit]');await b.waitForSelector('text=Wartet auf Antwort');ok('neue Anfrage sieht für Bob aus wie jede',(await fs()).fields.status.stringValue==='declined');await b.reload();await tab(b,'friends');await b.waitForSelector('text=Wartet auf Antwort');
await a.reload();await tab(a,'friends');await a.waitForSelector('main [data-a=blAuf]');ok('Anna sieht keine Anfrage',!await a.locator('[data-a=frAns]').count());
await a.fill('#frName','bob');await a.click('main [type=submit]');ok('Anna fragt nicht aus Versehen an',await a.waitForSelector('text=Du hast diese Person blockiert').then(()=>true));

/* ---- Aufheben ---- */
await a.click('main [data-a=blAuf]');await shot(a,'bl-fenster');await a.click('[data-a=blWeg]');await a.waitForSelector('main [data-a=blAuf]',{state:'detached'});ok('aufgehoben',!await fs());await freunde();ok('danach wieder befreundet',true);

/* ---- Älteres Mail-Skript ohne beides ---- */
let kann=false;await a.context().route('**/script',(r)=>{const d=r.request().postDataJSON?JSON.parse(r.request().postData()):{};return !kann&&['block','report'].includes(d.do)?r.fulfill({contentType:'application/json',body:'{"error":"error"}'}):r.fallback()});
await a.click('[data-a=chOpen]');await a.waitForSelector('#chL');for(const w of[320,390]){await a.setViewportSize({width:w,height:844});ok('Punkte im Chat frei, '+w+' px',await a.evaluate(()=>{const k=document.querySelector('.chk .mehr').getBoundingClientRect(),p=document.querySelector('.pb').getBoundingClientRect(),n=document.querySelector('.chk .row').getBoundingClientRect();return k.right<=p.left&&n.right<=k.left+1&&document.documentElement.scrollWidth<=innerWidth}))}await shot(a,'kopf');await a.click('[data-a=frMehr]');await shot(a,'md-person');await a.click('.sheet [data-a=mdAuf]');await a.click('[data-v=spam]');await a.click('#mdLos');ok('Melden: Weg über E-Mail',/^mailto:[^?]+\?subject=Eisento%3A%20Meldung&body=Gemeldet/.test(await a.getAttribute('.sheet a.btn','href')));await a.click('.sh-h .ib');
await a.click('[data-a=frMehr]');await a.click('.sheet [data-a=blJa]');await halte(a);await a.waitForSelector('main [data-a=blAuf]');ok('Blockieren: Freundschaft weg',!await fs());
await b.reload();await tab(b,'friends');await b.fill('#frName','anna');await b.click('main [type=submit]');await b.waitForSelector('text=Wartet auf Antwort');
await a.reload();await tab(a,'friends');await a.waitForSelector('main [data-a=blAuf]');ok('neue Anfrage wird von selbst abgelehnt und nicht gezeigt',await bis(async()=>(await fs()).fields.status.stringValue==='declined')&&!await a.locator('[data-a=frAns]').count());ok('Bob kann nicht noch einmal',await roh(tb,{delete:DN+pair()})===403);
kann=true;await a.reload();await tab(a,'friends');ok('sobald das Skript es kann, holt die App es nach',await bis(async()=>{const x=await fs();return x&&x.fields.block&&!((await ls(a,'eisen.blockiert'))||{})[a.uid]?.length}));

/* ---- Admin ---- */
await js(A+'projects/demo-eisen/accounts:update',{localId:a.uid,customAttributes:'{"approved":true,"admin":true}'},own);await js(A+'projects/demo-eisen/accounts:update',{localId:b.uid,customAttributes:'{"approved":true,"admin":true}'},own);
ok('gemeldeter Admin sieht Meldungen über sich nicht',!(await S('adminList',{token:tb})).reports.length&&(await S('adminList',{token:ta})).reports.length===10);await no('und kann sie nicht löschen',S('reportDone',{token:tb,id:(await S('adminList',{token:ta})).reports[0].id}),'not_allowed');
await a.click('.pb');await a.evaluate(()=>EISEN.go('settings'));await bis(async()=>await a.locator('main [data-a=sub][data-v=admin]').count());await a.click('main [data-a=sub][data-v=admin]');await a.waitForSelector('[data-a=mdFertig]');await a.locator('.card',{hasText:'Idiot'}).scrollIntoViewIfNeeded();ok('Admin sieht die Meldung, HTML bleibt Text',await a.locator('.card',{hasText:'Du <b>Idiot</b>'}).count()===1&&!await a.locator('.card b b,.card i').count());await shot(a,'ad-meldung');
await a.locator('.card',{hasText:'Idiot'}).locator('[data-a=mdFertig]').click();await a.click('#askOk');await a.waitForFunction(()=>!/Idiot/.test(document.querySelector('main').textContent)&&document.querySelector('[data-a=mdFertig]'));ok('erledigt heißt gelöscht',(await docs('reports')).length===9);
await fetch(B+'skip?s='+91*86400);await fetch(B+'cleanup');ok('nach 90 Tagen gelöscht',!(await docs('reports')).length);
ok('keine Fehler',!errs.length);if(errs.length)console.log(errs);await br.close()})().catch(e=>{console.error(e.stack.slice(0,900));process.exit(1)});
