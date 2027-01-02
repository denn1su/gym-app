/* Kilo macht Übungen vor. Je Übung eine kurze Zeile: Haltung am Anfang und am Ende, dazu Hantel, Bank, Seilzug oder Gerät. kilo3d.js lädt die Datei erst, wenn eine Übung zu sehen ist.
   Maße: Kilo steht auf z = 0 und schaut nach -y, x zeigt zu seiner linken Hand. Arme und Beine richten sich nach Händen und Füßen, dadurch bleibt alles an der Stange.
   h geht von 0 (Anfang) bis 1 (Ende der Bewegung). Neue Übung: Zeile in UEB, Kennung wie in PRE (index.html). */
const G=Math.PI/180,mi=(a,b,h)=>Array.isArray(a)?a.map((x,i)=>x+(b[i]-x)*h):a+(b-a)*h,add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],kr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),norm=a=>mul(a,1/(len(a)||1));
// 4x4, Spalten hintereinander: x-, y-, z-Achse und Ort
const mat=(x,y,z,o)=>new Float32Array([...x,0,...y,0,...z,0,...o,1]),an=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);
const rx=a=>{const c=Math.cos(a*G),s=Math.sin(a*G);return[[1,0,0],[0,c,s],[0,-s,c]]},dreh=(R,v)=>[0,1,2].map(i=>R[0][i]*v[0]+R[1][i]*v[1]+R[2][i]*v[2]);
const rz=a=>{const c=Math.cos(a*G),s=Math.sin(a*G);return[[c,s,0],[-s,c,0],[0,0,1]]},ry=a=>{const c=Math.cos(a*G),s=Math.sin(a*G);return[[c,0,-s],[0,1,0],[s,0,c]]},rmal=(A,B)=>B.map(v=>dreh(A,v));
const EIN=rx(0),lage=(o,R=EIN)=>mat(...R,o);
/* ---- Gegenstände: Netze aus Quadern und Zylindern ---- */
const rgb=h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
const GUMMI=['#24272E',.75,0],STAHL=['#C9CED8',.24,1],ROHR=['#5B616C',.42,.6],POLSTER=['#8E95A2',.6,0],BLAU=['#3A50D9',.42,0],SCHWARZ=['#17191E',.5,0],MATTE=['#1C1F25',.95,0],SEIL=['#9BA2AE',.4,.5];
class Netz{
 constructor(){this.v=[];this.n=[];this.C=[];this.E=[];this.i=[]}
 p(v,n,m){const c=m.r||=rgb(m[0]);this.v.push(...v);this.n.push(...n);this.C.push(...c,m[1]);this.E.push(m[2],0,0);return this.v.length/3-1}
 // Quader mit gebrochenen Kanten: Mitte, Größe, Stoff, Drehung
 q(o,g,m,R=EIN,f=.045){const h=g.map(x=>x/2),b=Math.min(f,...h.map(x=>x*.9)),P=(s,k)=>add(o,dreh(R,s.map((x,i)=>x*(h[i]-(i===k?0:b)))));
  for(let k=0;k<3;k++)for(const s of[-1,1]){const u=(k+1)%3,w=(k+2)%3,e=[0,0,0];e[k]=s;const l=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>{const t=[0,0,0];t[k]=s;t[u]=a;t[w]=c;return this.p(P(t,k),dreh(R,e),m)});this.i.push(...(s>0?[l[0],l[1],l[2],l[0],l[2],l[3]]:[l[0],l[2],l[1],l[0],l[3],l[2]]))}
  for(let k=0;k<3;k++){const u=(k+1)%3,w=(k+2)%3;for(const a of[-1,1])for(const c of[-1,1]){const n=[0,0,0];n[u]=a;n[w]=c;const N=dreh(R,norm(n)),t=s=>{const x=[0,0,0];x[k]=s;x[u]=a;x[w]=c;return x},l=[this.p(P(t(-1),u),N,m),this.p(P(t(1),u),N,m),this.p(P(t(1),w),N,m),this.p(P(t(-1),w),N,m)];this.i.push(l[0],l[1],l[2],l[0],l[2],l[3])}}
  return this}
 // Drehkörper von a nach b: Profil [Weg 0 bis 1, Radius], jede Kante scharf
 d(a,b,pr,m,k=24){const z=norm(sub(b,a)),L=len(sub(b,a)),x=norm(kr(Math.abs(z[2])<.9?[0,0,1]:[1,0,0],z)),y=kr(z,x);
  for(let j=0;j<pr.length-1;j++){const[s,r]=pr[j],[t,q]=pr[j+1],dz=(t-s)*L,dr=q-r,l=Math.hypot(dz,dr)||1;let v=null;for(let i=0;i<=k;i++){const w=i/k*2*Math.PI,c=add(mul(x,Math.cos(w)),mul(y,Math.sin(w))),N=add(mul(c,dz/l),mul(z,-dr/l)),A=this.p(add(add(a,mul(z,s*L)),mul(c,r)),N,m),B=this.p(add(add(a,mul(z,t*L)),mul(c,q)),N,m);if(v)this.i.push(v[0],A,B,v[0],B,v[1]);v=[A,B]}}
  return this}
 r(a,b,r,m,k=16){return this.d(a,b,[[0,0],[0,r],[1,r],[1,0]],m,k)}
 fertig(){return{v:Float32Array.from(this.v),n:Float32Array.from(this.n),C:Float32Array.from(this.C),E:Float32Array.from(this.E),i:Uint16Array.from(this.i)}}}
const scheibe=(N,x,s,kg,eng=1)=>{const r={25:.62,20:.60,15:.53,10:.45,5:.35,2.5:.28,1.25:.23,.5:.18}[kg]||.4,d=({25:.17,20:.15,15:.13,10:.11,5:.09}[kg]||.06)*eng,a=[x,0,0],b=[x+s*d,0,0];N.d(a,b,[[0,.05],[0,r-.03],[.2,r],[.8,r],[1,r-.03],[1,r*.80],[.8,r*.76],[.8,r*.34],[1,r*.30],[1,.05]],SCHWARZ,40);N.d([x+s*d*.70,0,0],[x+s*(d*.94),0,0],[[0,r*.70],[1,r*.70],[1,r*.40]],BLAU,40);return d+.012*eng};
// Viele Scheiben rücken zusammen, damit sie auf die Stange passen
const enge=(pl,platz)=>Math.min(1,platz/(pl.reduce((a,k)=>a+({25:.17,20:.15,15:.13,10:.11,5:.09}[k]||.06)+.012,0)||1));
function stange(pl,lang,innen){const N=new Netz();N.r([-lang,0,0],[lang,0,0],.034,STAHL);for(const s of[-1,1]){N.r([s*innen,0,0],[s*(innen+.05),0,0],.075,STAHL);let x=innen+.05;N.r([s*x,0,0],[s*lang,0,0],.05,STAHL);for(const k of pl)x+=scheibe(N,s*x,s,k,enge(pl,lang-innen-.12))}return N}
const kurz=(g=1)=>{const N=new Netz();N.r([-.2,0,0],[.2,0,0],.045,STAHL);for(const s of[-1,1])N.d([s*.17*g,0,0],[s*.44*g,0,0],[[0,0],[0,.15*g],[.18,.20*g],[.82,.20*g],[1,.15*g],[1,0]],SCHWARZ,6);return N};
const griff=(b=.30)=>new Netz().r([-b,0,0],[b,0,0],.045,STAHL).r([-b,0,0],[-b*.55,0,0],.06,SCHWARZ).r([b*.55,0,0],[b,0,0],.06,SCHWARZ);
const seilende=()=>new Netz().r([-.1,0,.0],[.1,0,0],.05,SCHWARZ);
// feste Aufbauten
const matte=(N,b,t,y=0)=>N.q([0,y,-.04],[b,t,.08],MATTE,EIN,.02);
const bank=(N,y0,y1,z,win=0,br=.62)=>{// Polster von y0 (Fußende) bis y1, win: Lehne in Grad
 if(!win){N.q([0,(y0+y1)/2,z-.09],[br,y1-y0,.18],POLSTER);for(const y of[y0+.25,y1-.25])N.q([0,y,(z-.18)/2],[.12,.12,z-.18],ROHR).q([0,y,.05],[br+.1,.14,.1],ROHR);N.q([0,(y0+y1)/2,z-.25],[.12,y1-y0-.3,.1],ROHR)}
 return N};
const sitz=(N,y,z,lehne=null,L=1.5,bx=.66)=>{N.q([0,y,z-.08],[bx,.72,.16],POLSTER).q([0,y,(z-.16)/2],[.16,.16,z-.16],ROHR).q([0,y,.05],[.8,.9,.1],ROHR);if(lehne!=null){const R=rx(-lehne),f=[0,y+.42,z];N.q(add(f,dreh(R,[0,.08,L/2])),[bx,.16,L],POLSTER,R);N.q(add(f,dreh(R,[0,.22,L*.45])),[.12,.1,L*.9],ROHR,R)}return N};
const turm=(N,x,y,h=4.0)=>{N.q([x,y,h/2],[.34,.26,h],ROHR).q([x,y,.06],[.8,.8,.12],ROHR);for(let i=0;i<8;i++)N.q([x,y,.35+i*.15],[.56,.4,.13],SCHWARZ,EIN,.02);return N};
const rolle=(N,p)=>N.r([p[0]-.05,p[1],p[2]],[p[0]+.05,p[1],p[2]],.13,SCHWARZ,20);
/* ---- Übungen ----
   Ergebnis von f(h,p): hip Ort der Hüfte [y,z], th Neigung nach vorn in Grad, ha Hände (rechte Hand, linke gespiegelt oder zwei), ae Richtung der Ellbogen, fu Füße, fw Fußneigung, kn Richtung der Knie, D bewegte Teile [Netz, Lage], S Seile [von, nach].
   lh/sz: Hantel zwischen den Händen. kh: Drehung der Kurzhanteln. auf: Körperkoordinaten in Weltkoordinaten. */
const SCH=[.70,-.04,1.52],HU=[.34,0,.62],sp=v=>[-v[0],v[1],v[2]];
const steh=(b=.36,y=0)=>[[b,y,.2]];
const lh=(o={})=>({st:'lh',...o}),sz={st:'sz'},kh={st:'kh'};
const liegt=(z,y=0)=>({hip:[y,z+.62],th:-90});
const st_=az=>({az,el:8,fest:()=>0,f:h=>({hip:[0,1.2],th:0,fu:[[.40,-.02,.2]],kn:[.3,-1,0],ha:[[1.12,-.30,1.16]],ae:[.8,.6,0]})});
const UEB={stand:st_(0),stand35:st_(38),seite:st_(82),
 // Brust
 bank:{...lh(),az:66,fest:N=>{bank(N,-.5,2.3,.80);for(const s of[-1,1])N.q([s*1.22,2.15,1.2],[.14,.14,2.4],ROHR).q([s*1.22,2.0,2.3],[.14,.4,.1],ROHR)},f:h=>({...liegt(.80),fu:[[.62,-.75,.2]],ha:[[.80,.72,mi(2.92,2.12,h)]],ae:[1,-.25,-.8]})},
 eng_bank:{...lh(),az:66,fest:N=>{bank(N,-.5,2.3,.80);for(const s of[-1,1])N.q([s*1.22,2.15,1.2],[.14,.14,2.4],ROHR).q([s*1.22,2.0,2.3],[.14,.4,.1],ROHR)},f:h=>({...liegt(.80),fu:[[.62,-.75,.2]],ha:[[.34,.66,mi(2.92,2.12,h)]],ae:[.35,-1,-.8]})},
 schraeg_lh:{...lh(),az:66,fest:N=>{sitz(N,.0,.72,52,2.4);for(const s of[-1,1])N.q([s*1.0,1.75,1.4],[.14,.14,2.8],ROHR)},f:h=>({hip:[-.02,1.05],th:-48,kopf:-12,fu:[[.62,-.95,.2]],ha:[[.80,mi(.40,-.02,h),mi(3.1,2.25,h)]],ae:[1,-.1,-.8]})},
 bank_kh:{...kh,az:62,fest:N=>bank(N,-.5,2.3,.80),f:h=>({...liegt(.80),fu:[[.62,-.75,.2]],ha:[[mi(.42,1.05,h),.78,mi(2.92,1.95,h)]],ae:[1,-.2,-1]})},
 schraeg_kh:{...kh,az:62,fest:N=>sitz(N,.0,.72,52,2.4),f:h=>({hip:[-.02,1.05],th:-48,fu:[[.62,-.95,.2]],ha:[[mi(.42,1.08,h),mi(.55,.35,h),mi(3.1,2.15,h)]],ae:[1,0,-1]})},
 butterfly:{az:32,fest:N=>{sitz(N,.0,.78,4,1.9);N.q([0,.95,1.7],[.24,.24,3.4],ROHR).q([0,.7,3.35],[1.5,.7,.14],ROHR)},f:h=>{const a=mi(8,82,h)*G,o=[.62,.02],H=[o[0]+1.12*Math.cos(a)-.10*h,o[1]-1.12*Math.sin(a),2.02];return{hip:[0,1.2],th:-3,fu:[[.45,-.85,.2]],ha:[H],ae:[.3,.6,-.4],hebel:s=>[[s*.62,.45,3.3],[s*H[0],H[1]-.02,3.25],[s*H[0],H[1]-.02,1.75]]}}},
 crossover:{az:18,griff:.13,fest:N=>{for(const s of[-1,1]){turm(N,s*2.5,.5);rolle(N,[s*2.3,.3,3.7])}},f:h=>{const H=[mi(1.45,.20,h),mi(-.15,-1.05,h),mi(2.55,1.55,h)];return{hip:[.05,1.15],th:12,fu:[[.34,-.42,.2],[-.34,.42,.2]],ha:[H],ae:[.8,.6,.2],S:s=>[[s*2.3,.3,3.7],[s*H[0],H[1],H[2]]]}}},
 brustpresse:{az:55,fest:N=>{sitz(N,.0,.78,6,1.9);N.q([0,1.1,1.6],[.26,.26,3.2],ROHR);turm(N,0,1.55,3)},f:h=>{const H=[.72,mi(-.62,-1.18,h),1.95];return{hip:[0,1.2],th:-5,fu:[[.45,-.85,.2]],ha:[H],ae:[1,.7,-.3],hebel:s=>[[s*1.05,1.1,2.9],[s*1.05,H[1],2.0],[s*.5,H[1],1.95]]}}},
 dips_b:{az:42,fest:N=>holme(N),f:h=>({hip:[.22,mi(2.05,1.52,h)],th:26,fu:[[.24,.95,mi(1.35,.8,h)]],fw:70,kn:[0,-1,-.3],ha:[[.95,-.12,1.95]],ae:[.9,.9,.2]})},
 liegestuetz:{az:66,fest:()=>0,f:h=>{const a=mi(67,79,h);return{hip:[.35,mi(1.05,.76,h)],th:a,fu:[[.3,1.38,.26]],fw:75,kn:[0,-.2,-1],ha:[[.85,-.62,.16]],ae:[.9,.9,.3],kopf:-50}}},
 // Rücken
 kreuzheben:{...lh(),az:48,fest:()=>0,f:h=>({hip:[mi(.62,0,h),mi(.86,1.2,h)],th:mi(58,0,h),fu:steh(.34),ha:[[.62,mi(-.42,-.62,h),mi(.60,1.36,h)]],ae:[.4,1,.2],kopf:mi(-30,0,h)})},
 klimmzug:{az:20,fest:N=>klimm(N),f:h=>({hip:[mi(.35,.90,h),mi(1.62,2.62,h)],th:mi(0,-8,h),fu:[[.22,mi(.7,1.3,h),mi(.79,1.77,h)]],fw:60,kn:[0,-1,0],ha:[[.95,-.12,4.12]],ae:[1,.1,-1],dehn:1.5,kopf:-6*h})},
 latzug:{az:74,st:'zug',fest:N=>{sitz(N,.05,.78);turm(N,0,-1.65,4.2);N.q([0,-1.0,4.1],[.14,1.4,.14],ROHR);rolle(N,[0,-.9,4.0]);N.r([-.55,-.62,1.32],[.55,-.62,1.32],.12,POLSTER).q([0,-1.1,1.15],[.1,.9,.1],ROHR)},f:h=>{const H=[1.0,-1.02,mi(3.35,2.1,h)];return{hip:[.05,1.2],kopf:-10,th:mi(-8,-18,h),fu:[[.42,-.78,.2]],ha:[H],ae:[.8,.4,-1],S:()=>[[0,-.9,4.0],[0,H[1],H[2]]],eins:1}}},
 lh_rudern:{...lh(),az:55,fest:()=>0,f:h=>({hip:[.52,1.12],th:58,fu:steh(.34),ha:[[.66,mi(-.52,-.22,h),mi(.86,1.42,h)]],ae:[.35,1,.8],kopf:-40})},
 kh_rudern:{...kh,az:62,seite:1,fest:N=>{bank(N,-1.35,1.15,.80);},f:h=>({hip:[.45,1.42],th:74,ver:-.42,fu:[[.42,.55,.2],[-.30,1.25,.98]],fw:[0,85],kn:[0,-1,-.6],ha:[[.30,mi(-.62,-.05,h),mi(.72,1.42,h)],[-.95,-.85,.92]],ae:[.2,1,.8],kopf:-44,nur:1,quer:90})},
 kabelrudern:{az:62,griff:.18,fest:N=>{N.q([0,.3,.62],[.62,1.6,.18],POLSTER).q([0,.3,.28],[.16,1.3,.5],ROHR).q([0,.3,.05],[.7,1.5,.1],ROHR);turm(N,0,-2.1,3.0);rolle(N,[0,-1.85,1.45]);N.q([0,-1.5,.95],[1.2,.1,.8],ROHR,rx(18))},f:h=>{const y=mi(-1.12,-.62,h);return{hip:[.3,1.1],th:mi(12,-6,h),fu:[[.36,-1.28,1.0]],fw:-62,kn:[0,-.2,1],ha:[[.17,y,1.55]],ae:[.5,1,-.3],S:()=>[[0,-1.85,1.45],[0,y,1.55]],eins:1}}},
 tbar:{az:64,fest:()=>0,f:h=>{const z=mi(.74,1.14,h),y=mi(-.66,-.52,h);return{hip:[.55,1.14],th:56,fu:steh(.55),ha:[[.17,y,z]],ae:[.4,1,.8],kopf:-64,tb:[y,z]}}},
 pullover:{az:60,griff:.55,fest:N=>{turm(N,0,-2.3,4.2);rolle(N,[0,-1.95,3.9])},f:h=>{const a=mi(38,-72,h)*G,H=[.66,-.35-1.12*Math.cos(a),2.0+1.12*Math.sin(a)];return{hip:[.3,1.15],th:mi(30,14,h),fu:steh(.32,.1),ha:[H],ae:[.8,.6,.1],S:()=>[[0,-1.95,3.9],[0,H[1],H[2]]],eins:1}}},
 hyper:{az:66,fest:N=>{const R=rx(40);N.q([0,.12,1.02],[.95,.24,.7],POLSTER,R).q([0,.55,.55],[.14,.14,1.3],ROHR,rx(20)).q([0,.75,.05],[1.0,1.8,.1],ROHR).q([0,1.05,.42],[.95,.1,.5],ROHR,rx(45))},f:h=>({hip:[.0,1.55],th:mi(98,44,h),fu:[[.3,.98,.72]],fw:46,kn:[0,-1,.5],koerper:[[.28,-.80,1.32]],ae:[1,-.2,-.6],kopf:-24})},
 // Schultern
 sd_lh:{...lh(),az:26,fest:()=>0,f:h=>({hip:[0,1.2],th:mi(-4,0,h),fu:steh(.4),ha:[[.88,mi(-.72,-.35,h),mi(2.32,3.62,h)]],ae:[.6,-.9,-1],dehn:1.7,kopf:mi(-6,0,h)})},
 sd_kh:{...kh,az:30,fest:N=>sitz(N,.0,.78,4,1.8),f:h=>({hip:[0,1.2],th:-3,fu:[[.45,-.85,.2]],ha:[[mi(1.35,.92,h),-.12,mi(2.25,3.6,h)]],ae:[1,0,-1],dehn:1.7})},
 arnold:{...kh,az:30,fest:N=>sitz(N,.0,.78,4,1.8),f:h=>({hip:[0,1.2],th:-3,fu:[[.45,-.85,.2]],ha:[[mi(.68,.92,h)+.5*Math.sin(Math.PI*h),mi(-.80,-.12,h),mi(2.28,3.6,h)]],ae:mi([.5,-.5,-1],[1,0,-1],h),dehn:1.7})},
 seitheben:{...kh,az:14,quer:90,fest:()=>0,f:h=>({hip:[0,1.2],th:4,fu:steh(),ha:[bogen(h,-62,4,-.12)],ae:[.2,1,-.2]})},
 seitheben_k:{az:12,griff:.12,fest:N=>{turm(N,-2.1,0,4.0);rolle(N,[-1.85,-.1,.32])},f:h=>{const H=bogen(h,-78,2,-.35);H[1]-=.22*(1-h);return{hip:[0,1.2],th:2,fu:steh(),ha:[H,[-1.0,-.15,1.15]],ae:[.2,1,-.2],S:()=>[[-1.85,-.45,.32],H],eins:1,nur:1}}},
 facepull:{az:58,seil:1,fest:N=>{turm(N,0,-2.5,4.0);rolle(N,[0,-2.2,2.75])},f:h=>{const H=[mi(.14,.86,h),mi(-1.5,-.72,h),mi(2.45,2.55,h)];return{hip:[.2,1.18],th:-4,fu:[[.34,-.2,.2],[-.34,.5,.2]],ha:[H],ae:[1,.4,.1],dehn:1.35,S:s=>[[0,-2.2,2.75],[s*H[0],H[1],H[2]]]}}},
 revfly:{az:122,fest:N=>{sitz(N,.05,.78);N.q([0,-.62,1.75],[.6,.16,1.1],POLSTER).q([0,-.95,1.7],[.24,.24,3.4],ROHR).q([0,-.75,3.35],[1.5,.7,.14],ROHR)},f:h=>{const a=mi(80,-14,h)*G,H=[.62+1.12*Math.cos(a)-.1*(1-h),-.02-1.12*Math.sin(a),2.0];return{hip:[.05,1.2],th:3,fu:[[.55,-.75,.2]],ha:[H],ae:[.3,.2,.4],hebel:s=>[[s*.5,-.55,3.3],[s*H[0],H[1],3.25],[s*H[0],H[1],1.75]]}}},
 // Bizeps
 curl_lh:{...lh({klein:1}),az:58,fest:()=>0,f:h=>({hip:[0,1.2],th:mi(2,-3,h),fu:steh(),ha:[curl(h,.58)],ae:[.1,1,-.6]})},
 curl_kh:{...kh,az:52,fest:()=>0,f:h=>({hip:[0,1.2],th:0,fu:steh(),ha:[curl(h,.84)],ae:[.1,1,-.6],quer:mi(80,10,Math.min(1,h*1.6))})},
 hammer:{...kh,az:62,fest:()=>0,f:h=>({hip:[0,1.2],th:0,fu:steh(),ha:[curl(h,.84)],ae:[.1,1,-.6],quer:90,kipp:mi(0,75,h)})},
 scott:{...sz,az:58,fest:N=>{sitz(N,.25,.78);const R=rx(38);N.q([0,-.62,1.55],[1.4,.16,.95],POLSTER,R).q([0,-.75,.7],[.16,.16,1.4],ROHR).q([0,-.4,.05],[.8,1.6,.1],ROHR)},f:h=>{const a=mi(-32,66,h)*G,E=[.42,-.78,1.66];return{hip:[.2,1.2],th:12,kopf:-10,fu:[[.6,-.35,.2]],ha:[[.42,E[1]-.62*Math.cos(a),E[2]+.62*Math.sin(a)]],ae:[0,-.6,-1]}}},
 curl_k:{az:52,griff:.6,fest:N=>{turm(N,0,-2.1,3.6);rolle(N,[0,-1.75,.32])},f:h=>{const H=curl(h,.46);return{hip:[.1,1.2],th:-3,fu:steh(.36,.1),ha:[H],ae:[.1,1,-.6],S:()=>[[0,-1.75,.32],[0,H[1],H[2]]],eins:1}}},
 konz:{...kh,az:30,nur:1,quer:0,fest:N=>bank(N,-.35,1.1,.80),f:h=>{const E=[.55,-.72,1.12],a=mi(-88,36,h)*G;return{hip:[.15,1.2],th:34,fu:[[.75,-.75,.2],[-.75,-.75,.2]],kn:[.5,-1,.2],ha:[[E[0]-.32*Math.max(0,Math.sin(a))-.05,E[1]-.45*Math.cos(a)*.6,E[2]+.60*Math.sin(a)+.12],[-.68,-.55,1.35]],ae:[.5,-.4,-1],nur:1,kopf:-14}}},
 // Trizeps
 tri_kabel:{az:52,griff:.42,fest:N=>{turm(N,0,-2.1,4.2);rolle(N,[0,-1.2,4.0]);N.q([0,-1.6,4.1],[.14,1.0,.14],ROHR)},f:h=>{const a=mi(42,-66,h)*G,H=[.36,-.42-.62*Math.cos(a),1.68+.62*Math.sin(a)];return{hip:[.1,1.18],th:10,fu:steh(.36,.1),ha:[H],ae:[.3,1,-.3],S:()=>[[0,-1.2,4.0],[0,H[1],H[2]]],eins:1}}},
 french:{...sz,az:70,fest:N=>bank(N,-.5,2.3,.80),f:h=>{const a=mi(92,12,h)*G,E=[.42,1.02,2.12];return{...liegt(.80),fu:[[.62,-.75,.2]],ha:[[.36,E[1]+.68*Math.cos(a),E[2]+.68*Math.sin(a)]],ae:[.2,.1,1]}}},
 tri_oh:{az:66,seil:1,fest:N=>{turm(N,0,2.1,4.2);rolle(N,[0,1.8,3.3])},f:h=>{const H=[mi(.30,.42,h),mi(.72,-.75,h),mi(2.75,3.65,h)];return{hip:[-.05,1.12],th:20,fu:[[.34,-.55,.2],[-.34,.6,.2]],ha:[H],ae:[.4,-.6,1],dehn:1.5,S:s=>[[0,1.8,3.3],[s*H[0],H[1],H[2]]]}}},
 dips_t:{az:42,fest:N=>holme(N),f:h=>({hip:[.05,mi(2.1,1.55,h)],th:4,fu:[[.24,.62,mi(1.25,.7,h)]],fw:70,kn:[0,-1,-.3],ha:[[.95,-.05,1.95]],ae:[.15,1,.1]})},
 // Beine
 squat:{...lh(),az:42,fest:()=>0,f:h=>kniebeuge(h,30,p=>({ha:[an(p.M,[.95,.40,1.58])],ae:[.4,.6,-1],bar:an(p.M,[0,.52,1.62])}))},
 frontsquat:{...lh(),az:42,fest:()=>0,f:h=>kniebeuge(h,14,p=>({ha:[an(p.M,[.52,-.62,1.62])],ae:[.5,-1,.1],bar:an(p.M,[0,-.68,1.60])}))},
 beinpresse:{az:66,fest:N=>{sitz(N,.25,.62,48,2.0);N.q([0,-1.0,1.28],[.14,2.7,.14],ROHR,rx(-38)).q([0,-.7,.05],[1.2,2.8,.1],ROHR).q([0,-1.85,.95],[.14,.14,1.9],ROHR)},f:h=>{const s=mi(0,.42,h),F=[.36,-.70+s*.79,1.74-s*.62];return{hip:[.22,.98],th:-44,fu:[F],fw:-128,kn:[.45,.2,1],ha:[[.72,.25,.85]],ae:[.6,1,-.2],D:[['platte',lage([0,F[1]-.22,F[2]+.17],rx(52))]]}}},
 hacken:{az:60,fest:N=>{N.q([0,1.1,1.75],[.16,.14,3.9],ROHR,rx(-22)).q([0,.2,.05],[1.3,2.4,.1],ROHR).q([0,-.62,.22],[1.2,.8,.12],ROHR,rx(18))},f:h=>{const a=-22,H=mi([.0,1.28],[-.0,.98],h),s=mi(0,.62,h),R=rx(a),o=add([0,.05,1.38],mul(R[2],-s));return{hip:[o[1],o[2]],th:a,fu:[[.38,-.66,.42]],fw:18,kn:[.25,-1,.3],ha:[an(lage(o,R),[.92,-.15,.80])],ae:[1,.5,0],D:[['schlitten',lage(o,R)]]}}},
 beinstrecker:{az:56,fest:N=>{sitz(N,.05,.92,8,1.7);N.q([0,-.42,.6],[.9,.1,.1],ROHR)},f:h=>{const a=mi(-86,-4,h)*G,K=[.34,-.52,1.32];return{hip:[.0,1.34],th:-8,fu:[[.34,K[1]-.52*Math.cos(a),K[2]+.52*Math.sin(a)]],fw:mi(0,-80,h),kn:[0,-.3,1],ha:[[.62,.1,1.1]],ae:[.7,1,0],D:[['rolle',lage([0,K[1]-.44*Math.cos(a)-.14*Math.sin(-a),K[2]+.44*Math.sin(a)+.16*Math.cos(a)])]],hebel:s=>[[s*.62,-.42,.98],[s*.62,K[1]-.44*Math.cos(a)-.14*Math.sin(-a),K[2]+.44*Math.sin(a)+.16*Math.cos(a)]]}}},
 bulgarian:{...kh,az:62,quer:90,fest:N=>{N.q([0,1.55,.62],[1.3,.55,.18],POLSTER).q([0,1.55,.28],[.9,.14,.54],ROHR)},f:h=>({hip:[mi(.28,.32,h),mi(1.14,.78,h)],th:mi(6,14,h),fu:[[.3,-.38,.2],[-.3,1.38,.92]],fw:[0,60],kn:[0,-1,mi(-.4,-.5,h)],haengt:.86,ae:[.1,1,0]})},
 ausfall:{...kh,az:62,quer:90,fest:()=>0,f:h=>({hip:[mi(.25,-.18,h),mi(1.2,.80,h)],th:mi(0,4,h),fu:[[.32,mi(.25,-.72,h),.2+.35*Math.sin(Math.PI*h)*(h<1?1:0)],[-.32,mi(.25,.62,h),mi(.2,.34,h)]],fw:[0,mi(0,52,h)],kn:[0,-1,-.1],haengt:.86,ae:[.1,1,0]})},
 rdl:{...lh(),az:55,fest:()=>0,f:h=>({hip:[mi(0,.62,h),mi(1.2,1.12,h)],th:mi(0,66,h),fu:steh(.32),ha:[[.62,mi(-.62,-.45,h),mi(1.36,.74,h)]],ae:[.4,1,.2],kopf:mi(0,-30,h)})},
 bb_liegend:{az:78,fest:N=>{bank(N,-1.75,.42,.86)},f:h=>{const a=mi(4,112,h)*G,K=[.3,.55,1.12];const F=[.3,K[1]+.52*Math.cos(a),K[2]+.52*Math.sin(a)],P=[0,K[1]+.44*Math.cos(a)-.17*Math.sin(a),K[2]+.44*Math.sin(a)+.17*Math.cos(a)];return{hip:[.05,1.40],th:88,fu:[F],fw:mi(80,190,h),kn:[0,.2,-1],ha:[[.62,-1.15,.72]],ae:[1,.2,0],kopf:-40,D:[['rolle',lage(P)]],hebel:s=>[[s*.62,.55,.9],[s*.62,P[1],P[2]]]}}},
 bb_sitzend:{az:58,fest:N=>{sitz(N,.05,.92,12,1.7);N.r([-.55,-.42,1.62],[.55,-.42,1.62],.12,POLSTER).q([.68,-.2,1.3],[.1,.1,.7],ROHR)},f:h=>{const a=mi(-4,-104,h)*G,K=[.34,-.52,1.32],P=[0,K[1]-.44*Math.cos(a)+.17*Math.sin(a),K[2]+.44*Math.sin(a)-.17*Math.cos(a)];return{hip:[.0,1.34],th:-10,fu:[[.34,K[1]-.52*Math.cos(a),K[2]+.52*Math.sin(a)]],fw:mi(-80,20,h),kn:[0,-.3,1],ha:[[.62,-.1,1.12]],ae:[.7,1,0],D:[['rolle',lage(P)]],hebel:s=>[[s*.68,-.42,.98],[s*.68,P[1],P[2]]]}}},
 hipthrust:{...lh(),az:62,fest:N=>{N.q([0,1.28,.70],[1.9,.62,.22],POLSTER).q([0,1.28,.3],[1.4,.16,.58],ROHR)},f:h=>{const a=mi(-52,-88,h),S=[1.12,1.18],hip=[S[0]-.86*Math.cos((90+a)*G),S[1]-.86*Math.sin((90+a)*G)+.18*h];return{hip,th:a,fu:[[.42,-.62,.2]],kn:[.1,-.6,1],ha:[[.72,hip[0]-.20,hip[1]+.52]],ae:[1,.6,0],kopf:mi(8,26,h)}}},
 abduktor:{az:14,fest:N=>sitz(N,.05,.86,8,1.8),f:h=>{const x=mi(.26,1.0,h);return{hip:[.0,1.28],th:-6,fu:[[x+.05*h,-.78,.42]],kn:[mi(.0,.9,h),-1,.6],ha:[[.72,.05,1.2]],ae:[.7,1,0],D:[-1,1].map(s=>['knie',lage([s*(x+.16),-.52,1.10],rz(s*mi(0,-32,h)))])}}},
 kickback:{az:64,fest:N=>{turm(N,0,-1.75,4.0);rolle(N,[.0,-1.4,.30]);N.r([-.6,-1.3,2.0],[.6,-1.3,2.0],.05,STAHL)},f:h=>{const a=mi(-12,52,h)*G,F=[.32,.12+.98*Math.sin(a),1.2-1.0*Math.cos(a)];return{hip:[.12,1.2],th:mi(14,26,h),fu:[F,[-.32,.05,.2]],fw:[mi(0,52,h),0],kn:[0,-1,-.2],ha:[[.38,-1.22,2.0]],ae:[.8,.6,-.6],kopf:-8,S:()=>[[0,-1.4,.30],F],eins:1}}},
 wade_st:{az:52,fest:N=>{N.q([0,-.18,.15],[1.4,.62,.30],ROHR);for(const s of[-1,1])N.q([s*1.35,.35,1.9],[.14,.14,3.8],ROHR);N.q([0,.35,3.75],[2.8,.14,.14],ROHR)},f:h=>{const w=mi(-22,34,h),z=mi(.36,.66,h);return{hip:[0,z+1.0],th:0,fu:[[.32,mi(.12,.04,h),z]],fw:w,ha:[[.86,-.40,z+2.02]],ae:[.8,.4,-1],D:[['schulter',lage([0,.0,z+2.02])]]}}},
 wade_si:{az:56,fest:N=>{sitz(N,.25,.92);N.q([0,-.70,.15],[1.4,.55,.30],ROHR)},f:h=>{const w=mi(-20,34,h),z=mi(.42,.72,h);return{hip:[.2,1.34],th:4,fu:[[.34,mi(-.48,-.56,h),z]],fw:w,kn:[0,-1,.8],ha:[[.55,-.55,z+.98]],ae:[.8,1,-.2],D:[['rolle',lage([0,-.42,z+.80])]]}}},
 // Bauch
 crunch_k:{az:58,seil:1,fest:N=>{turm(N,0,-2.75,4.2);rolle(N,[0,-1.2,4.0]);N.q([0,-1.95,4.1],[.14,1.6,.14],ROHR)},f:h=>{const p={hip:[.45,mi(.98,.92,h)],th:mi(12,32,h),vor:mi(0,24,h)};return{...p,fu:[[.32,1.05,.18]],fw:88,kn:[0,-1,-.6],kopf:mi(4,22,h),ha:[mi([.62,-.55,2.38],[.74,-.98,1.86],h)],ae:[.6,-.8,-1],S:s=>[[0,-1.2,4.0],mi([s*.62,-.55,2.38],[s*.74,-.98,1.86],h)]}}},
 beinheben:{az:48,fest:N=>klimm(N),f:h=>{const a=mi(-4,92,h)*G;return{hip:[.35,1.95],th:mi(0,-14,h),fu:[[.26,.35-1.0*Math.sin(a),1.95-1.0*Math.cos(a)]],fw:mi(20,-70,h),kn:[0,-1,.3],ha:[[.95,-.12,4.12]],ae:[1,.1,-1]}}},
 abroller:{az:64,fest:()=>0,f:h=>{const y=mi(-.85,-1.75,h);return{hip:[mi(.55,.05,h),mi(1.0,.86,h)],th:mi(52,76,h),fu:[[.32,1.12,.18]],fw:88,kn:[0,-1,-.8],ha:[[.36,y,.34]],ae:[.7,.4,.6],dehn:1.35,kopf:-36,D:[['rad',lage([0,y,.34],rx(360*h))]]}}},
};
function holme(N){for(const s of[-1,1]){N.r([s*.95,-.75,1.95],[s*.95,.75,1.95],.055,STAHL);for(const y of[-.7,.7])N.q([s*.95,y,.97],[.1,.1,1.9],ROHR);N.q([s*.95,0,.05],[.3,1.8,.1],ROHR)}}
function klimm(N){N.r([-1.75,-.12,4.12],[1.75,-.12,4.12],.05,STAHL);for(const s of[-1,1])N.q([s*1.75,-.12,2.1],[.14,.14,4.2],ROHR).q([s*1.75,0,.05],[.3,1.5,.1],ROHR)}
function bogen(h,a,b,y){const w=mi(a,b,h)*G;return[.62+1.08*Math.cos(w),y-.05,2.06+1.08*Math.sin(w)]}
function curl(h,x){const a=mi(-80,72,h)*G,E=[-.16-.12*h,1.62];return[x,E[0]-.60*Math.cos(a)-.18*(1-h),E[1]+.60*Math.sin(a)]}
function kniebeuge(h,vor,mehr){const p={hip:[mi(0,.50,h),mi(1.2,.68,h)],th:mi(3,vor,h),fu:[[.46,0,.2]],kn:[.42,-1,.1],kopf:mi(0,-vor*.6,h)};return{...p,...mehr({M:rumpfM(p)})}}
const rumpfM=p=>{const R=rx(p.th||0),x=p.ver||0,o=[x,p.hip[0],p.hip[1]];return mat(...R,sub(o,dreh(R,HU.map((v,i)=>i?v:0))))};
const TEIL={platte:()=>new Netz().q([0,0,0],[1.35,1.0,.12],ROHR).q([0,0,-.02],[1.15,.85,.14],SCHWARZ),
 schlitten:()=>new Netz().q([0,.78,.55],[.8,.16,1.75],POLSTER).q([.62,-.02,1.32],[.26,.95,.18],POLSTER).q([-.62,-.02,1.32],[.26,.95,.18],POLSTER).q([0,.92,.6],[1.5,.12,.3],ROHR),
 rolle:()=>new Netz().r([-.62,0,0],[.62,0,0],.12,POLSTER,20).r([-.72,0,0],[.72,0,0],.05,ROHR),
 knie:()=>new Netz().q([0,0,0],[.12,.42,.42],POLSTER).q([0,.3,-.25],[.08,.7,.08],ROHR),
 schulter:()=>new Netz().q([.66,0,0],[.36,.75,.16],POLSTER).q([-.66,0,0],[.36,.75,.16],POLSTER).q([.95,.35,0],[.9,.1,.1],ROHR).q([-.95,.35,0],[.9,.1,.1],ROHR),
 rad:()=>new Netz().r([-.55,0,0],[.55,0,0],.05,STAHL).d([-.09,0,0],[.09,0,0],[[0,.05],[0,.27],[.2,.32],[.8,.32],[1,.27],[1,.05]],SCHWARZ,32).d([-.10,0,0],[.10,0,0],[[0,.05],[0,.17],[1,.17],[1,.05]],BLAU,24)};
/* ---- Haltung ausrechnen ---- */
const ruhe=t=>{t-=Math.floor(t);const s=(a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)};return s(.06,.44)-s(.54,.94)};
const SITZT=new Set('hipthrust bank eng_bank schraeg_lh bank_kh schraeg_kh butterfly brustpresse latzug kh_rudern sd_kh arnold revfly scott konz french beinpresse beinstrecker bb_liegend bb_sitzend abduktor wade_si'.split(' ')); // im Sitzen und Liegen ist kein Platz für den Schwanz
export const DAUER=3.6,kennt=id=>Object.hasOwn(UEB,id);
/* ---- Häufige Fehler ----
   Je Übung zwei Fehler in derselben Reihenfolge wie FEHLER in index.html. Ein Fehler verändert die richtige Bewegung:
   m(p,h,zeit) ändert die Haltung aus f(h), h(h) nimmt einen anderen Teil des Wegs, f(h) ersetzt die Haltung ganz,
   x macht schneller, t(Anteil der Wiederholung) gibt den Weg selbst vor, b ist der Zeitpunkt für das Standbild (Anteil, sonst Ende der Bewegung). */
const und=(...f)=>(p,h,z)=>{for(const g of f)g(p,h,z)},neig=(a,b=0)=>(p,h)=>{p.th=(p.th||0)+a*h+b},huefte=(y,z)=>(p,h)=>{p.hip=[p.hip[0]+y*h,p.hip[1]+z*h]},hohl=v=>(p,h)=>{p.vor=(p.vor||0)+v*h};
const knieIn=x=>(p,h)=>{const k=p.kn||[0,-1,0];p.kn=[k[0]-x*h,k[1],k[2]]},ellb=a=>(p,h)=>{p.ae=mi(p.ae,a,h)},hand=d=>(p,h)=>{for(let k=0;k<3;k++)p.ha[0][k]+=d[k]*h},fest=g=>p=>g(p,1);
const sm=(a,b,t)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)},fall=t=>sm(.06,.44,t)-sm(.56,.66,t),wipp=t=>.5-.26*Math.cos(t*6*Math.PI),ungleich=(id,k)=>(p,h)=>{p.ha=[p.ha[0],sp(UEB[id].f(h*k).ha[0])]};
const FALSCH={
 bank:[{m:und(huefte(0,.24),neig(-15))},{m:und(hand([0,.42,0]),ellb([1,.3,-.45]))}],
 schraeg_lh:[{h:h=>.5*h},{m:und(hand([0,.25,.12]),ellb([1,.45,-.3]))}],
 bank_kh:[{h:h=>1.3*h},{m:ungleich('bank_kh',.45)}],
 schraeg_kh:[{m:und(hand([0,.3,.1]),ellb([1,.5,-.5]))},{m:fest(und(hohl(-18),huefte(-.1,0)))}],
 butterfly:[{m:neig(16)},{t:fall}],
 crossover:[{m:neig(22)},{h:h=>-.35+1.35*h,b:.02}],
 brustpresse:[{m:neig(16)},{h:h=>.5*h}],
 dips_b:[{h:h=>1.4*h},{m:(p,h,z)=>{p.fu[0][1]+=.5*Math.sin(z/DAUER*4*Math.PI)},b:.12}],
 liegestuetz:[{m:fest(und(huefte(0,-.2),neig(-14)))},{m:fest(und(huefte(0,.38),neig(14)))}],
 kreuzheben:[{m:(p,h)=>{p.vor=15*(1-h*.7);p.th-=8*(1-h)},b:.02},{m:(p,h)=>{p.ha[0][1]-=.4*Math.sin(Math.PI*h)+.25*(1-h)},b:.25}],
 klimmzug:[{m:(p,h,z)=>{const s=Math.sin(z/DAUER*4*Math.PI);p.fu[0][1]+=.55*s;p.hip=[p.hip[0]+.2*s,p.hip[1]]},b:.12},{h:h=>.15+.42*h}],
 latzug:[{m:neig(-30)},{m:(p,h)=>{p.ha[0][1]+=1.3*h;p.ha[0][2]+=.3*h+.55*Math.sin(Math.PI*h);p.th=mi(-8,12,h);p.kopf=-10-28*h}}],
 lh_rudern:[{m:neig(-32)},{m:fest(und(hohl(15),neig(-8)))}],
 kh_rudern:[{x:2,m:neig(-14)},{m:fest(und(hohl(13),neig(-8)))}],
 kabelrudern:[{m:(p,h)=>{p.th=mi(38,-30,h)}},{m:fest(ellb([1,.4,.5]))}],
 tbar:[{m:fest(und(hohl(15),neig(-8)))},{m:neig(-30)}],
 pullover:[{m:(p,h)=>{const S=an(rumpfM(p),SCH),H=p.ha[0];for(let k=1;k<3;k++)H[k]=S[k]+(H[k]-S[k])*(1-.4*h)}},{m:neig(24)}],
 hyper:[{m:und(neig(-26),hohl(-14))},{x:2.2}],
 sd_lh:[{m:und(neig(-26),huefte(-.2,0))},{m:hand([0,-.75,-.3])}],
 sd_kh:[{m:und(hohl(-20),neig(-10))},{h:h=>.45+.55*h,b:.02}],
 arnold:[{x:2.1},{m:und(neig(-16),hohl(-14))}],
 seitheben:[{x:1.8,m:neig(-18)},{h:h=>1.38*h}],
 seitheben_k:[{h:h=>1.4*h},{x:2,m:neig(-12)}],
 facepull:[{m:(p,h)=>{p.ha[0][2]-=.5*h;p.ae=[1,.4,-1]}},{m:neig(-24)}],
 revfly:[{t:fall},{m:neig(-16)}],
 curl_lh:[{m:und(neig(-20),huefte(-.12,0))},{m:und(ellb([.1,-.7,-.5]),hand([0,-.3,.2]))}],
 curl_kh:[{m:und(neig(-20),huefte(-.12,0))},{h:h=>.4+.6*h,b:.02}],
 hammer:[{x:1.6,m:und(neig(-20),huefte(-.12,0))},{m:(p,h)=>{p.quer=mi(90,10,h);p.kipp=0}}],
 scott:[{t:fall},{m:und(neig(-16),huefte(0,.12))}],
 curl_k:[{m:neig(-22)},{m:und(ellb([.1,-.7,-.5]),hand([0,-.3,.2]))}],
 konz:[{h:h=>.3+.45*h},{m:neig(-22)}],
 tri_kabel:[{m:(p,h)=>{p.ae=mi(p.ae,[.5,-.8,0],1-h);p.ha[0][2]+=.45*(1-h)},b:.02},{m:neig(24)}],
 french:[{m:fest(ellb([1,.1,.4]))},{m:hand([0,.5,-.1])}],
 tri_oh:[{m:und(neig(-30),hohl(-8))},{m:fest(ellb([1,-.3,.5]))}],
 dips_t:[{h:h=>1.4*h},{m:p=>{p.ae=[.9,.9,.2];p.th=26}}],
 eng_bank:[{m:p=>{p.ha[0][0]=.13}},{m:fest(ellb([1,-.25,-.8]))}],
 squat:[{m:knieIn(1.25)},{f:h=>kniebeuge(h,58,p=>({ha:[an(p.M,[.95,.40,1.58])],ae:[.4,.6,-1],bar:an(p.M,[0,.52,1.62])}))}],
 frontsquat:[{f:h=>kniebeuge(h,38,p=>({ha:[an(p.M,[.52,-.62,1.62])],ae:mi([.5,-1,.1],[.5,-.2,-1],h),bar:an(p.M,[0,-.68,1.60])}))},{m:knieIn(1.25)}],
 beinpresse:[{m:knieIn(1.3)},{h:h=>1.3*h,m:und(huefte(0,.1),neig(12))}],
 hacken:[{m:knieIn(1.1)},{h:h=>.5*h}],
 beinstrecker:[{x:1.8,m:und(huefte(0,.14),neig(-14))},{h:h=>.55*h}],
 bulgarian:[{m:knieIn(.9)},{m:neig(30)}],
 ausfall:[{m:(p,h)=>{p.fu[0][1]+=.42*h}},{m:neig(28)}],
 rdl:[{m:und(hohl(15),neig(-8))},{m:und(huefte(-.2,-.38),neig(-26))}],
 bb_liegend:[{m:und(huefte(0,.2),neig(12))},{t:fall}],
 bb_sitzend:[{m:neig(22)},{h:h=>.55*h}],
 hipthrust:[{h:h=>1.4*h},{h:h=>.5*h}],
 abduktor:[{t:fall},{m:neig(24)}],
 kickback:[{h:h=>1.45*h},{m:neig(30)}],
 wade_st:[{t:wipp},{m:(p,h)=>{const d=.2*(1-h);p.hip=[p.hip[0]+.12*(1-h),p.hip[1]-d];p.ha[0][2]-=d;p.D[0][1][14]-=d},b:.02}],
 wade_si:[{t:wipp},{h:h=>.45+.55*h,b:.02}],
 crunch_k:[{m:(p,h)=>{p.vor=0;p.hip=[p.hip[0]+.25*h,p.hip[1]-.22*h];p.th=12+30*h}},{m:(p,h)=>{p.vor=0;p.th=12;const H=mi([.62,-.55,2.38],[.5,-.75,1.45],h);p.ha=[H];p.S=s=>[[0,-1.2,4.0],[s*H[0],H[1],H[2]]]}}],
 beinheben:[{m:(p,h)=>{p.hip=[p.hip[0]-.4*h,p.hip[1]+.05*h];p.th=-24*h}},{h:h=>.62*h,m:p=>{p.th=0}}],
 abroller:[{m:und(huefte(0,-.26),neig(-8))},{m:(p,h)=>{p.hip=[.55-.1*h,1.0+.12*h];p.th=52+14*h}}],
};
export const fehlerDa=id=>Object.hasOwn(FALSCH,id)?FALSCH[id].length:0,standbild=(id,fe)=>{const F=fe!=null&&fe>=0&&FALSCH[id]&&FALSCH[id][fe];return F?F.b??.5:.27};

// Knochen mit Biegung um dieselbe Achse: rest [Anfang, Richtung, Achse, Länge] nach [a, b, Achse]
function knochen(rs,rd,rn,rl,a,b,n){const d=norm(sub(b,a)),N=norm(sub(n,mul(d,dot(n,d)))),C=kr(d,N),rN=norm(sub(rn,mul(rd,dot(rn,rd)))),rC=kr(rd,rN),k=len(sub(b,a))/rl,X=[0,1,2].map(j=>add(add(mul(d,rd[j]*k),mul(N,rN[j])),mul(C,rC[j])));return mat(...X,sub(a,add(add(mul(X[0],rs[0]),mul(X[1],rs[1])),mul(X[2],rs[2]))))}
function glied(S,T,l1,l2,pol,dehn){// Gelenk zwischen S und T, das Gelenk zeigt nach pol
 let v=sub(T,S),L=len(v),m=(l1+l2)*.995;if(L>m){const k=Math.min(L/m,dehn);l1*=k;l2*=k;m*=k;if(L>m){T=add(S,mul(v,m/L));v=sub(T,S);L=m}}
 L=Math.max(L,Math.abs(l1-l2)+.05);const d=norm(v),p=norm(sub(pol,mul(d,dot(pol,d)))),x=(l1*l1-l2*l2+L*L)/(2*L),y=Math.sqrt(Math.max(0,l1*l1-x*x)),K=add(S,add(mul(d,x),mul(p,y)));return[K,T,kr(d,p)]}
const LA=.75,SA=[.62,-.06,1.52],DA=mul([.60,-.10,-.44],1/.7507);
// Nichts geht durch den Körper: Rumpf, Kopf und Beine als einfache Formen. Hände, Hanteln, Stangen und Ellbogen, die hineinragen, rücken an die Oberfläche
export function koerperform(p,M,fu){const R=[[M[0],M[1],M[2]],[M[4],M[5],M[6]],[M[8],M[9],M[10]]],o=[M[12],M[13],M[14]],kc=add([0,0,1.66],um([0,-.23,.84],XA,(p.kopf||0)*G)),
  EL=[[[0,-.05,1.38],[.74,.60,.50]],[[0,0,.86],[.56,.46,.46]],[kc,[.48,.80,.62]]],KA=[],kn=p.kn||[0,-1,0];
 for(const i of[0,1]){const s=i?-1:1,Q=an(M,[HU[0]*s,HU[1],HU[2]]),[K,F]=glied(Q,fu[i],.52,.52,[(kn[0]||0)*s,kn[1],kn[2]],1.35);KA.push([Q,K,.31],[K,F,.21])}
 return(P,cl,beine=1)=>{let D=[0,0,0];const d0=sub(P,o),L=R.map(a=>dot(a,d0));
  for(const[c,r]of EL){const q=[0,1,2].map(k=>(L[k]-c[k])/(r[k]+cl)),n=len(q);if(n<1){const f=1/Math.max(n,.25)-1,d=dreh(R,[0,1,2].map(k=>(L[k]-c[k])*f));if(len(d)>len(D))D=d}}
  if(beine)for(const[a,b,r]of KA){const ab=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(P,a),ab)/dot(ab,ab))),C=add(a,mul(ab,t)),v=sub(P,C),l=len(v)||1e-6;if(l<r+cl){const d=mul(v,(r+cl-l)/l);if(len(d)>len(D))D=d}}
  return D}}
export const khAchse=(u,p,s)=>dreh(rmal(rz((p.quer??(typeof u.quer==='number'?u.quer:0))*s),ry(-(p.kipp||0)*s)),[1,0,0]);
function weiche(u,p,ha,stoss,fest){
 const stab=fest||u.st==='lh'||u.st==='sz'||u.st==='zug'||(u.griff&&(p.eins||u.griff>.2)&&!p.nur);ha=ha.map(v=>[...v]);
 for(let k=0;k<8;k++){
  for(const i of[0,1]){const s=i?-1:1,P=[[[0,0,0],.17]];
   if(u.st==='kh'&&(!p.nur||!i)){const a=dreh(rmal(rz((p.quer??(typeof u.quer==='number'?u.quer:0))*s),ry(-(p.kipp||0)*s)),[1,0,0]);for(const t of[-.5,-.3,.3,.5])P.push([mul(a,t),.25])}
   let D=[0,0,0];for(const[q,cl]of P){const d=stoss(add(ha[i],q),cl);if(len(d)>len(D))D=d}
   if(stab){ha[0]=add(ha[0],D);ha[1]=add(ha[1],D)}else ha[i]=add(ha[i],D)}
  if(stab&&!p.bar){let D=[0,0,0];const m=mul(add(ha[0],ha[1]),.5),r=norm(sub(ha[0],ha[1]));for(let x=-.9;x<=.91;x+=.15){const d=stoss(add(m,mul(r,x)),.06);if(len(d)>len(D))D=d}ha[0]=add(ha[0],D);ha[1]=add(ha[1],D)}}
 return ha}
export function haltung(id,zeit,fe){
 const u=UEB[id],F=fe!=null&&fe>=0&&FALSCH[id]?FALSCH[id][fe]:null,tt=zeit/DAUER,h=F&&F.t?F.t(tt-Math.floor(tt)):ruhe(tt*(F&&F.x||1)),p=(F&&F.f||u.f)(F&&F.h?F.h(h):h);if(F&&F.m)F.m(p,h,zeit);const M=rumpfM(p),paar=l=>l.length>1?l:[l[0],sp(l[0])],B=[];
 let ha=p.koerper?p.koerper.map(v=>an(M,v)):p.ha;const S=[SCH,sp(SCH)].map(v=>an(M,v));if(p.haengt)ha=S.map((s,i)=>[(i?-1:1)*p.haengt,s[1]-.04,s[2]-1.05]);ha=paar(ha);
 const fu=paar(p.fu),fw=Array.isArray(p.fw)?p.fw:[p.fw||0,p.fw||0],hand=[],stoss=koerperform(p,M,fu);if(!(p.S||p.haengt||p.koerper||p.fest))ha=weiche(u,p,ha,stoss,!!p.tb);if(p.tb)p.tb=[ha[0][1],ha[0][2]];
 for(const i of[0,1]){const s=i?-1:1;let ae=norm([p.ae[0]*s,p.ae[1],p.ae[2]]),[E,H,n]=glied(S[i],ha[i],.50,.60,ae,p.dehn||1.3);for(let k=0;k<3;k++){const d=stoss(E,.16,0);if(len(d)<.01)break;ae=norm(add(ae,mul(norm(d),.8)));[E,H,n]=glied(S[i],ha[i],.50,.60,ae,p.dehn||1.3)}const d=[DA[0]*s,DA[1],DA[2]],r=[SA[0]*s,SA[1],SA[2]],el=add(r,mul(d,.50)),rn=kr(d,[0,1,0]);hand[i]=H;
  B[1-i]=[knochen(r,d,rn,.50,S[i],E,n),knochen(el,d,rn,.60,E,H,n)];B[1-i][2]=B[1-i][1];
  const kn=p.kn||[0,-1,0],Q=an(M,[HU[0]*s,HU[1],HU[2]]),[K,F,m]=glied(Q,fu[i],.52,.52,[(kn[0]||0)*s,kn[1],kn[2]],1.35),v=[0,0,-1],b0=kr(v,[0,-1,0]),A=rx(fw[i]);
  // Faust um den Griff: x läuft den Griff entlang
  const F2=norm(sub(H,E)),gr=u.st==='kh'&&(!p.nur||!i)?dreh(rmal(rz((p.quer??(typeof u.quer==='number'?u.quer:0))*s),ry(-(p.kipp||0)*s)),[1,0,0]):p.gr?[p.gr[0]*s,p.gr[1],p.gr[2]]:Math.abs(F2[0])>.93?[0,1,0]:[1,0,0],FX=norm(sub(gr,mul(F2,dot(gr,F2)*.75))),FY=norm(kr(F2,FX)),FM=mat(FX,FY,kr(FX,FY),H);B[(1-i)+4]=[FM,FM,FM];
  B[i+2]=[knochen([0,0,0],v,b0,.5,Q,K,m),knochen([0,0,-.5],v,b0,.5,K,F,m),mat(...A,sub(F,dreh(A,[0,0,-1])))]}
 const w=dreh([[M[0],M[1],M[2]],[M[4],M[5],M[6]],[M[8],M[9],M[10]]],[0,0,1]);B[6]=pendel(rx(p.th||0),an(M,[0,.44,.80]),zeit,w[2]>.3&&!SITZT.has(id));
 return{h,p,M,B,hand,kopf:p.kopf||0,vor:p.vor||0,u}}
/* ---- Dieselbe Figur für Sticker, Startseite und „Dein Kilo“ ----
   Deren Bewegungen beschreiben Regler (heb, vorn, ell, vor, twist, H …) an einer gedachten Grundfigur mit kurzen Beinen. alt() sagt, wo dort Hände, Ellbogen, Füße und Kopf sind, figur() stellt Kilo mit Knochen auf diese Punkte. So greifen die Hände die Gegenstände. */
const gl=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},um=(p,a,w)=>{const c=Math.cos(w),s=Math.sin(w),k=kr(a,p),d=dot(a,p)*(1-c);return p.map((x,i)=>x*c+k[i]*s+a[i]*d)},XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1];
const starr=(c,p)=>{let r=sub(p,[0,0,1.7]);r[2]+=c.H;r=um(um(um(r,XA,c.salto*G),YA,c.roll*G),ZA,c.yaw*G);return add(r,[c.X,0,1.7+c.tief])};
function biege(c,p,q=c.q){const b=1+(1/Math.sqrt(q)-1)*1.5*Math.exp(-(((p[2]-.9)/1.3)**2));p=[p[0]*b,p[1]*b,p[2]*q];const z=gl(.25,2.2,p[2]);p=add(um(sub(p,[0,0,.35]),XA,c.vor*G*z),[0,0,.35]);p=um(p,ZA,c.twist*G*z);p[0]+=c.lean*Math.max(p[2],0)**1.5;return p}
function altArm(c,p,s){const n=s<0?'l':'r',S=[s*.62,-.06,1.52],D=[s*.60,-.10,-.44],L=len(D),d=mul(D,1/L),el=mul(d,L*.42);let r=sub(p,S);const u=dot(r,d)/L,w=gl(.18,.72,u);r=add(um(sub(r,el),XA,-c['ell'+n]*G*w),el);r=add(um(sub(r,el),YA,-s*c['hoch'+n]*G*w),el);const v=.35+.65*gl(-.25,.35,u);r=um(r,YA,-s*c['heb'+n]*G*v);r=um(r,XA,-c['vorn'+n]*G*v);r=um(r,ZA,-s*c['dreh'+n]*G*v);return starr(c,biege(c,add(r,S)))}
export const altKopf=(c,p)=>{let r=sub(p,[0,0,1.66]);const w=.55+.45*gl(0,1.1,r[2]);r=um(um(r,XA,c.kn*G*w),YA,c.ks*G*w);return starr(c,biege(c,add(r,[0,0,1.66+c.kz])))};
export const altHand=(c,s,q=[0,0,0])=>altArm(c,add([s*1.22,-.16,1.08],q),s);
export const altSchulter=(c,s)=>altArm(c,[s*.62,-.06,1.52],s);
// g Größe, h Höhe der Hüfte, l halbes Bein, k Kopf. voll steht wie beim Training, stick hat für kleine Bilder einen größeren Kopf
const ART={voll:{g:1,h:1.40,l:.50,k:.78},stick:{g:.87,h:1.08,l:.465,k:.76},geist:{g:.90,h:.88,l:.365,k:.70}};
// Der Kopf sitzt anders als bei der Grundfigur: was vor Mund oder Augen gehalten wird, rückt mit
export function rueck(c,p){const v=starr({...c,yaw:-c.yaw,roll:0,salto:0,X:0,tief:0,H:0},sub(p,[c.X,0,c.tief])),z=v[2]-c.H,o=gl(1.75,2.9,z),n=gl(1.0,.45,Math.abs(v[0]))*gl(-.35,-.75,v[1])*gl(1.55,1.95,z)*gl(3.2,2.7,z);if(Math.abs(c.roll)>60||Math.abs(c.salto)>60)return p;const a=c.yaw*G;return[p[0]+.24*n*Math.sin(a),p[1]-.24*n*Math.cos(a),p[2]-.22*o]}
// Startseite: c.arm sind die Arme des Gangs. Mit c.st (0 bis 1) kommt die Haltung eines Stickers dazu: Die Arme stehen dann zur Schulter wie bei der kleinen Figur, so greifen die Hände weiter die Gegenstände
export function figur(c,n,id){const K=ART[n],g=K.g,voll=n==='voll',q=1+(c.q-1)*.45,sink=(1-c.q)*1.52*.55*(voll?1.2:1),B=[],hand=[],ziel=[],schulter=[],kl=voll&&c.arm&&c.st>0?figur({...c,arm:null,st:0},'stick',id):null,
 fig=p=>mul(p,1/g),dre=v=>sub(starr(c,v),starr(c,[0,0,0])),o=fig(starr(c,[0,0,g*(K.h-.62)-sink])),M=mat(dre(XA),dre(YA),dre(ZA),o),W=m=>m.map((x,i)=>i%4===3?x:x*g),lok=p=>an(M,biege(c,p,q));
 for(const i of[0,1]){const s=i?-1:1,S=lok([SCH[0]*s,SCH[1],SCH[2]]),h0=altHand(c,s),e0=altArm(c,add([s*.62,-.06,1.52],mul([s*.60,-.10,-.44],.42)),s),s0=altArm(c,[s*.62,-.06,1.52],s);let T;
  if(c.arm){const a=c.arm[i],w=dre;T=add(S,add(add(mul(w(XA),a[0]*s),mul(w(YA),a[1])),mul(w(ZA),a[2])));if(kl)T=T.map((x,k)=>x+(S[k]+kl.ziel[i][k]-kl.schulter[i][k]-x)*c.st)}else if(voll){const w=dre;const r=sub(h0,s0),ax=dot(r,w(XA)),ay=dot(r,w(YA)),az=dot(r,w(ZA));T=add(S,add(add(mul(w(XA),ax*.42),mul(w(YA),ay*.75+.10)),mul(w(ZA),az*2.45)))}else{const v=rueck(c,h0);if(id==='heben'){const o=gl(.8,1.2,v[2]);v[0]+=(s*.72-v[0])*o;v[1]+=(-1.25-v[1])*o;v[2]=Math.min(v[2]+.12*o,1.72)}T=fig(v)} // die Hantel bleibt vor der Brust, unter dem Maul
  const mt=mul(add(s0,h0),.5),polA=dre([s*.14,1,-.25]),polS=add(mul(sub(e0,mt),4),dre([s*.45,.45,-.35])),pol=c.arm?kl?polA.map((x,k)=>x+(polS[k]-x)*c.st):polA:polS,[E,H,nn]=glied(S,T,.50,.60,pol,1.22),d=[DA[0]*s,DA[1],DA[2]],r=[SA[0]*s,SA[1],SA[2]],el=add(r,mul(d,.50)),rn=kr(d,[0,1,0]);hand[i]=mul(H,g);ziel[i]=T;schulter[i]=S;
  B[1-i]=[knochen(r,d,rn,.50,S,E,nn),knochen(el,d,rn,.60,E,H,nn)];B[1-i][2]=B[1-i][1];
  const F2=norm(sub(H,E)),gr=sub(altHand(c,s,[0,.1,0]),h0),FX=norm(sub(gr,mul(F2,dot(gr,F2)*.95))),FY=norm(kr(F2,FX)),FM=mat(FX,FY,kr(FX,FY),H);B[(1-i)+4]=[FM,FM,FM];
  const nl=i?'l':'r',fx=voll?.36:.36,F0=fig(starr(c,[s*fx*g,c['fy'+nl],.2*g+c['f'+nl]])),Q=lok([HU[0]*s,HU[1],HU[2]]),[Kn,F,m]=glied(Q,F0,K.l,K.l,dre([.25*s,-1,.1]),1.25),v=[0,0,-1],b0=kr(v,[0,-1,0]),kipp=Math.max(-40,Math.min(40,c['f'+nl]*90)),A=rmal([dre(XA),dre(YA),dre(ZA)],rx(kipp));
  B[i+2]=[knochen([0,0,0],v,b0,.5,Q,Kn,m),knochen([0,0,-.5],v,b0,.5,Kn,F,m),mat(...A,sub(F,dreh(A,[0,0,-1])))]}
 B[6]=pendel([dre(XA),dre(YA),dre(ZA)],lok([0,.44,.80]),c.zeit??performance.now()/1000,1);
 {const U_=(x,v)=>dre(um(um(v,XA,c.vor*G*.75),ZA,c.twist*G*.75)),o2=lok([0,0,1.45]),m=mat(U_(0,XA),U_(0,YA),U_(0,ZA),[0,0,0]),b=an(m,[0,0,1.45]);m.set(sub(o2,b),12);B[7]=[m,m,m]} // Umhang: hängt an den Schultern, ohne die schmale Taille mitzumachen
 return{M:W(M),B:B.map(l=>l.map(W)),hand,ziel,schulter,kg:K.k,q,g,kopf:p=>{let r=sub(p,[0,0,1.80]);r=[r[0]*K.k*.943,r[1]*K.k*1.087,r[2]*K.k];const w=.55+.45*gl(0,1.1,r[2]);r=um(um(r,XA,c.kn*G*w),YA,c.ks*G*w);return mul(lok(add(r,[0,0,1.66+c.kz])),g)}}}
// Was außer Kilo zu sehen ist: [Name des Netzes, Lage]
export function sachen(id,H){
 const{p,u,hand}=H,l=[['fest',lage([0,0,0])]],zw=(a,b,r='seil')=>{const d=sub(b,a),z=norm(d),x=norm(kr(Math.abs(z[2])<.9?[0,0,1]:[1,0,0],z));l.push([r,mat(x,kr(z,x),d,a)])};
 const m=mul(add(hand[0],hand[1]),.5);
 if(u.st==='lh'||u.st==='sz'||u.st==='zug')l.push([u.st==='zug'?'zug':'stange',lage(p.bar||m)]);
 if(u.st==='kh')for(const i of p.nur?[0]:[0,1]){const s=i?-1:1,q=p.quer??(typeof u.quer==='number'?u.quer:0);l.push(['kurz',lage(hand[i],rmal(rz(q*s),ry(-(p.kipp||0)*s)))])}
 if(u.griff){if(p.eins||u.griff>.2)l.push(['griff',lage(p.nur?hand[0]:m)]);else for(const i of[0,1])l.push(['griff',lage(hand[i])])}
 if(u.seil)for(const i of[0,1])l.push(['ende',lage(hand[i])]);
 if(p.S)for(const s of p.eins?[1]:[1,-1])zw(...p.S(s));
 if(p.hebel)for(const s of[-1,1]){const w=p.hebel(s);for(let i=1;i<w.length;i++)zw(w[i-1],w[i],'arm')}
 if(p.tb){const[y,z]=p.tb,a=[0,2.0,.08],d=norm(sub([0,y,z],a)),R=[[1,0,0],mul(d,-1),kr([1,0,0],mul(d,-1))];l.push(['tbar',mat(...R,[0,y,z])])}
 if(p.D)l.push(...p.D);return l}
export function netz(id,n,o){const u=UEB[id];
 if(n==='fest'){const N=new Netz();u.fest(N);matte(N,3.6,4.2);return N.fertig()}
 if(n==='stange')return(u.st==='sz'?stange(o.pl,1.15,.72):u.klein?stange(o.pl,1.5,1.05):stange(o.pl,1.85,1.25)).fertig();
 if(n==='zug')return new Netz().r([-1.25,0,0],[1.25,0,0],.045,STAHL).r([-1.3,0,0],[-.8,0,0],.06,SCHWARZ).r([.8,0,0],[1.3,0,0],.06,SCHWARZ).fertig();
 if(n==='kurz')return kurz(o.kh||1.3).fertig();if(n==='griff')return griff(u.griff).fertig();if(n==='ende')return seilende().fertig();
 if(n==='seil')return new Netz().r([0,0,0],[0,0,1],.022,SEIL,8).fertig();if(n==='arm')return new Netz().r([0,0,0],[0,0,1],.06,ROHR,12).fertig();
 if(n==='tbar'){const N=new Netz();N.r([0,-1.25,0],[0,2.4,0],.05,STAHL);N.r([-.3,0,0],[.3,0,0],.045,SCHWARZ);let y=-.80;const T=new Netz();for(const k of o.pl)y-=scheibe(T,-y,1,k,enge(o.pl,.42));for(let i=0;i<T.v.length;i+=3){const[a,b]=[T.v[i],T.v[i+1]],[c,d]=[T.n[i],T.n[i+1]];T.v[i]=b;T.v[i+1]=-a;T.n[i]=d;T.n[i+1]=-c}const k=N.v.length/3;for(const q of'vnCE')N[q].push(...T[q]);N.i.push(...T.i.map(x=>x+k));return N.fertig()}
 return TEIL[n]().fertig()}
const kam=new Map;
// Die Kamera sucht sich den Ausschnitt selbst: Kopf, Hände, Füße und Hantel sind am Anfang, in der Mitte und am Ende im Bild
export function kamera(id,hoch,alle){const s=id+hoch+(alle?'a':'');if(kam.has(s))return kam.get(s);const u=UEB[id],a=u.az*G,el=(u.el||12)*G,d=14,v=[Math.sin(a)*Math.cos(el),-Math.cos(a)*Math.cos(el),Math.sin(el)],r=norm(kr([0,0,1],v)),o=kr(v,r),B=[9,-9,9,-9];
 const nimm=(p,m)=>{const x=dot(p,r),y=dot(p,o);B[0]=Math.min(B[0],x-m);B[1]=Math.max(B[1],x+m);B[2]=Math.min(B[2],y-m);B[3]=Math.max(B[3],y+m)};
 for(const[t,fe]of[...[0,.16,.25,.34,.5].map(t=>[t]),...(alle?(FALSCH[id]||[]).flatMap((_,i)=>[0,.1,.2,.3,.4,.5,.6,.7,.8,.9].map(t=>[t,i])):[])]){const H=haltung(id,t*DAUER,fe);const w=v=>an(H.M,add([0,0,1.66],um([v[0]*.773,v[1]*.891,v[2]*.82],XA,H.kopf*G)));nimm(w([0,.05,1.1]),.72);for(const s of[-1,1]){nimm(w([s*.95,-.45,2.24]),.08);nimm(w([s*.98,.05,1.6]),.12)}nimm(w([0,-1.35,.45]),.12);nimm(an(H.M,[0,0,1.2]),.7);H.hand.forEach(p=>{nimm(p,u.st==='kh'?.52:.44);0});nimm([0,0,0],.08);H.B.slice(2,4).forEach(b=>nimm(an(b[2],[0,-.15,-1.05]),.26));
  if(u.st==='lh'||u.st==='sz'){const m=H.p.bar||mul(add(H.hand[0],H.hand[1]),.5),x=u.st==='sz'?.95:u.klein?1.3:1.5;for(const q of[-x,x])nimm([q,m[1],m[2]],.5)}if(H.p.S)nimm(mi(H.p.S(1)[1],H.p.S(1)[0],u.zug??.75),.1)}
 const b=Math.max(B[1]-B[0],(B[3]-B[2])/hoch)*1.04,x=(B[0]+B[1])/2+Math.min(.06*b,(b-B[1]+B[0])/4),y=(B[2]+B[3])/2,z=add(mul(r,x),mul(o,y)),K={ort:add(z,mul(v,d)),ziel:z,mm:36*d/b};kam.set(s,K);return K}
// Faust: runde Tatze, die Finger liegen als Wülste um den Griff
export function faust(hs=0){const g=1+hs*.28,J=36,K=36,v=[],i=[];for(let j=0;j<=J;j++){const a=Math.PI*j/J,x=-Math.cos(a),r=Math.pow(Math.sin(a),.62),f=1+.17*(Math.abs(Math.cos(x*2*Math.PI))**.6-.7)*(1-x**6);for(let k=0;k<K;k++){const w=k/K*2*Math.PI;v.push(x*.27*g,Math.cos(w)*r*.205*f*g,Math.sin(w)*r*.215*f*g)}}
 for(let j=0;j<J;j++)for(let k=0;k<K;k++){const a=j*K+k,b=j*K+(k+1)%K,c=a+K,d=b+K;if(!hs||[a,b,c,d].every(q=>v[q*3+2]<.150))i.push(a,b,c,b,d,c)}
 const m=new Int8Array(v.length/3*8);if(hs)for(let q=7;q<m.length;q+=8)m[q]=8;return{v:Float32Array.from(v),i:Uint16Array.from(i),m,kurz:v.filter((_,q)=>q%3===0).map(()=>.55),frei:null,no:null}}
// Der sitzende Körper hat unten breite Schenkel. Hier kommen eigene Beine dazu, deshalb wird die Hüfte schmal: Umfang je Höhe und Richtung messen und auf ein Oval bringen
const ZE=16,RI=32,oval=(w,z)=>{const c=Math.cos(w)/.86,s=Math.sin(w)/.74,t=Math.max(0,Math.min(1,z/.72));return Math.sqrt(1-(1-t)**2.4*.9)/Math.hypot(c,s)};
export function taille(v){const T=new Float32Array((ZE+1)*RI);for(let k=0;k<v.length;k+=3){const z=Math.round(v[k+2]/.08);if(z<0||z>ZE)continue;const w=Math.round((Math.atan2(v[k+1],v[k])/(2*Math.PI)+1)*RI)%RI,r=Math.hypot(v[k],v[k+1]);if(r>T[z*RI+w])T[z*RI+w]=r}
 for(let n=0;n<2;n++){const S=T.slice();for(let z=0;z<=ZE;z++)for(let w=0;w<RI;w++)T[z*RI+w]=(S[z*RI+w]*2+S[z*RI+(w+1)%RI]+S[z*RI+(w+RI-1)%RI])/4}return T}
export function schlank(v,T){const o=new Float32Array(v);for(let k=0;k<v.length;k+=3){const z=v[k+2];if(z>1.2)continue;const w=Math.atan2(v[k+1],v[k]),p=(w/(2*Math.PI)+1)*RI,q=Math.max(0,z/.08),a=Math.floor(p),b=Math.min(ZE-1,Math.floor(q)),f=p-a,g=Math.min(1,q-b),t=(y,x)=>T[y*RI+x%RI],r=(t(b,a)*(1-f)+t(b,a+1)*f)*(1-g)+(t(b+1,a)*(1-f)+t(b+1,a+1)*f)*g;
  let s=Math.min(1,oval(w,z)/Math.max(r,.05));const u=Math.max(0,Math.min(1,(1.2-z)/.45));s=1+(s-1)*u*u*(3-2*u);o[k]*=s;o[k+1]*=s}return o}
// Beine: ein Netz für beide, Hüfte bei 0, Knie bei -.5, Knöchel bei -1, der Fuß zeigt nach -y
// hose: 1 kurze, 2 lange Hosenbeine über dem Bein
export function bein(hose=0){const K=40,v=[],i=[],RI=[[.10,.0],[.06,.16],[-.02,.27],[-.14,.33],[-.28,.335],[-.42,.30],[-.54,.275],[-.66,.262],[-.78,.258],[-.86,.268],[-.93,.285],[-1.0,.30],[-1.07,.30],[-1.13,.28],[-1.17,.22],[-1.19,.12],[-1.195,0]],L=[];
 for(let j=0;j<RI.length-1;j++)for(let t=0;t<3;t++){const a=RI[Math.max(0,j-1)],b=RI[j],c=RI[j+1],d=RI[Math.min(RI.length-1,j+2)],f=t/3,s=k=>b[k]+.5*f*(c[k]-a[k]+f*(2*a[k]-5*b[k]+4*c[k]-d[k]+f*(3*(b[k]-c[k])+d[k]-a[k])));L.push([s(0),Math.max(0,s(1))])}L.push(RI.at(-1));
 if(hose){const u=hose>1?-.95:-.46;for(let j=L.length;j--;)if(L[j][0]<u-.03)L.splice(j,1);const e=L.at(-1);for(const q of L)q[1]+=hose>1?.045+.03*Math.max(0,-q[0]-.5):.05+.05*Math.max(0,-q[0]);L.push([e[0]-.012,e[1]-.02],[e[0]+.03,e[1]-.05])}
 for(const[z,r]of L){const f=Math.max(0,Math.min(1,(-.80-z)/.24)),g=f*f*(3-2*f);for(let k=0;k<K;k++){const w=k/K*2*Math.PI,x=Math.cos(w),y=Math.sin(w);v.push(x*r*(1+.06*g),y*r*(1+(y<0?.62:.05)*g)-.05*g,z)}}
 for(let j=0;j<L.length-1;j++)for(let k=0;k<K;k++){const a=j*K+k,b=j*K+(k+1)%K,c=a+K,d=b+K;i.push(a,c,b,b,c,d)}
 const n=v.length/3,m=new Int8Array(n*8);return{kurz:v.filter((_,q)=>q%3===2).map(z=>1-.72*Math.max(0,Math.min(1,(-.93-z)/.08))),v:Float32Array.from(v),i:Uint16Array.from(i),m,frei:null,no:null}}

// Schwanz: hängt an der Hüfte und pendelt, die Spitze ist dunkel wie die Hufe
export function schwanz(){const K=14,v=[],i=[],L=[[.05,0],[.02,.075],[-.10,.070],[-.30,.058],[-.55,.050],[-.80,.046],[-1.00,.05],[-1.10,.085],[-1.20,.105],[-1.32,.10],[-1.44,.07],[-1.52,.02],[-1.53,0]];for(const[z,r]of L)for(let k=0;k<K;k++){const w=k/K*2*Math.PI;v.push(r*Math.cos(w),r*Math.sin(w)+.16*Math.sin(Math.min(1,-z/.9)*Math.PI*.55),z)}
 for(let j=0;j<L.length-1;j++)for(let k=0;k<K;k++){const a=j*K+k,b=j*K+(k+1)%K,c=a+K,d=b+K;i.push(a,c,b,b,c,d)}const n=v.length/3;return{v:Float32Array.from(v),i:Uint16Array.from(i),m:new Int8Array(n*8),kurz:Array.from({length:n},(_,q)=>{const z=v[q*3+2];return z<-1.02?3.4:.8}),frei:null,no:null}}
// Der Schwanz hängt in drei Gliedern nach unten und schwingt nach: je weiter unten, desto später und weiter. R ist die Lage des Rumpfs, er zieht nur den Ansatz mit
const pendel=(R,o,t,an)=>{const g=an?.62:0,l=[],GE=[0,-.5,-.94];let p=o;
 for(let k=0;k<3;k++){const mit=[.55,.2,0][k],W=rmal(rx((16+7*k)+(4+3*k)*Math.sin(t*1.25-.7*k)),ry((7+6*k)*Math.sin(t*1.75-.8*k))),A=[0,1,2].map(i=>norm(mi(W[i],dreh(R,W[i]),mit)));
  if(k)p=sub(add(p,mul(l[k-1].A[2],GE[k]*g)),mul(A[2],GE[k]*g));l.push({A,m:mat(mul(A[0],g),mul(A[1],g),mul(A[2],g),p)})}
 return l.map(x=>x.m)};
