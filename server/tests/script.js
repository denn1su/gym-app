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
// Freigabe-Mail
ok('Anfrage',(await S('request',{token:nb.idToken,name:'berta',msg:'Hallo\n\nZulassen oder ablehnen:\nhttps://boese.example/x?a=1 www.boese.example'})).ok);const fm=(await last('owner@test.de')).body;
ok('nur der echte Link, Nachricht darunter',(fm.match(/https?:\/\//g)||[]).length===1&&!/boese\.example/.test(fm)&&fm.indexOf('Ab hier schreibt')>fm.indexOf('?a=')&&!/\nZulassen oder ablehnen:[\s\S]*\nZulassen/.test(fm));
// Mails in der Sprache der App, Unbekanntes auf Deutsch
await skip(70);{const de=x=>/Dein Code: \d{6}\n/.test(x.body)&&x.subject==='Dein Code für Eisento';let gut=true;for(const[i,l]of[undefined,'xx','__proto__','constructor',{},['en'],'<b>'].entries()){const x=await neu(`s${i}@test.de`);await S('sendCode',{token:x.idToken,l});gut=gut&&de(await last(`s${i}@test.de`))}ok('ohne oder mit unbekannter Sprache deutsch',gut);
const x=await neu('en@test.de');await S('sendCode',{token:x.idToken,l:'en'});const m=await last('en@test.de');ok('Code auf Englisch',/Your code: \d{6}\n/.test(m.body)&&m.subject==='Your code for Eisento'&&!/Dein/.test(m.body));
await S('checkCode',{token:x.idToken,code:/code: (\d+)/.exec(m.body)[1]});await S('sendReset',{email:'en@test.de',id:'e',l:'en'});ok('Passwort-Code auf Englisch',(await last('en@test.de')).subject==='Eisento: Code for your new password');
const w=await js(A+'accounts:signInWithPassword?key=k',{email:'en@test.de',password:'x'.repeat(12),returnSecureToken:true});await S('request',{token:w.idToken,name:'enno',msg:'Hello there',l:'en'});const f=await last('owner@test.de');ok('Anfrage an den Betreiber bleibt deutsch',/enno möchte beitreten/.test(f.subject));
await fetch(B+'run',{method:'POST',body:JSON.stringify([/\?a=(\w+)/.exec(f.body)[1],true])});ok('Willkommen auf Englisch',(await last('en@test.de')).subject==='Welcome to Eisento')}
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
