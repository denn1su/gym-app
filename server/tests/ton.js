// EISEN-Ton: Pause, Level-Aufstieg, Chat, stille Mitteilung bei offener App, Schalter und Anleitung für Android.
// Braucht nur "python3 -m http.server 8098 -d docs" und Playwright. Neue Nachrichten im echten Chat prüft chat.js.
const {chromium,devices}=require('./pw');
const B='http://localhost:8098/',ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1},warte=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const br=await chromium.launch({channel:'chromium'}),errs=[];
const c=await br.newContext({...devices['Pixel 7'],locale:'de-DE',permissions:['notifications']});
// Gezählt wird, was wirklich abgespielt wird: Schläge der Hantelscheiben und der alte Piepton als Ersatz.
await c.addInitScript(()=>{window.K=[];window.PIEP=0;const s=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){K.push(this.playbackRate.value);return s.apply(this,a)};const o=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){PIEP++;return o.apply(this,a)}});
const p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));await p.goto(B);
const n=()=>p.evaluate(()=>{const n=K.length;K.length=0;return n});
ok('vor dem ersten Tippen kein Ton',await p.evaluate(()=>EISEN.ton('chat'))===false);
await p.click('[data-a=tab][data-v=plans]');await p.waitForFunction(()=>EISEN.ton('chat'));await n();
/* ---- Pause ---- */
await p.evaluate(()=>EISEN.go('timer'));await p.evaluate(()=>EISEN.A.tStart({v:1}));await warte(1800);ok('Pause vorbei: drei Schläge, kein Piepton',await n()===3&&await p.evaluate(()=>PIEP)===0);
/* ---- Mitteilung und offene App ---- */
const frag=v=>p.evaluate(v=>new Promise(r=>{const k=new MessageChannel();k.port1.onmessage=e=>r(e.data);navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{ton:v},ports:[k.port2]}))}),v);
ok('neue Nachricht klingt',await frag('max')===true&&await n()===1);
ok('gleich danach noch eine: still, ohne zweiten Ton',await frag('max')===true&&await n()===0);
ok('ein anderer Freund klingt',await frag('lena')===true&&await n()===1);
await p.evaluate(()=>navigator.serviceWorker.ready);const sw=c.serviceWorkers()[0]||await c.waitForEvent('serviceworker');await p.waitForFunction(()=>navigator.serviceWorker.controller);
const push=()=>sw.evaluate(async()=>{const l=[];const alt=self.registration.showNotification;self.registration.showNotification=async(t,o)=>{new Notification_(t,o);l.push(o)};function Notification_(t,o){if(o.silent&&o.vibrate)throw new TypeError('silent und vibrate')}
 const c=await caches.open('push-eisen');await c.put('chat',new Response(JSON.stringify({kw:{n:'Tom',v:'tom'}})));await chat({data:{json:()=>({s:'kw',b:'Hallo'})}});self.registration.showNotification=alt;return l});
let l=await push();ok('Mitteilung bei offener App bleibt still, die App klingt',l.length===1&&l[0].silent===true&&!l[0].vibrate&&l[0].body==='Hallo'&&await n()===1);
/* ---- Schalter ---- */
await p.evaluate(()=>EISEN.A.sub({v:'settings'}));await p.click('[data-a=setTog][data-v=sound]');await n();
ok('ausgeschaltet: kein Ton',await frag('eva')===false&&await n()===0);
l=await push();ok('ausgeschaltet: Mitteilung klingt wie immer',l.length===1&&!l[0].silent&&l[0].vibrate.length===3);
await p.click('[data-a=setTog][data-v=sound]');ok('Einschalten spielt eine Probe',await n()===1);
/* ---- Level ---- */
await c.addInitScript(()=>{const s=sessionStorage.getItem('stand');if(s){localStorage.setItem('eisen.v1',s);sessionStorage.removeItem('stand')}});
await p.evaluate(()=>{const s=JSON.parse(EISEN.daten.text());s.current={id:'w1',planId:null,dayId:null,name:'Push',planName:'',start:Date.now()-36e5,entries:[{id:'e1',exId:'bank',sets:Array.from({length:8},()=>({w:60,r:10,done:true}))}]};sessionStorage.setItem('stand',JSON.stringify(s))});
await p.reload();await p.evaluate(()=>{window.ERF=[];EISEN.pushErfolg=y=>ERF.push(y)});await p.click('[data-a=finish]');await p.waitForFunction(()=>EISEN.ton('chat'));await n();
await p.locator('.sheet .btn',{hasText:'Beenden'}).click();await p.waitForFunction(()=>EISEN.UI.r==='summary');
const e=await p.evaluate(()=>ERF[0]);const hoch=await p.evaluate(()=>[...K]);console.log('     ',e&&e.title,e&&e.body,hoch);
const auf=/Level \d+ erreicht/.test(await p.textContent('.lvk'));ok('Level-Aufstieg: vier Schläge aufwärts, Mitteilung still',auf?hoch.length===4&&hoch[3]>hoch[0]&&e.leise===true:false);
/* ---- Seite „Mitteilungen“ ---- */
await p.evaluate(()=>{EISEN.uid=()=>'x';EISEN.server=async()=>({key:'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM'});EISEN.A.sub({v:'push'})});
await p.waitForSelector('[data-a=tonProbe]');await n();await p.click('[data-a=tonProbe]');ok('Anhören spielt den Ton',await n()===1);
const [d]=await Promise.all([p.waitForEvent('download'),p.click('a[download]')]);ok('Speichern lädt EISEN.mp3',d.suggestedFilename()==='EISEN.mp3');
ok('nichts läuft seitlich hinaus',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
if(process.env.SHOTS){await p.waitForTimeout(1500);await p.locator('h2:has-text("EISEN-Ton")').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/push.png',fullPage:true});await p.evaluate(()=>EISEN.A.sub({v:'settings'}));await p.waitForTimeout(1500);await p.screenshot({path:process.env.SHOTS+'/settings.png',fullPage:true});await p.evaluate(()=>EISEN.tourAuf('glocke'));await p.waitForTimeout(1500);await p.screenshot({path:process.env.SHOTS+'/tour.png'})}
/* ---- Offline ---- */
await c.setOffline(true);await p.reload();await p.mouse.click(5,5);ok('Ton auch ohne Internet',await p.waitForFunction(()=>EISEN.ton('chat')).then(()=>true,()=>false));
ok('keine Fehler im Browser',!errs.length);if(errs.length)console.log(errs);
await br.close()})().catch(e=>{console.log('FEHLER',e.message.slice(0,600));process.exit(1)});
