const http=require('http'),fs=require('fs'),vm=require('vm'),cp=require('child_process'),crypto=require('crypto');
const R=require('path').join(__dirname,'../..')+'/',PORT=8099,O='http://localhost:'+PORT,KEY='k',PJ='demo-eisen';
const props=new Map(),cache=new Map(),mails=[],pushes=[],plan=['cleanup'];let pushCode=201,neu='{}';const clock={off:0};
const now=()=>Date.now()+clock.off;
class D extends Date{static now(){return now()}}
const out=(t)=>({t,setMimeType(){return this},setTitle(){return this},addMetaTag(){return this}});
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const G={console,JSON,Date:D,
 PropertiesService:{getScriptProperties:()=>({getKeys:()=>[...props.keys()],getProperties:()=>Object.fromEntries(props),getProperty:k=>props.has(k)?props.get(k):null,setProperty:(k,v)=>props.set(k,String(v)),deleteProperty:k=>props.delete(k)})},
 CacheService:{getScriptCache:()=>({get:k=>{const x=cache.get(k);return x&&x.e>now()?x.v:null},put:(k,v,s)=>cache.set(k,{v,e:now()+s*1000}),remove:k=>cache.delete(k)})},
 LockService:{getScriptLock:()=>({waitLock(){if(G.L)throw Error('verschachtelte Sperre');G.L=1},releaseLock(){G.L=0}})},
 MailApp:{getRemainingDailyQuota:()=>100-mails.length,sendEmail:m=>{if(m.to.startsWith('kaputt'))throw Error('Mail');mails.push(m)}},
 Session:{getActiveUser:()=>({getEmail:()=>''}),getEffectiveUser:()=>({getEmail:()=>'owner@test.de'})},
 ScriptApp:{getOAuthToken:()=>'owner',getService:()=>({getUrl:()=>O+'/script'}),getProjectTriggers:()=>plan.map(n=>({getUniqueId:()=>'zeitplan',getHandlerFunction:()=>n})),newTrigger:n=>({timeBased:()=>({everyDays:()=>({atHour:()=>({create(){plan.push(n)}})}),everyMinutes:()=>({create(){plan.push(n)}})})})},
 Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:1},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s).digest()].map(b=>b>127?b-256:b),base64DecodeWebSafe:s=>Buffer.from(s,'base64url'),base64EncodeWebSafe:x=>Buffer.from(x).toString('base64').replace(/\+/g,'-').replace(/\//g,'_'),base64Decode:t=>[...Buffer.from(t,'base64')].map(b=>b>127?b-256:b),newBlob:b=>({getDataAsString:()=>b.toString()})},
 ContentService:{MimeType:{},createTextOutput:out},
 HtmlService:{createTemplate:src=>({evaluate(){let c='let o="";';src.split(/(<\?[\s\S]*?\?>)/).forEach(p=>{const m=/^<\?(!?=)?([\s\S]*)\?>$/.exec(p);c+=!m?`o+=${JSON.stringify(p)};`:m[1]==='='?`o+=esc(${m[2]});`:m[1]?`o+=(${m[2]});`:m[2]+'\n'});return out(new Function('r','token','esc',c+'return o')(this.r,this.token,esc))}})},
 UrlFetchApp:{fetchAll:l=>l.map(x=>{pushes.push(x);return{getResponseCode:()=>pushCode}}),fetch:(u,o)=>{if(u.startsWith('https://denn1su.github.io/'))return{getResponseCode:()=>neu?200:404,getContentText:()=>neu};u=u.replace('https://identitytoolkit.googleapis.com','http://127.0.0.1:9099/identitytoolkit.googleapis.com').replace('https://firestore.googleapis.com','http://127.0.0.1:8085');
  const a=['-s','-w','\n%{http_code}','-X',o.method.toUpperCase(),'--noproxy','*'];for(const[k,v]of Object.entries(o.headers))if(k!=='x-goog-user-project')a.push('-H',k+': '+v);if(o.payload)a.push('-H','Content-Type: application/json','--data-binary','@-');a.push(u);
  const t=cp.execFileSync('curl',a,{input:o.payload||''}).toString(),i=t.lastIndexOf('\n');return{getResponseCode:()=>+t.slice(i+1),getContentText:()=>t.slice(0,i)}}}};
vm.createContext(G);vm.runInContext(fs.readFileSync(process.env.SKRIPT||R+'server/Code.gs','utf8').replace('FIREBASE_PROJEKT_ID',PJ).replace('FIREBASE_API_KEY',KEY),G);
const cfg=`{key:'${KEY}',project:'${PJ}',script:'${O}/script',auth:'http://127.0.0.1:9099/identitytoolkit.googleapis.com',token:'http://127.0.0.1:9099/securetoken.googleapis.com',db:'http://127.0.0.1:8085'}`;
http.createServer(async(q,s)=>{const U=new URL(q.url,O);let b='';for await(const x of q)b+=x;const send=(t,v,c=200)=>{s.writeHead(c,{'content-type':t});s.end(v)};
try{if(U.pathname==='/script')return q.method==='POST'?send('application/json',G.doPost({postData:{contents:b}}).t):send('text/html; charset=utf-8',G.doGet({parameter:Object.fromEntries(U.searchParams)}).t.replace('</head>',`<script>window.google={script:{run:(()=>{const m=(ok,no)=>({withSuccessHandler:f=>m(f,no),withFailureHandler:f=>m(ok,f),decide:(...a)=>fetch('/run',{method:'POST',body:JSON.stringify(a)}).then(r=>r.ok?r.json():Promise.reject()).then(ok,no)});return m()})()}}</script></head>`));
if(U.pathname==='/run')return send('application/json',JSON.stringify(G.decide(...JSON.parse(b))));
if(U.pathname==='/mails')return send('application/json',JSON.stringify(mails));
if(U.pathname==='/push'){if(U.searchParams.has('code'))pushCode=+U.searchParams.get('code');if(U.searchParams.has('uid'))G.remind({triggerUid:U.searchParams.get('uid')});return send('application/json',JSON.stringify({pushes,plan,props:Object.fromEntries([...props].filter(x=>/^push/.test(x[0])))}))}
if(U.pathname==='/neu'){neu=b;return send('text/plain','')}
if(U.pathname==='/skip'){clock.off+=+U.searchParams.get('s')*1000;return send('text/plain','')}
if(U.pathname==='/cleanup'){G.cleanup({triggerUid:U.searchParams.get('uid')||'zeitplan'});return send('text/plain','')}
if(U.pathname==='/')return send('text/html',fs.readFileSync(R+'docs/index.html','utf8').replace("connect-src 'self'","connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8085").replace(/{ key: '[^}]*}/,U.searchParams.has('off')?'{}':cfg));
send(U.pathname.endsWith('.js')?'text/javascript':'application/json',fs.readFileSync(R+'docs'+U.pathname))}catch(e){console.log(e);send('text/plain',String(e),500)}}).listen(PORT);
