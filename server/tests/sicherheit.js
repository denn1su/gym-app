// Prüft, dass eine fremde Sicherung keinen Code ausführen und die App nicht lahmlegen kann.
// Braucht einen Server für docs/: python3 -m http.server 8098 -d docs
const {chromium}=require('./pw'),B='http://localhost:8098/';
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1};
const X='"\'><img src=x onerror="window.PWN=1"><b class=pwn>',now=Date.now(),D=new Date(),heute=`${D.getFullYear()}-${String(D.getMonth()+1).padStart(2,'0')}-${String(D.getDate()).padStart(2,'0')}`;
const set=()=>({w:X,r:X,type:X,rpe:X,done:true}),ent=()=>({exId:'bank',repMin:X,repMax:X,rest:X,note:X,sets:[set(),{w:50,r:5,type:'N',rpe:null,done:true}]});
const wo=(id,t)=>({id,planId:X,dayId:X,name:X,planName:X,start:t,end:t+36e5,entries:[ent()],prs:[{exId:X,kind:X,v:X,txt:X}]});
const boese=()=>({v:1,updatedAt:now+1e9,settings:{name:X,rest:X,bar:X,step:X,plates:[X,20],timer:X},exercises:[{id:X,name:X,muscle:X,custom:true}],activePlanId:X,
  plans:[{id:X,name:X,days:[{id:X,name:X,items:[{id:X,exId:X,sets:X,repMin:X,repMax:X,rest:X,weight:X},{id:'i',exId:'bank',sets:3,repMin:5,repMax:8,rest:90,weight:null,note:X,edT:X,saetzeW:X,saetzeT:now+1e9,saetze:[{w:X,r:X,type:X,drops:[{w:X,r:X},X]},{w:60,r:5,type:'W'},X]}]}]}],
  workouts:[wo(X,now-864e5),wo('w2',now-2*864e5)],planned:[{id:X,t:now+36e5,min:X,name:X,mit:[X],planId:X,dayId:X},{id:'q',t:now+5e6,min:60,name:X,mit:X}],current:wo(X,now),body:[{t:X,w:X},{t:now,w:X},{t:now-9e8,w:80}],meas:[{t:X,fat:1},{t:now,fat:X,waist:X,neck:X,hip:X},{t:now-4e9,waist:90}],me:{bday:X,sex:X,h:X,aim:X},
  foods:[{id:X,name:X,marke:X,code:X,q:X,kcal:X,ew:1e99,kh:-5,fe:X,g:X,port:X,ml:X,t:now},{id:'f2',name:X,marke:X,kcal:50,t:now},{id:'f3',name:{a:X}},null],dishes:[{id:X,name:X,port:X,t:now,items:[{name:X,g:X,kcal:X},{name:X,g:50,kcal:100},7]},{id:'g2',name:X,items:X}],
  eaten:[{id:X,d:heute,m:0,name:X,g:X,kcal:X,ew:X,por:X,ml:X},{id:'y',d:X,m:1,name:X},{id:'z',d:heute,m:'length',name:X},{id:'alt',d:'2020-01-01',m:1,name:X,g:100,kcal:X}],diet:{on:true,kcal:X,ew:X,alltag:X}});
const code=o=>'EISENBACKUP1:'+Buffer.from(JSON.stringify(o)).toString('base64');
(async()=>{const br=await chromium.launch();
const mk=async()=>{const c=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await c.newPage();p.errs=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>p.errs.push(e.message));await p.goto(B);return p};
const laden=async(p,c)=>{await p.click('.tabs .mitte');await p.click('#bd [data-v=tools]');await p.click('main [data-a=sub][data-v=settings]');await p.click('[data-a=sub][data-v=backup]');await p.fill('#bkIn',c);await p.click('[data-a=bkImport]');const h=await p.locator('#askOk').boundingBox();await p.mouse.move(h.x+50,h.y+20);await p.mouse.down();await p.waitForTimeout(1500);await p.mouse.up();await p.waitForTimeout(200)};
const rund=async p=>{let n=0;const guck=async w=>{n++;if(await p.evaluate(()=>window.PWN||document.querySelector('.pwn')))throw Error('Code ausgeführt: '+w)};
  await guck('Start');for(const v of['home','plans','history','stats','tools','plates','orm','timer','settings','backup','workout','me','food','diet','fadd','dishes','dish']){await p.evaluate(v=>window.EISEN.go(v),v);await guck(v)}
  for(const t of['str','vol','bw','ex','vols','body']){await p.evaluate(t=>{const{UI,go}=window.EISEN;UI.statTab=t;go('stats')},t);await guck('stats '+t)}
  await p.evaluate(()=>{const S=JSON.parse(window.__eisenExport()),{UI,go}=window.EISEN;UI.histId=S.workouts[0].id;go('hdetail')});await guck('hdetail');
  await p.evaluate(()=>{const S=JSON.parse(window.__eisenExport()),{UI,go}=window.EISEN;UI.sum=S.workouts[0].id;go('summary')});await guck('summary');
  await p.evaluate(()=>{const S=JSON.parse(window.__eisenExport()),{UI,go}=window.EISEN;UI.planId=S.plans[0].id;UI.dayIx=0;go('plan')});await guck('plan');
  await p.evaluate(()=>{const S=JSON.parse(window.__eisenExport()),{UI,go}=window.EISEN;UI.fi=S.dishes[0].id;go('dish');UI.fq='img';go('fadd')});await guck('Essen suchen');
  await p.evaluate(()=>{const S=JSON.parse(window.__eisenExport()),{A}=window.EISEN;A.fEdit({v:S.eaten.find(x=>x.id!=='alt'&&!x.sum).id})});await guck('fEdit');await p.evaluate(()=>window.EISEN.A.fPick({v:0}));await guck('fPick');
  for(const[a,d]of[['planMenu',0],['dayMenu',{v:0}],['editItem',{d:0,i:0}],['editItem',{d:0,i:1}],['addItem',{v:0}],['tpOpen',1],['tpNew',1],['exMenu',{e:0}],['setMenu',{e:0,s:0}],['msOpen',{}]]){
    await p.evaluate(([a,d])=>{const S=JSON.parse(window.__eisenExport()),{A,UI,closeSheet}=window.EISEN;UI.planId=S.plans[0].id;closeSheet(true);if(A[a])A[a](d===0?{v:S.plans[0].id}:d===1?{v:S.planned[0].id}:d)},[a,d]);await p.waitForTimeout(60);await guck(a)}
  return n};
const p=await mk();
await p.evaluate(()=>window.EISEN.A.importPlan());await p.fill('#imc',code(boese()));await p.click('#imok');await p.waitForTimeout(200);ok('Plan-Feld nimmt keine Sicherung an',await p.locator('#askOk').count()===0);await p.evaluate(()=>window.EISEN.closeSheet(true));
await laden(p,code(boese()));ok('präparierte Sicherung harmlos, '+await rund(p)+' Ansichten',!p.errs.length);if(p.errs.length)console.log(p.errs);
await p.reload();ok('nach Neustart harmlos, '+await rund(p)+' Ansichten',!await p.evaluate(()=>window.PWN));
// Schon früher gespeicherte schlechte Daten werden beim Start bereinigt
const q=await mk();await q.evaluate(s=>{localStorage.setItem('eisen.v1',s);Storage.prototype.setItem=()=>{}},JSON.stringify(boese()));await q.reload();await rund(q);ok('gespeicherte schlechte Daten harmlos',!q.errs.length);if(q.errs.length)console.log(q.errs);
// Kaputte Formen dürfen den Start nicht verhindern
for(const o of[{v:1,workouts:[]  ,plans:[{id:'a',name:'x'}]},{v:1,workouts:[null,1,{}],plans:'x',exercises:{},settings:[],body:5,current:7,planned:null}]){const k=await mk();await laden(k,code(o));await k.reload();ok('kaputte Sicherung, App startet',await k.locator('nav.tabs').count()===1&&!k.errs.length);if(k.errs.length)console.log(k.errs)}
// Eine echte Sicherung bleibt unverändert
const g=await mk();await g.click('[data-a=useTpl][data-v="0"]');await g.evaluate(()=>{const{A,go}=window.EISEN,S=JSON.parse(window.__eisenExport());S.plans[0].name='Push & "Pull" <3';S.workouts.push({id:'w1',planId:S.plans[0].id,dayId:S.plans[0].days[0].id,name:"Tag 'A' & B",planName:'P',start:Date.now()-864e5,end:Date.now()-8e7,entries:[{exId:'bank',repMin:5,repMax:8,rest:90,note:'5 < 6 & "gut"',sets:[{w:82.5,r:5,type:'N',rpe:8,done:true}]}],prs:[]});S.body.push({t:Date.now(),w:80.4});S.me={bday:'1995-01-02',sex:'m',h:180,aim:'up'};S.meas.push({t:Date.now(),fat:15.5,waist:80});S.neuesFeld=[{a:1,b:'x'}];S.updatedAt=Date.now()+1e6;localStorage.setItem('eisen.v1',JSON.stringify(S));Storage.prototype.setItem=()=>{}});
const roh=await g.evaluate(()=>localStorage.getItem('eisen.v1'));await g.reload();const nach=await g.evaluate(()=>window.__eisenExport());ok('echte Daten bleiben gleich',JSON.stringify(JSON.parse(roh))===JSON.stringify(JSON.parse(nach)));
await br.close()})().catch(e=>{console.error(e.message.slice(0,400));process.exit(1)});
