// Direkte Anfragen an das Mail-Skript, an der App vorbei. Braucht Emulator und server.js, beide frisch gestartet.
const B='http://localhost:8099/',A='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/',N='http://127.0.0.1:8085/v1/projects/demo-eisen/databases/(default)/documents';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const js=async(u,b,h={})=>(await fetch(u,b===undefined?{headers:h}:{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)})).json();
const S=(what,o={})=>js(B+'script',{do:what,...o}),mails=()=>js(B+'mails'),skip=s=>fetch(B+'skip?s='+s),own={authorization:'Bearer owner'};
const neu=m=>js(A+'accounts:signUp?key=k',{email:m,password:'x'.repeat(12),returnSecureToken:true});
const konto=async uid=>((await js(A+'projects/demo-eisen/accounts:lookup',{localId:[uid]},own)).users||[])[0];
const last=async to=>(await mails()).filter(m=>m.to===to).pop(),code=m=>/Code: (\d+)/.exec(m.body)[1],falsch=c=>c.replace(/^./,x=>(+x+1)%10);
(async()=>{
ok('Token ohne passende Angaben: abgelehnt',(await S('state',{token:'a.b.c'})).error==='not_signed_in'&&(await S('state')).error==='not_signed_in');
// Code gehört zur Adresse
const a=await neu('a@test.de');await S('sendCode',{token:a.idToken});const ca=code(await last('a@test.de'));ok('Bestätigungscode hat 6 Stellen',ca.length===6);
await js(A+'projects/demo-eisen/accounts:update',{localId:a.localId,email:'fremd@test.de'},own);
ok('Code gilt nicht für eine andere Adresse',(await S('checkCode',{token:a.idToken,code:ca})).error==='otp_expired'&&!(await konto(a.localId)).emailVerified);
// Laufzeit verlängert sich nicht durch Fehlversuche
const b=await neu('b@test.de');await S('sendCode',{token:b.idToken});const cb=code(await last('b@test.de'));await skip(400);await S('checkCode',{token:b.idToken,code:falsch(cb)});await skip(300);
ok('nach 10 Minuten abgelaufen, trotz Fehlversuch',(await S('checkCode',{token:b.idToken,code:cb})).error==='otp_expired');
await S('sendCode',{token:b.idToken});const cb2=code(await last('b@test.de'));for(let i=0;i<5;i++)await S('checkCode',{token:b.idToken,code:falsch(cb2)});ok('nach 5 Fehlversuchen verbraucht',(await S('checkCode',{token:b.idToken,code:cb2})).error==='otp_expired');
// Neues Passwort: Fremde können den Code nicht verbrauchen, fremde Anmeldungen enden
await skip(70);const n0=(await mails()).length;const r1=await S('sendReset',{email:'b@test.de',id:'meins'}),r2=await S('sendReset',{email:'gibtsnicht@test.de',id:'x'}),r3=await S('sendReset',{email:'b@test.de',id:'meins'});
ok('gleiche Antwort mit und ohne Konto',JSON.stringify(r1)===JSON.stringify(r2)&&JSON.stringify(r1)===JSON.stringify(r3)&&(await mails()).length===n0+1);
const cr=code(await last('b@test.de'));ok('Passwort-Code hat 8 Stellen',cr.length===8);for(let i=0;i<8;i++)await S('checkReset',{email:'b@test.de',id:'fremd'+i%2,code:falsch(cr)});
const g=await S('checkReset',{email:'b@test.de',id:'meins',code:cr});ok('Fremde verbrauchen den Code nicht',!!g.oob);
ok('altes Passwort sofort ungültig',!!(await js(A+'accounts:signInWithPassword?key=k',{email:'b@test.de',password:'x'.repeat(12),returnSecureToken:true})).error);
const rp=await js(A+'accounts:resetPassword?key=k',{oobCode:g.oob,newPassword:'neu-neu-neu'});const nb=await js(A+'accounts:signInWithPassword?key=k',{email:'b@test.de',password:'neu-neu-neu',returnSecureToken:true});ok('neues Passwort geht',!rp.error&&!!nb.idToken);
// Zulassen: nur mit bestätigter E-Mail, dann sofort und ohne Mail an den Betreiber
const frei=async uid=>/"approved":true/.test((await konto(uid)).customAttributes||''),setz=(uid,o)=>js(A+'projects/demo-eisen/accounts:update',{localId:uid,...o},own),prop=o=>js(B+'prop',o);
const c1=await neu('c1@test.de');ok('ohne bestätigte E-Mail kein Zugang',(await S('state',{token:c1.idToken})).approved===false&&!await frei(c1.localId));
{const vor=(await mails()).length;const r=await S('state',{token:nb.idToken});ok('mit bestätigter E-Mail sofort zugelassen, ohne Mail',r.approved===true&&await frei(b.localId)&&(await mails()).length===vor)}
ok('nur zugelassen, nicht Admin',(await konto(b.localId)).customAttributes==='{"approved":true}');
for(const w of['request','adminDecide','decide','zulassen_','constructor'])ok(w+' gibt es von außen nicht',(await S(w,{token:c1.idToken,uid:c1.localId,yes:true})).error==='error');
ok('alter Freigabe-Link tut nichts',/Hier ist nichts zu tun/.test(await(await fetch(B+'script?a='+'0'.repeat(64))).text())&&!await frei(c1.localId));
// Grenzen für neue Konten
{const an=async m=>{const x=await neu(m);await setz(x.localId,{emailVerified:true});return{r:await S('state',{token:x.idToken}),id:x.localId,t:x.idToken}};
await prop({neueKonten:'{}'});const g=[];for(const m of['max@gmail.com','m.ax@gmail.com','max+1@googlemail.com','m.a.x+2@gmail.com'])g.push(await an(m));
ok('höchstens 3 Konten je Postfach am Tag, Punkte und Plus zählen nicht',g.slice(0,3).every(x=>x.r.approved)&&g[3].r.error==='signup_full'&&!await frei(g[3].id));
ok('zweite Anfrage desselben Kontos zählt nicht',(await S('state',{token:g[0].t})).approved&&JSON.parse((await prop({})).neueKonten).n===3);
const d=[];for(let i=0;i<11;i++)d.push(await an(`u${i}@s${i}.wegwerf.example`));ok('höchstens 10 je Domain, Unterdomains zählen zusammen',d.slice(0,10).every(x=>x.r.approved)&&d[10].r.error==='signup_full');
const kz=[];for(let i=0;i<11;i++)kz.push(await an(`k${i}@s${i}.abc.example`));ok('auch bei kurzen Domains',kz.slice(0,10).every(x=>x.r.approved)&&kz[10].r.error==='signup_full');
ok('große Anbieter ohne Grenze je Domain',(await Promise.all([...Array(4)].map((_,i)=>an(`g${i}@gmx.de`)))).every(x=>x.r.approved));
const z=(await prop({})).neueKonten;ok('keine Adressen im Zähler',!/max|gmail|wegwerf|@/.test(z));
const o=JSON.parse(z);await prop({neueKonten:JSON.stringify({...o,s:30})});const vor=(await mails()).length,x1=await an('voll1@gmx.de'),x2=await an('voll2@gmx.de');
ok('Grenze je Stunde für alle, der Betreiber erfährt es einmal',x1.r.error==='signup_full'&&x2.r.error==='signup_full'&&!await frei(x1.id)&&(await mails()).slice(vor).map(m=>m.to+m.subject).join()==='owner@test.deEisento: Sehr viele neue Anmeldungen');
const bo=await an('owner@test.de');ok('der Betreiber kommt trotzdem hinein',bo.r.approved&&await frei(bo.id));
{const v=JSON.parse((await prop({})).neueKonten);await prop({neueKonten:JSON.stringify({...v,h:v.h-1})})}ok('nach einer Stunde geht es weiter',(await S('state',{token:x1.t})).approved);
await prop({neueKonten:JSON.stringify({...JSON.parse((await prop({})).neueKonten),n:100})});ok('Grenze am Tag',(await S('state',{token:x2.t})).error==='signup_full');
await prop({neueKonten:'{}'});
// Wer vor der Umstellung auf die Freigabe gewartet hat
const w1=await neu('w1@test.de'),w2=await neu('w2@test.de');await setz(w1.localId,{emailVerified:true});const alt=(x,m,l)=>JSON.stringify({uid:x.localId,email:m,name:'n',msg:'privat',l});
await prop({r_1:alt(w1,'w1@test.de','en'),['u_'+w1.localId]:'1',r_2:alt(w2,'w2@test.de'),['u_'+w2.localId]:'2',r_3:alt({localId:'weg'},'weg@test.de')});await fetch(B+'cleanup');
const p=await prop({});ok('Wartende kommen hinein und bekommen eine Mail, die Vermerke sind weg',await frei(w1.localId)&&(await last('w1@test.de')).subject==='Welcome to Eisento'&&!await frei(w2.localId)&&!await last('w2@test.de')&&!await last('weg@test.de')&&!Object.keys(p).some(k=>/^[ru]_/.test(k)))}
// Löschen über die Webseite
{const id='i'.repeat(32),x=await neu('l@test.de');await setz(x.localId,{emailVerified:true});await S('state',{token:x.idToken});
ok('ohne lange Kennung kein Code',(await S('sendDelete',{email:'l@test.de',id:'kurz'})).error==='error'&&!await last('l@test.de'));
const vor=(await mails()).length,r1=await S('sendDelete',{email:'l@test.de',id,l:'en'}),r2=await S('sendDelete',{email:'gibtsnicht@test.de',id});ok('gleiche Antwort mit und ohne Konto',JSON.stringify(r1)===JSON.stringify(r2)&&(await mails()).length===vor+1);
const m=await last('l@test.de'),cd=/account: (\d{8})\n/.exec(m.body)[1];ok('Mail sagt, was der Code tut',/delete/.test(m.subject)&&/permanently deletes/.test(m.body));
ok('falscher Code, fremde Kennung, fremde Adresse: nichts gelöscht',(await S('checkDelete',{email:'l@test.de',id,code:falsch(cd)})).error==='otp_expired'&&(await S('checkDelete',{email:'l@test.de',id:'j'.repeat(32),code:cd})).error==='otp_expired'&&(await S('checkDelete',{email:'b@test.de',id,code:cd})).error==='otp_expired'&&!!await konto(x.localId)&&!!await konto(b.localId));
ok('Löschcode setzt kein Passwort zurück',(await S('checkReset',{email:'l@test.de',id,code:cd})).error==='otp_expired');
await S('sendReset',{email:'l@test.de',id});const cp=code(await last('l@test.de'));ok('Passwort-Code löscht nicht',(await S('checkDelete',{email:'l@test.de',id,code:cp})).error==='otp_expired'&&!!await konto(x.localId));
ok('richtiger Code löscht Konto, Sperrvermerk da',(await S('checkDelete',{email:' L@Test.de',id,code:cd})).ok&&!await konto(x.localId)&&(await fetch(N+'/deleted/'+x.localId,{headers:own})).status===200);
ok('Code gilt nur einmal',(await S('checkDelete',{email:'l@test.de',id,code:cd})).error==='otp_expired')}
// Mails in der Sprache der App, Unbekanntes auf Deutsch
await skip(70);{const de=x=>/Dein Code: \d{6}\n/.test(x.body)&&x.subject==='Dein Code für Eisento';let gut=true;for(const[i,l]of[undefined,'xx','__proto__','constructor',{},['en'],'<b>'].entries()){const x=await neu(`s${i}@test.de`);await S('sendCode',{token:x.idToken,l});gut=gut&&de(await last(`s${i}@test.de`))}ok('ohne oder mit unbekannter Sprache deutsch',gut);
const x=await neu('en@test.de');await S('sendCode',{token:x.idToken,l:'en'});const m=await last('en@test.de');ok('Code auf Englisch',/Your code: \d{6}\n/.test(m.body)&&m.subject==='Your code for Eisento'&&!/Dein/.test(m.body));
await S('checkCode',{token:x.idToken,code:/code: (\d+)/.exec(m.body)[1]});await S('sendReset',{email:'en@test.de',id:'e',l:'en'});ok('Passwort-Code auf Englisch',(await last('en@test.de')).subject==='Eisento: Code for your new password');
}
// Aufräumen nur durch den Zeitplan
await skip(8*86400);await fetch(B+'cleanup?uid=geraten');ok('Aufräumen von außen wirkungslos',!!await konto(a.localId));await fetch(B+'cleanup');ok('Aufräumen durch den Zeitplan',!await konto(a.localId));
// Löschen: Namen weg, Sperrvermerk da
const d=await neu('d@test.de');await js(A+'projects/demo-eisen/accounts:update',{localId:d.localId,emailVerified:true,customAttributes:'{"approved":true}'},own);
const dt=await js(A+'accounts:signInWithPassword?key=k',{email:'d@test.de',password:'x'.repeat(12),returnSecureToken:true});
const w=(t,p,f)=>js(N+':commit',{writes:p.map(([k,v])=>({update:{name:'projects/demo-eisen/databases/(default)/documents/'+k,fields:Object.fromEntries(Object.entries(v).map(([a,x])=>[a,{stringValue:x}]))}}))},{authorization:'Bearer '+t});
await w('owner',[['usernames/dd1',{uid:d.localId}],['usernames/dd2',{uid:d.localId}],['public/'+d.localId,{username:'dd2',pub:'P'}]]);
await skip(-8*86400-1200);const del=await S('deleteAccount',{token:dt.idToken});const da=async p=>(await fetch(N+'/'+p,{headers:own})).status===200;
ok('Konto gelöscht, alle Namen frei, Vermerk gesetzt',del.ok&&!await da('usernames/dd1')&&!await da('usernames/dd2')&&await da('deleted/'+d.localId));
ok('alte Anmeldung kann nichts mehr anlegen',!!(await w(dt.idToken,[['public/'+d.localId,{username:'dd2',pub:'P'}],['usernames/dd2',{uid:d.localId}]])).error);
// Grenzen für alle zusammen
let voll=0,gut=0;for(let i=0;i<45&&!voll;i++){const x=await neu(`m${i}@test.de`),r=await S('sendCode',{token:x.idToken});if(r.ok)gut++;else voll=r.error==='mail_limit'}
ok('Grenze für neue Konten zusammen ('+gut+' Mails)',voll===true&&gut<=40);const n1=(await mails()).length;await S('sendReset',{email:'m1@test.de',id:'z'});ok('Passwort-Codes haben ein eigenes Kontingent',(await mails()).length===n1+1);
})().catch(e=>{console.error(e);process.exit(1)});
