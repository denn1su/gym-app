/* Kilo in 3D. Zeichnet die Figur mit WebGL 2 auf dem Gerät: Fell in Schichten, Muskeln, Kleidung, Farben und die Bewegung und Gegenstände aller Sticker.
   Eine gemeinsame unsichtbare Leinwand für alle, das Bild wird in die Leinwände der Seite kopiert. index.html lädt die Datei erst, wenn ein Kilo zu sehen ist.
   Ohne WebGL 2 oder ohne die Dateien bleibt es bei den fertigen Bildern. Woher die Dateien kommen, steht in UEBERGABE.md unter „Kilo in 3D“. */
const ORT=new URL('img/kilo/3d/',import.meta.url).href,STAND='6';
// Bewegung der Figur: Körper, Kopf und Arme werden im Vertex-Shader gebogen. Die Regler heißen wie in den Bewegungsdateien.
const VERF=`
uniform float q,vor,twist,lean,fl,fr,hub,X,tief,yaw,roll,salto,kn,ks,kz,fyl,fyr;uniform vec4 al,ar;uniform float hol,hor;uniform int teil;
// Beim Vormachen einer Übung (ueb): Lage des Rumpfs, je Arm und Bein drei Knochen, Größe des Kopfs
uniform int ueb;uniform mat4 mb,b0,b1,b2;uniform float kg,fa;
float gl3(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
vec3 dr(vec3 P,vec3 a,float w){float c=cos(w);return P*c+cross(a,P)*sin(w)+a*dot(a,P)*(1.-c);}
vec3 welt(vec3 P){
 float b=1.+(1./sqrt(q)-1.)*1.5*exp(-pow((P.z-.9)/1.3,2.));P=vec3(P.xy*b,P.z*q);
 float w=1.-gl3(.20,.95,P.z),u=w*gl3(-.05,.40,-P.x),v=w*gl3(-.05,.40,P.x);P.y+=u*fyl+v*fyr;
 float z=gl3(.25,2.2,P.z);P=dr(P-vec3(0,0,.35),vec3(1,0,0),vor*z)+vec3(0,0,.35);P=dr(P,vec3(0,0,1),twist*z);P.x+=lean*pow(max(P.z,0.),1.5);
 float f=1.-gl3(.15,.75,P.z);P.z+=f*(fl*gl3(0.,.4,-P.x)+fr*gl3(0.,.4,P.x));P.z+=hub;
 vec3 m=vec3(0,0,1.7);if(salto!=0.)P=dr(P-m,vec3(1,0,0),salto)+m;if(roll!=0.)P=dr(P-m,vec3(0,1,0),roll)+m;if(yaw!=0.)P=dr(P-m,vec3(0,0,1),yaw)+m;P+=vec3(X,0,tief);return ueb==1?(mb*vec4(P,1)).xyz:P;}
vec3 kno(vec3 P,float s){float a,b=0.;if(teil>3){a=gl3(-.36,-.64,P.z);b=gl3(-.86,-1.02,P.z);}else{vec3 d=vec3(s*.7992,-.1332,-.5861);vec3 r=P-vec3(s*.62,-.06,1.52);float u=dot(r,d);a=gl3(.38,.62,u);}vec4 q=vec4(P,1);vec3 A=(b0*q).xyz,B=(b1*q).xyz;return mix(mix(A,B,a),(b2*q).xyz,b);}
vec3 kp(vec3 P){vec3 r=P-vec3(0,0,1.80);if(ueb==1)r*=kg*vec3(.943,1.087,1.);float w=.55+.45*gl3(0.,1.1,r.z);r=dr(r,vec3(1,0,0),kn*w);r=dr(r,vec3(0,1,0),ks*w);return welt(r+vec3(0,0,1.66+kz));}
vec3 ap(vec3 P,float s,vec4 a,float ho){vec3 S=vec3(s*.62,-.06,1.52),d=vec3(s*.60,-.10,-.44);float L=length(d);d/=L;vec3 r=P-S,el=d*L*.42;float u=dot(r,d)/L,w=gl3(.18,.72,u);
 r=dr(r-el,vec3(1,0,0),-a.z*w)+el;if(ho!=0.)r=dr(r-el,vec3(0,1,0),-s*ho*w)+el;float w2=.20+.80*gl3(-.20,.40,u);r=dr(r,vec3(0,1,0),-s*a.x*w2);r=dr(r,vec3(1,0,0),-a.y*w2);r=dr(r,vec3(0,0,1),-s*a.w*w2);return welt(r+S);}
vec3 form(vec3 P){if(ueb==1&&teil>1)return kno(P,teil==2?-1.:1.);return teil==0?welt(P):teil==1?kp(P):teil==2?ap(P,-1.,al,hol):teil==3?ap(P,1.,ar,hor):P;}
`;
const MULDE=`
uniform highp sampler2DShadow dach;uniform mat4 dachM;out float vA;
float mulde(vec3 P,vec3 N){vec3 s=(dachM*vec4(P+N*.10,1)).xyz*.5+.5;float a=0.;for(int i=0;i<16;i++){float r=.085*sqrt((float(i)+.5)/16.),t=float(i)*2.4;a+=texture(dach,vec3(s.xy+r*vec2(cos(t),sin(t)),s.z-.006));}
 float b=smoothstep(-.05,.75,P.z);return mix(.16,1.,a/16.)*mix(.40,1.,b+(1.-b)*clamp(N.z*.6+.2,0.,1.));}
`;
const LICHT=`in float vA;

uniform highp sampler2DShadow schatten;uniform mat4 lampe;uniform vec3 auge;uniform vec3 himmel;
float hell(vec3 P,vec3 N){vec4 q=lampe*vec4(P+N*.05,1);vec3 s=q.xyz*.5+.5;if(s.z>1.)return 1.;float a=0.;for(int i=0;i<12;i++){float r=.004+.024*sqrt(float(i)/12.),t=float(i)*2.4;a+=texture(schatten,vec3(s.xy+r*vec2(cos(t),sin(t)),s.z-.004));}return a/12.;}
const vec3 L1=normalize(vec3(-3.8,-5.2,4.7)),L2=normalize(vec3(4.5,-4.5,.7)),L3=normalize(vec3(3.2,3.6,3.1)),L4=normalize(vec3(-3.8,3.2,1.7));
const vec3 F1=vec3(1,.955,.88)*2.35,F2=vec3(.85,.9,1)*.30,F3=vec3(.88,.94,1)*1.15,F4=vec3(.84,.9,1)*.7;
uniform sampler2D szene;uniform vec4 raumT;uniform vec2 bildT;uniform float licht;
// Startseite: hinter den Hanteln verschwinden. raumT: nah, fern, Größe des Kilos, an oder aus
bool verdeckt(){if(raumT.w<.5)return false;float t=raumT.z/gl_FragCoord.w;return t>raumT.x+(raumT.y-raumT.x)*texture(szene,vec2(gl_FragCoord.x,bildT.y-gl_FragCoord.y)/bildT).r+.02;}
vec3 ton(vec3 c){c*=.92*licht;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
const VF=`#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 w;layout(location=3)in float mu;
${VERF}${MULDE}
uniform mat4 kam;uniform float laenge,lagen,um;
out vec3 vP,vN,vR,vRn,vT,vB;out float vH,vM,vO;
void main(){vO=w.w;
 float h=(float(gl_InstanceID)+1.)/lagen,L=laenge*w.w;
 vec3 ri=normalize(n+w.xyz+vec3(0,-.05,-.60)*.8);ri-=n*min(0.,dot(ri,n)-.35);
 vec3 P=p+n*um;
 vec3 t=normalize(abs(n.z)<.9?cross(n,vec3(0,0,1)):cross(n,vec3(1,0,0))),b=cross(n,t);
 vec3 A=form(P),B=form(P+t*.02),C=form(P+b*.02);
 vT=(B-A)*50.;vB=(C-A)*50.;vN=normalize(cross(B-A,C-A));vA=mulde(A,vN);vP=A;vR=p;vRn=n;vH=h;vM=mu;gl_Position=kam*vec4(A,1);}`;
const FF=`#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
in vec3 vP,vN,vR,vRn,vT,vB;in float vH,vM,vO;out vec4 aus;
${LICHT}
uniform sampler3D faser;uniform sampler2D gesicht;uniform float um;const float uGlatt=0.;const vec3 TUSCHE=vec3(.055,.05,.075);
float stufe(float x,float k){float w=fwidth(x)*1.2+.004;return smoothstep(k-w,k+w,x);}uniform int teil,art,nr;uniform float lagen,fein,zeit,schaerfe;uniform vec3 f0,f1,f2,bauch,mitte;uniform vec4 fleck;
vec3 bunt(float h){vec3 a=mod(vec3(0,8,4)+h*12.,12.);return .55-.45*max(vec3(-1),min(min(a-3.,9.-a),vec3(1)));}
vec3 raum(vec3 R,float ra){float w=mix(.02,.5,ra);vec3 c=mix(vec3(.10,.10,.12),vec3(.62,.70,.85),smoothstep(-w-.1,w+.5,R.z));
 c+=F1*1.15*smoothstep(.80-w*.6,.90+w*.1,dot(R,L1))+F2*2.*smoothstep(.72-w*.6,.88,dot(R,L2))+F3*.8*smoothstep(.70-w*.6,.9,dot(R,L3))+F4*.8*smoothstep(.70-w*.6,.9,dot(R,L4));return c;}
// Geschnitzte Fellsträhnen: Höhe im Ruhekörper, entlang des Strichs gestreckt
float lin(float x){return pow(.5+.5*cos(x),1.6);}
float str(vec3 q,vec3 n){float w=1.5*sin(q.z*2.3+q.x*1.7)+.9*sin(q.z*5.1+q.y*2.9+q.x*3.)+.5*sin(q.z*11.+q.x*5.)+2.4*texture(faser,q*vec3(.8,.8,.3)).b+.8*texture(faser,q*vec3(2.6,2.6,.8)+.2).r,wx=n.y*n.y,wy=n.x*n.x+.0001;
 float a=lin((q.x+.23*q.y)*58.+w)*.7+lin((q.x-.2*q.y)*131.+w*2.1+1.)*.3,b=lin((q.y-.31*q.x)*61.+w*1.1+2.)*.7+lin((q.y+.2*q.x)*127.+w*2.3)*.3;return (a*wx+b*wy)/(wx+wy);}
void main(){
 if(verdeckt())discard;
 if(vO<-.3)discard; // unter Kleidung gibt es keinen Körper, so kann nichts durch den Stoff stoßen
 if(um>0.){aus=vec4(TUSCHE,1);return;}
 vec3 N=normalize(vN),V=normalize(auge-vP),g=vec3(0);float mk=0.,wa=0.;vec2 xz=vR.xz-mitte.xz;
 if(teil==1&&vRn.y<-.05){float sx=sign(xz.x),fa=1.-smoothstep(-.28,-.06,vRn.y);vec4 c=texture(gesicht,vec2((xz.x+.9)/1.8,(1.8-xz.y)/1.8));mk=c.a*fa;g=pow(c.rgb/max(c.a,.01),vec3(2.2));wa=smoothstep(.15,.5,g.b-6.*max(g.r,g.g));mk*=1.-wa;wa*=c.a*2.5;}
 float bf=0.;if(teil==9&&vRn.y<-.05){float r=length(vec2(xz.x/fleck.x,(xz.y-fleck.y)/(xz.y>fleck.y?fleck.w:fleck.z)));bf=1.-smoothstep(.97,1.0,r);}
 vec3 tr=normalize(abs(vRn.z)<.9?cross(vRn,vec3(0,0,1)):cross(vRn,vec3(1,0,0))),br=cross(vRn,tr);
 float mi=texture(faser,vR*1.1+.3).b,gro=texture(faser,vR*.31).b;
 // Farbe. art 1 bis 6 sind die besonderen: Metall, Eis, Lava, Galaxie, Regenbogen, Diamant
 vec3 far=max(pow(f1,vec3(1.42))*.66,vec3(.014,.016,.022)),glut=vec3(0);float metall=0.;
 if(art==1){far=mix(f1*.62,f2*.8,.22);metall=1.;}
 if(art==2||art==6){far=mix(f1*.70,f2*.85,.35*mi);}
 if(art==3){float v=abs(sin(vR.x*6.2+2.2*sin(vR.z*3.7+vR.y*2.)+.5)+sin(vR.z*7.+1.8*sin(vR.x*4.6+vR.y*3.)+1.));float q=max(0.,1.-v*3.);glut=vec3(1.,.16+.20*q,.02)*q*(1.1+.5*sin(zeit*2.+vR.x*4.+vR.z*3.));}
 if(art==4){float m=.5+.5*sin(vR.x*3.5+1.7*sin(vR.z*4.6)+1.),z=.5+.5*sin(vR.z*4.2-2.*sin(vR.x*2.9)+vR.y*2.);far=mix(vec3(.020,.012,.13),vec3(.30,.03,.42),m*z)+vec3(0,.05,.18)*(1.-m)*z;}
 if(art==5)far=pow(bunt(fract(vR.z*.42+vR.x*.10-zeit*.12)),vec3(1.6))*.75;
 if(art==6){far*=.75+.5*bunt(fract(vR.x*.6+vR.z*.5+zeit*.08));metall=.35;}
 if(art==2||art==4||art==6){vec3 z=floor(vR*17.),e=fract(vR*17.)-.5;float h=fract(sin(dot(z,vec3(127.1,311.7,74.7)))*43758.5);if(h>.955)glut+=vec3(1.1)*max(0.,1.-dot(e,e)*7.)*(.35+.65*sin(zeit*3.+h*900.));}
 vec3 basis=mix(far,vec3(.68,.665,.63),bf);basis=mix(basis,mix(basis,vec3(.80,.14,.24),.50),wa*.62);
 float ze=0.;
 if(teil==1){vec3 l=vR-vec3(0,0,1.62);ze=1.-stufe(min(length((l-vec3(0,-.90,.64))/vec3(.68,.56,.54)),length((vec3(abs(l.x),l.yz)-vec3(.90,-.06,1.305))/vec3(.23,.12,.11))),1.);vec3 he=vec3(.78,.47,.24);float nu=1.-stufe(length((vec3(abs(l.x),l.yz)-vec3(.34,-1.15,.85))/vec3(.115,.12,.068)),1.);he=mix(he,TUSCHE*1.6,nu);basis=mix(basis,he,ze);}
 float du=nr==4||nr==5?1.-smoothstep(-.92,-.42,vR.z):nr==6||nr==7?.9:nr==8?1.-smoothstep(-1.1,-.9,vR.z):0.;basis=mix(basis,basis*vec3(.30,.32,.42),du);
 glut*=1.-max(bf,ze*.7);metall*=1.-max(bf,ze*.7);
 // Strähnen als Relief, im Gesichtsaufdruck und auf dem Maul flacher
 float e=.004,h0=str(vR,vRn),st=(1.-smoothstep(.2,.6,mk))*mix(1.,.45,ze)*smoothstep(1.,.75,abs(vRn.z));
 st*=1.-smoothstep(.25,.9,fwidth(vR.x+vR.y)*58.);st*=.35+1.1*gro;st*=uGlatt;vec3 gf=vec3(str(vR+vec3(e,0,0),vRn)-h0,str(vR+vec3(0,e,0),vRn)-h0,str(vR+vec3(0,0,e),vRn)-h0)/e;
 N=normalize(N-(dot(gf,tr)*normalize(vT)+dot(gf,br)*normalize(vB))*.020*st);
 // Bemalung: Tiefen dunkler, Grate heller, unten und hinten etwas dunkler
 float mul=clamp(vM,-1.,1.);basis*=mul>0.?1.-.58*mul:1.-.14*mul;
 
 vec3 c=basis;float rau=.50,spi=.42;
 if(mk>.02){c=mix(c,g,smoothstep(.25,.6,mk));float k=smoothstep(.3,.6,mk);rau=mix(rau,.16,k);spi=mix(spi,1.,k);
}
 float mu2=clamp(vO,0.,1.),s=1.,d1=dot(N,normalize(vec3(-.72,-.42,.56))),x=d1+(mu2-.8)*.35;
 float hl=stufe(x,.02)*stufe(vA,.42),gz=stufe(x,.80)*hl;
 vec3 sch=c*vec3(.22,.24,.40),lic=c*1.32+.018;vec3 o=mix(sch,c,hl);o=mix(o,lic,gz*(1.-smoothstep(.3,.6,mk)));
 if(metall>0.){float w=(vR.x+vR.z*.55+.4)-mod(zeit*.9,7.)+1.6;o+=metall*f2*.5*exp(-w*w*28.);}
 o+=glut;
 aus=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),1);}`;
// Alles ohne Fell: Gegenstände, Kleidung, Schmuck. modus 0 fester Gegenstand, 1 Gegenstand am Körper, 2 Kleidung, 3 Netz, das sich verformt
const VD=`#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 w;layout(location=3)in float mu;layout(location=4)in vec4 cr;layout(location=5)in vec3 mt;layout(location=6)in vec3 p2;layout(location=7)in vec3 n2;
${VERF}${MULDE}
uniform mat4 kam,ding;uniform mat3 dn;uniform int modus;uniform float mischung,um;
out vec3 vP,vN,vR,vRn;out float vW,vM;out vec4 vC;out vec3 vE;
void main(){vR=p;vRn=n;vW=w.x;vM=mu;vC=cr;vE=mt;
 if(modus==0){vN=normalize(dn*n);vP=(ding*vec4(p,1)).xyz+vN*um;}
 else if(modus==3){vN=normalize(mix(n,n2,mischung));vP=(ding*vec4(mix(p,p2,mischung),1)).xyz+vN*um;}
 else{vec3 t=normalize(abs(n.z)<.9?cross(n,vec3(0,0,1)):cross(n,vec3(1,0,0))),b=cross(n,t);vec3 q=p+n*um,A=form(q),B=form(q+t*.02),C=form(q+b*.02);vN=normalize(cross(B-A,C-A));vP=A;}
 vA=modus==2||modus==1?mulde(vP,vN):1.;gl_Position=kam*vec4(vP,1);}`;
const FD=`#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
in vec3 vP,vN,vR,vRn;in float vW,vM;in vec4 vC;in vec3 vE;out vec4 aus;
${LICHT}
uniform sampler3D faser;uniform sampler2D gesicht;uniform int teil,modus,art;uniform vec3 fs,fs2,mitte;uniform float druck,hose,klar,um;const vec3 TUSCHE=vec3(.055,.05,.075);
float stufe(float x,float k){float w=fwidth(x)*1.2+.004;return smoothstep(k-w,k+w,x);}
bool kordel(vec3 p){if(p.y>-.25||p.z>.735||p.z<.52)return false;float t=(.735-p.z)/.215;return min(abs(p.x-.035-.05*t),abs(p.x+.035+.06*t*t))<.016;}
vec3 raum(vec3 R,float ra){float w=mix(.02,.5,ra);vec3 c=mix(vec3(.10,.10,.12),vec3(.62,.70,.85),smoothstep(-w-.1,w+.5,R.z));
 c+=F1*1.15*smoothstep(.80-w*.6,.90+w*.1,dot(R,L1))+F2*2.*smoothstep(.72-w*.6,.88,dot(R,L2))+F3*.8*smoothstep(.70-w*.6,.9,dot(R,L3))+F4*.8*smoothstep(.70-w*.6,.9,dot(R,L4));return c;}
void main(){
 if(verdeckt())discard;
 bool stoff=vE.z<-.5;if(!stoff&&(vE.y>.4)!=(klar>.5))discard;
 if(um>0.){if(klar>.5)discard;aus=vec4(TUSCHE,1);return;}
 vec3 N=normalize(vN),V=normalize(auge-vP),c=vC.rgb;if(dot(N,V)<0.)N=-N;float rau=vC.a,met=stoff?0.:max(vE.x,0.),spi=1.;
 if(stoff){
  if(klar>.5)discard;
  vec4 w1=texture(faser,vR*vec3(1.4,1.4,5.2)),w2=texture(faser,vR*vec3(5.2,5.2,1.4)+.4);float ge=(w1.r+w2.r)*.5,gr=texture(faser,vR*.35).b;vec3 st=pow(abs(vE.z+2.)<.5?fs2:fs,vec3(1.32))*.66;st=mix(vec3(dot(st,vec3(.3,.6,.1))),st,.84);st=pow(abs(vE.z+2.)<.5?fs2:fs,vec3(2.0))*.92;c=st*(.975+.05*ge);rau=.66;spi=.30;
  if(art!=4){vec3 q=vR*vec3(1.,1.,.62);float e=.03;
   #define FZ(x) pow(.5+.5*cos(x),2.5)
   #define FA(p) (FZ((p).x*5.4+(p).z*6.6+2.4*sin((p).z*2.1+(p).y*2.3))*.55+FZ((p).z*8.3-(p).x*6.1+(p).y*4.4+2.3*sin((p).x*3.3+1.))*.45+.12*sin((p).x*13.+3.*sin((p).z*5.7)))
   float a0=FA(q);vec3 gf=vec3(FA(q+vec3(e,0,0))-a0,FA(q+vec3(0,e,0))-a0,FA(q+vec3(0,0,e))-a0)/e;float fa0=FA(q);c*=1.-.0*fa0;}
  if(art==1)N=normalize(N+(vec3(w1.b,w2.b,w1.g)-.5)*.10);
  if(art==2){c=st*(.88+.22*ge);rau=.82;spi=.20;}
  if(art==3){N=normalize(N+(vec3(w1.b,w2.b,w1.g)-.5)*.35);c=st*(.80+.36*ge);}
  if(art==4){float k=sin((vR.x+vR.y*.6)*62.)*.5+.5,z=sin(vR.z*70.+k*2.)*.5+.5;N=normalize(N+vec3(cos((vR.x+vR.y*.6)*62.)*.25,0,(z-.5)*.3));c=st*(.66+.30*k+.12*z);}
  float na=smoothstep(.006,.0,abs(vW+.055))*step(.35,fract((vR.x+vR.y*.7+vR.z*.4)*9.))+.55*smoothstep(.012,.0,abs(vW+.068));float sa=smoothstep(.35,.65,vE.x);c=mix(c,st*.82,sa);rau=mix(rau,.45,sa);spi=mix(spi,.9,sa);na*=1.-sa;if(art<3)c*=1.-.32*na;if(vW>-.035&&art<3)c*=.90;
  if(hose>.5&&vR.z<.9){float bu=vR.z-.04*vR.y;if(bu>.735){N=normalize(N+vec3(sin(vR.x*120.)*.22,0,0)*(1.-abs(N.x)));c*=.86;}c*=1.-.45*smoothstep(.012,.0,abs(bu-.735));c*=1.-.3*smoothstep(.010,.0,abs(vR.x))*step(vRn.y,0.);
   vec2 k=vec2(abs(vR.x)-.34,bu-.66);c*=1.-.4*step(vRn.y,-.1)*step(0.,-k.y)*step(-.2,k.y)*smoothstep(.012,.0,abs(k.x-.55*(-k.y)-.10));if(hose<1.5&&kordel(vR))c=fs2*.63;}
  if(druck>3.5){if(vRn.y<-.1){// Knöpfe: 4 Hemd, 5 Weste, 6 Sakko
    float o=druck<4.5?1.56:druck<5.5?1.0:.93,ab=druck<4.5?.21:.12,an=druck<4.5?4.:druck<5.5?2.:0.,z=o-vR.z,k=clamp(floor(z/ab+.5),0.,an),r=druck<4.5?.026:druck<5.5?.031:.040;vec2 e=vec2(vR.x-(druck>5.5?.012:0.),z-k*ab);float l=length(e),w=.004+fwidth(l);
    if(druck<4.5)c*=1.-.22*smoothstep(.007,.0,abs(abs(vR.x)-.05))*step(vR.z,1.76);
    if(druck>4.5&&druck<5.5)c*=1.-.6*smoothstep(.007,.0,abs(vR.x-.045))*step(vR.z,1.06);
    c*=1.-.45*smoothstep(r+.016,r,l);float kn=smoothstep(r+w,r-w,l);vec3 kf=druck<4.5?vec3(.62,.58,.50):dot(st,vec3(.33))<.03?vec3(.045,.045,.052):vec3(.03,.028,.03);
    kf*=1.-.55*smoothstep(.012,.006,abs(l-r*.72))-.8*smoothstep(r*.20,r*.12,length(abs(e)-r*.24));c=mix(c,kf,kn);rau=mix(rau,.3,kn);spi=mix(spi,1.,kn);N=normalize(N+kn*vec3(e.x,0.,-e.y)*8.*smoothstep(r*.6,r,l));}}
  else if(druck>2.5&&vRn.y<-.2){float x=abs(vR.x);if(x<.030){c=mix(vec3(.05),vec3(.62,.64,.68),smoothstep(.024,.020,x)*(.35+.65*step(.4,fract(vR.z*26.+step(0.,vR.x)*.5))));rau=.35;spi=1.;}else c*=1.-.35*smoothstep(.048,.030,x);}
  else if(druck>1.5&&vRn.y<-.2){vec2 e=vec2(vR.x,(vR.z-3.50)*1.25),b=abs(e);float r=max(b.y*.866+b.x*.5,b.x)-.135,w=.004+fwidth(r),k=min(max(abs(e.x+.040)-.020,b.y-.078),min(max(abs(e.x-.005)-.062,abs(b.y-.061)-.018),max(abs(e.x+.004)-.052,b.y-.016)));c=mix(c,fs2*.62,smoothstep(w,-w,r)*(1.-smoothstep(w,-w,k)));if(r<.02)c*=1.-.35*smoothstep(.010,.0,abs(r));}
  if(druck>.5&&druck<1.5&&vRn.y<-.1){vec2 e=vec2((vR.x-mitte.x)/.84+.5,(1.76-vR.z)/.84);if(abs(e.x-.5)<.5&&abs(e.y-.5)<.5)c=mix(c,fs2*.7,texture(gesicht,e).a);}
 }
 c*=vM>0.?1.-.5*vM:1.-.10*vM;
 float s=1.,d1=dot(N,normalize(vec3(-.72,-.42,.56))),x=d1,hl=stufe(x,.0)*stufe(vA,.42),gz=stufe(dot(N,normalize(L1+V)),mix(.985,.90,rau))*hl*(stoff?0.:1.);
 if(!stoff&&met>.5)c=pow(c,vec3(.6));
 vec3 o=mix(c*vec3(.34,.36,.52),c,hl);o=mix(o,mix(c,vec3(1),.45)+.05,gz);if(!stoff&&vE.z>0.)o=mix(o,c*(1.+1.6*vE.z),min(1.,vE.z*1.5));
 vec3 li=vec3(1),gl=vec3(.25*gz+.05);float fr=pow(1.-max(dot(N,V),0.),4.);
 if(klar>.5){float a=clamp(.16+.5*fr+max(gl.r,max(gl.g,gl.b))*.7,0.,1.);aus=vec4(ton(c*li*.30+gl)*a,a);aus.a=a;return;}
 aus=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),1);}`;
const VT=`#version 300 es
precision highp float;precision highp int;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=6)in vec3 p2;
${VERF}
uniform mat4 lampe,ding;uniform float dicke,mischung;uniform int modus;void main(){vec3 P=modus==0?(ding*vec4(p,1)).xyz:modus==3?(ding*vec4(mix(p,p2,mischung),1)).xyz:form(p+n*dicke);gl_Position=lampe*vec4(P,1);}`;
// Schatten auf dem Boden der Startseite: aus der Schattenkarte und weich unter den Füßen
const VB=`#version 300 es
uniform mat4 kam;out vec3 vP;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=vec3(q*7.,0.);gl_Position=kam*vec4(vP,1);}`;
const FB=`#version 300 es
precision highp float;precision highp int;in vec3 vP;out vec4 aus;uniform vec2 fuss;uniform float hoehe;
${LICHT.replace('in float vA;','')}
void main(){if(verdeckt())discard;vec4 q=lampe*vec4(vP,1);vec3 s=q.xyz*.5+.5;float a=0.;if(abs(q.x)<1.&&abs(q.y)<1.){for(int i=0;i<24;i++){float r=.045*sqrt((float(i)+.5)/24.),t=float(i)*2.4;a+=1.-texture(schatten,vec3(s.xy+r*vec2(cos(t),sin(t)),s.z-.004));}a/=24.;}
 vec2 d=(vP.xy-fuss)/vec2(1.05,.85);float nah=1.-smoothstep(.3,6.,hoehe),u=exp(-dot(d,d)*1.3)*nah,u2=exp(-dot(d,d)*5.)*nah;float w=1.-(1.-.62*a)*(1.-.62*u)*(1.-.55*u2);w*=1.-smoothstep(2.2,3.4,length(vP.xy-fuss));
 float da=raumT.x+(raumT.y-raumT.x)*texture(szene,vec2(gl_FragCoord.x,bildT.y-gl_FragCoord.y)/bildT).r;w*=smoothstep(.22,.09,abs(da-raumT.z/gl_FragCoord.w)); // nur wo auch wirklich Boden ist
 aus=vec4(0,0,0,w);}`;
// Zum Schluss: fertiges Bild auf die Leinwand, für Sticker mit weißem Rand
const VE=`#version 300 es
out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(v*2.-1.,0,1);}`;
const FE=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D bild;uniform vec2 px;uniform float rand;out vec4 aus;
void main(){vec4 c=texture(bild,v);if(rand>0.){float m=c.a;for(int i=0;i<20;i++){float t=float(i)*.31416;m=max(m,texture(bild,v+px*rand*vec2(cos(t),sin(t))).a);}for(int i=0;i<10;i++){float t=float(i)*.6283+.2;m=max(m,texture(bild,v+px*rand*.5*vec2(cos(t),sin(t))).a);}float w=smoothstep(.25,.75,m);c=vec4(c.rgb+vec3(w)*(1.-c.a),max(c.a,w));}aus=c;}`;
const M4={mal(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o},
 blick(e,z,up=[0,0,1]){const s=(a,b)=>a.map((x,i)=>x-b[i]),kr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],no=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)},d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];const f=no(s(e,z)),r=no(kr(up,f)),u=kr(f,r);return new Float32Array([r[0],u[0],f[0],0,r[1],u[1],f[1],0,r[2],u[2],f[2],0,-d(r,e),-d(u,e),-d(f,e),1])},
 linse(mm,asp,sy=0,sx=0,n=.5,f=60){const x=2*mm/36;return new Float32Array([x,0,0,0,0,x*asp,0,0,2*sx,2*sy*asp,-(f+n)/(f-n),-1,0,0,-2*f*n/(f-n),0])},
 ortho(w,h,n,f){return new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])},eins:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])};
const rgb=h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
const RUHE={q:1,vor:0,twist:0,lean:0,fl:0,fr:0,H:0,X:0,tief:0,yaw:0,roll:0,salto:0,kn:0,ks:0,kz:0,fyl:0,fyr:0,hebl:0,vornl:0,elll:0,drehl:0,hebr:0,vornr:0,ellr:0,drehr:0,hochl:0,hochr:0};
const WINKEL=['vor','twist','yaw','roll','salto','kn','ks'],TEILE=['rumpf','kopf','l','r','bl','br','fl','fr'];
// Die Kleidung: Stoffart (1 Baumwolle, 2 glatt, 3 Frottee, 4 Strick), Aufdruck, Hosenbund. Womit die Netze ihre Flächen bezeichnen, steht in STOFFLICH: Farbe, Rauheit, Metall, Durchsicht. Nummer 0 ist der Stoff in der gewählten Farbe, Nummer 9 die zweite Farbe dazu.
const ART={stirnband:3,bandagen:3,schal:4,muetze:4,umhang:2,hose:1,hemd:1,sakko:1,anzugweste:2,anzughose:1,jacke:2,weste:2,zylinder:2,fliege:2,krawatte:2,shirt:1,tank:1,hoodie:1,jogger:1},DRUCK=['tank','shirt','hoodie'],HOSE=['hose','jogger'];
const STOFFLICH=[['#FFFFFF',.8,0,0],['#E2A92E',.22,1,0],['#15171C',.35,0,0],['#0A0C12',.06,0,0],['#E9ECF2',.6,0,0],['#33190C',.5,0,0],['#C9CED8',.22,1,0],['#A3061E',.1,0,0],['#1A1D24',.85,0,0],['#FFFFFF',.8,0,0],['#EFE3C6',.42,0,0],['#C3121F',.25,0,0],['#FFC02E',.3,0,0,.42],['#F7A6BE',.85,0,0],['#B3122E',.08,0,0],['#F5B921',.7,0,0],['#2F6B34',.7,0,0],['#FFFFFF',.8,0,0],['#B9A98A',.28,0,0],['#3A3230',.24,0,0],['#23232B',.20,0,0],['#C78A4E',.5,0,0]];
const warte=()=>new Promise(r=>setTimeout(r));
async function hol(n){const a=await fetch(ORT+n+'?'+STAND);if(!a.ok)throw Error(n);return a}
async function packung(n){const a=await hol(n+'.bin'),b=await new Response(a.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),l=new DataView(b).getUint32(0,true);return[b,JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),4+l]}
async function teile(n){// Netze des Körpers oder eines Kleidungsstücks: v Lage, i Dreiecke, m Muskeln, Rand und Fläche je Punkt, frei Länge des Fells darunter
 const[b,k,s]=await packung(n);let o=s;const T=[];
 for(const t of k){const v=new Int16Array(b.slice(o,o+t.v*6));o+=t.v*6;const i=new Uint16Array(b.slice(o,o+t.t*2));o+=t.t*2;o+=-(o-s)&3;const m=new Int8Array(b,o,t.v*8);o+=t.v*8;let frei=null;if(t.f){frei=new Uint8Array(b,o,t.f);o+=t.f}o+=-(o-s)&3;const no=t.n===undefined?null:new Int8Array(b,s+t.n,t.v*3);T.push({no,e:t.e,v:Float32Array.from(v,x=>x/8000),i,m,frei})}
 return T}
class Zeichner{
 constructor(){
  const c=this.c=document.createElement('canvas'),g=this.g=c.getContext('webgl2',{alpha:true,antialias:false,depth:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:!navigator.webdriver});if(!g)throw Error('kein WebGL 2');
  c.addEventListener('webglcontextlost',e=>{this.weg=true;this.dann&&this.dann()});
  this.PF=this.prog(VF,FF);this.PD=this.prog(VD,FD);this.PS=this.prog(VT,'#version 300 es\nprecision mediump float;void main(){}');this.PE=this.prog(VE,FE);this.PB=this.prog(VB,FB);
  this.sch=this.tiefe=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.sch);g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,1024,1024,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null);
  this.para(g.TEXTURE_2D,g.LINEAR,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);
  this.fs=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.fs);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.sch,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
  this.da=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.da);g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,512,512,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null);this.para(g.TEXTURE_2D,g.LINEAR,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);
  this.fd=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.fd);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.da,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
  this.fm=g.createFramebuffer();this.ft=g.createFramebuffer();this.gr=0;this.leer=g.createVertexArray()}
 para(z,a,b){const g=this.g;for(const[k,v]of[[g.TEXTURE_MIN_FILTER,a],[g.TEXTURE_MAG_FILTER,b],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(z,k,v)}
 prog(v,f){const g=this.g,p=g.createProgram(),l=[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]].map(([t,s])=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);g.attachShader(p,o);return o});g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(l.map(o=>g.getShaderInfoLog(o)).join()+g.getProgramInfoLog(p));const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const n=g.getActiveUniform(p,i).name;u[n]=g.getUniformLocation(p,n)}return{p,u}}
 flaeche(n){// Zwischenbild n x n mit Kantenglättung
  if(n<=this.gr)return;const g=this.g;this.gr=n;this.c.width=this.c.height=n;for(const x of[this.rf,this.rt])if(x)g.deleteRenderbuffer(x);if(this.bt)g.deleteTexture(this.bt);
  const ms=Math.min(4,g.getParameter(g.MAX_SAMPLES));g.bindFramebuffer(g.FRAMEBUFFER,this.fm);
  for(const[k,f,a]of[['rf',g.RGBA8,g.COLOR_ATTACHMENT0],['rt',g.DEPTH_COMPONENT24,g.DEPTH_ATTACHMENT]]){const r=this[k]=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,r);g.renderbufferStorageMultisample(g.RENDERBUFFER,ms,f,n,n);g.framebufferRenderbuffer(g.FRAMEBUFFER,a,g.RENDERBUFFER,r)}
  this.bt=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.bt);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,n,n);this.para(g.TEXTURE_2D,g.LINEAR,g.LINEAR);g.bindFramebuffer(g.FRAMEBUFFER,this.ft);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.bt,0)}
 async faser(){// Haare als Raumtextur: Abstand zum nächsten Haar, seine Länge und Helligkeit. In Häppchen, damit nichts ruckelt
  const N=96,Z=24,q=N/Z,d=new Uint8Array(N*N*N*4),z=new Float32Array(Z*Z*Z*5);let s=7;for(let i=0;i<z.length;i++)z[i]=(s=(s*16807)%2147483647)/2147483647;
  for(let c=0;c<N;c++){for(let b=0;b<N;b++)for(let a=0;a<N;a++){const x=a/q,y=b/q,w=c/q,i=x|0,j=y|0,k=w|0;let m=9,e=0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(let t=-1;t<2;t++){const o=(((k+u+Z)%Z*Z+(j+v+Z)%Z)*Z+(i+t+Z)%Z)*5,X=i+t+z[o]-x,Y=j+v+z[o+1]-y,W=k+u+z[o+2]-w,h=X*X+Y*Y+W*W;if(h<m){m=h;e=o}}const o=((c*N+b)*N+a)*4;d[o]=Math.min(255,Math.sqrt(m)*255);d[o+1]=z[e+3]*255;d[o+2]=z[e+4]*255;d[o+3]=255}if(c%6===5)await warte()}
  const g=this.g;this.fas=g.createTexture();g.bindTexture(g.TEXTURE_3D,this.fas);g.texImage3D(g.TEXTURE_3D,0,g.RGBA8,N,N,N,0,g.RGBA,g.UNSIGNED_BYTE,d);g.generateMipmap(g.TEXTURE_3D);g.texParameteri(g.TEXTURE_3D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_3D,g.TEXTURE_MAG_FILTER,g.LINEAR)}
 feld(l,i){// Netz auf die Grafikkarte: l = [Nummer, Werte, je Punkt, Versatz]
  const g=this.g,va=g.createVertexArray(),bu=[];g.bindVertexArray(va);for(const[k,a,z]of l){const b=g.createBuffer();bu.push(b);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,a,g.STATIC_DRAW);g.enableVertexAttribArray(k);g.vertexAttribPointer(k,z,g.FLOAT,false,0,0)}
  const b=g.createBuffer();bu.push(b);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,b);g.bufferData(g.ELEMENT_ARRAY_BUFFER,i,g.STATIC_DRAW);g.bindVertexArray(null);return{va,bu,n:i.length}}
 frei(x){const g=this.g;for(const b of x.bu)g.deleteBuffer(b);g.deleteVertexArray(x.va)}
 netz(T,st,fell,stoff){// Muskeln in die Form rechnen, dazu Normalen, Strich des Fells und Mulden. fell: Länge des Fells je Punkt, unter Stoff rückt der Körper etwas ein
  const{v,i,m}=T,n=v.length/3,nor=P=>{const o=new Float32Array(n*3);for(let t=0;t<i.length;t+=3){const a=i[t]*3,b=i[t+1]*3,c=i[t+2]*3,x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],u=P[c]-P[a],w=P[c+1]-P[a+1],q=P[c+2]-P[a+2],r=y*q-z*w,s=z*u-x*q,e=x*w-y*u;o[a]+=r;o[a+1]+=s;o[a+2]+=e;o[b]+=r;o[b+1]+=s;o[b+2]+=e;o[c]+=r;o[c+1]+=s;o[c+2]+=e}for(let k=0;k<o.length;k+=3){const l=Math.hypot(o[k],o[k+1],o[k+2])||1;o[k]/=l;o[k+1]/=l;o[k+2]/=l}return o};
  const N0=nor(v),P=new Float32Array(v);for(let k=0;k<n;k++){let d=fell?-.03*(1-fell[k]):0;for(let j=0;j<6;j++)d+=st[j]*m[k*8+j]/300;for(let j=0;j<3;j++)P[k*3+j]+=(T.no?T.no[k*3+j]/127:N0[k*3+j])*d}
  const N1=nor(P),W=new Float32Array(n*4),ra=(x,y,z,s)=>Math.sin(x*4.1+s+1.7*Math.sin(y*3.3+s))*.5+Math.sin(z*5.2-s*2+1.3*Math.sin(x*6.1+s))*.35+Math.sin(y*9.1+z*7.7+s*3)*.25;
  for(let k=0;k<n;k++){if(stoff)W[k*4]=m[k*8+6]/200;else{for(let j=0;j<3;j++)W[k*4+j]=.42*ra(v[k*3],v[k*3+1],v[k*3+2],j*2.1+1);W[k*4+3]=fell&&fell[k]<.35?-1:(m[k*8+6]>0?m[k*8+6]/100:1)}}
  // Mulden: wie tief ein Punkt unter seinen Nachbarn liegt, geglättet
  const z=new Uint16Array(n),mit=(X,k)=>{const o=new Float32Array(X.length);z.fill(0);for(let t=0;t<i.length;t+=3)for(let a=0;a<3;a++){const x=i[t+a],y=i[t+(a+1)%3];z[x]++;for(let j=0;j<k;j++)o[x*k+j]+=X[y*k+j]}for(let a=0;a<n;a++)for(let j=0;j<k;j++)o[a*k+j]=z[a]?o[a*k+j]/z[a]:X[a*k+j];return o};
  let Q=P;for(let a=0;a<9;a++)Q=mit(Q,3);let B=new Float32Array(n);for(let a=0;a<n;a++)B[a]=(Q[a*3]-P[a*3])*N1[a*3]+(Q[a*3+1]-P[a*3+1])*N1[a*3+1]+(Q[a*3+2]-P[a*3+2])*N1[a*3+2];B=mit(mit(B,1),1);const A=B.map(x=>Math.max(-1,Math.min(1,x*(stoff?70:55)))),l=[[0,P,3],[1,N1,3],[2,W,4],[3,A,1]];
  if(stoff){const C=new Float32Array(n*4),E=new Float32Array(n*3);for(let k=0;k<n;k++){const j=m[k*8+7],s=STOFFLICH[j]||STOFFLICH[0];C.set(s.f||=[...rgb(s[0]),s[1]],k*4);E.set(j===9?[0,0,-2]:j===17?[1,0,-1]:j?[s[2],s[3],s[4]||0]:[0,0,-1],k*3)}// Am Übergang zu Knopf oder Metall dessen Farbe annehmen, sonst entsteht ein weißer Rand
   for(let t=0;t<i.length;t+=3)for(let a=0;a<3;a++){const x=i[t+a],y=i[t+(a+1)%3];for(const[p,q]of[[x,y],[y,x]])if(E[p*3+2]<-.5&&E[q*3+2]>-.5)C.copyWithin(p*4,q*4,q*4+4)}
   l.push([4,C,4],[5,E,3])}
  return{...this.feld(l,i),e:T.e}}
 bildTex(im,alt){const g=this.g,t=alt||g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.generateMipmap(g.TEXTURE_2D);this.para(g.TEXTURE_2D,g.LINEAR_MIPMAP_LINEAR,g.LINEAR);return t}
 stell(u,c){const g=this.g,r=Math.PI/180;for(const k of['q','lean','fl','fr','X','tief','kz','fyl','fyr'])g.uniform1f(u[k],c[k]);g.uniform1f(u.hub,c.H);for(const k of WINKEL)g.uniform1f(u[k],c[k]*r);for(const s of'lr'){g.uniform4f(u['a'+s],c['heb'+s]*r,c['vorn'+s]*r,c['ell'+s]*r,c['dreh'+s]*r);g.uniform1f(u['ho'+s],c['hoch'+s]*r)}
  const U=this.ue;g.uniform1i(u.ueb,U?1:0);g.uniform1f(u.kg,U&&U.kg||.78);g.uniform1f(u.fa,this.faust?1:0);if(U)g.uniformMatrix4fv(u.mb,false,U.M)}
 teilNr(u,i){const g=this.g;g.uniform1i(u.teil,Math.min(i,5));if(u.nr)g.uniform1i(u.nr,i);if(this.ue&&i>1)this.ue.B[i-2].forEach((m,k)=>g.uniformMatrix4fv(u['b'+k],false,m))}
 jeTeil(o,f){o.koerper.forEach((k,i)=>{if(this.faust||i<6||i>7)f(k,i)})}
 dinge(u,o,schatten){// Gegenstände und Kleidung zeichnen
  const g=this.g;g.uniform1i(u.modus,2);
  for(const k of o.kleider){this.teilNr(u,k.nr||TEILE.indexOf(k.e));if(!schatten){g.uniform1i(u.art,k.art);g.uniform3fv(u.fs,k.f);g.uniform3fv(u.fs2,k.f2);g.uniform1f(u.druck,k.druck&&k.e==='rumpf'?1:k.e[0]==='l'||k.e==='r'?0:k.zeichen||0);g.uniform1f(u.hose,+k.hose)}g.bindVertexArray(k.va);g.drawElements(g.TRIANGLES,k.n,g.UNSIGNED_SHORT,0)}
  if(!schatten){g.uniform1f(u.druck,0);g.uniform1f(u.hose,0)}
  for(const k of o.dinge){g.uniform1i(u.modus,k.modus);g.bindVertexArray(k.va);if(k.modus===0){g.uniformMatrix4fv(u.ding,false,k.M);if(u.dn)g.uniformMatrix3fv(u.dn,false,k.N)}else if(k.modus===1)g.uniform1i(u.teil,k.teil);else{g.uniformMatrix4fv(u.ding,false,k.M||M4.eins);g.uniform1f(u.mischung,k.mi);for(const[a,b]of[[0,k.a],[6,k.b]]){g.bindBuffer(g.ARRAY_BUFFER,k.vp);g.vertexAttribPointer(a,3,g.FLOAT,false,0,b*k.v*12);if(!schatten){g.bindBuffer(g.ARRAY_BUFFER,k.vn);g.vertexAttribPointer(a+1,3,g.FLOAT,false,0,b*k.v*12)}}}g.drawElements(g.TRIANGLES,k.n,g.UNSIGNED_SHORT,0)}}
 mal(o){// o: gr Bildpunkte, haltung, koerper [4 Netze], kleider, dinge, farbe, gesicht, kam {ort, ziel, mm, sy, sx}, lagen, zeit, rand
  this.ue=o.ue||null;this.faust=!!o.faust;const g=this.g,n=o.gr,H=Math.round(n*(o.hoch||1)),sz=o.szene,h=o.haltung,wo=o.mitte||h,m=[wo.X,wo.tief,1.5],L=M4.mal(M4.ortho(2.7,2.7,1,18),M4.blick([m[0]-4.18,m[1]-5.72,m[2]+5.32],m));this.flaeche(n);
  const ya=wo.yaw*Math.PI/180,D=M4.mal(M4.ortho(2.7,2.7,1,18),M4.blick([m[0]+3.6*Math.sin(ya),m[1]-3.6*Math.cos(ya),m[2]+7],m));g.enable(g.DEPTH_TEST);g.disable(g.BLEND);g.depthMask(true);g.useProgram(this.PS.p);let u=this.PS.u;this.stell(u,h);g.uniform1f(u.dicke,.03);
  // Zwei Karten: Schatten der Lampe und von schräg oben die Mulden unter Kopf und Armen
  for(const[f,gr,X]of[[this.fs,1024,L],[this.fd,512,D]]){g.bindFramebuffer(g.FRAMEBUFFER,f);g.viewport(0,0,gr,gr);g.clear(g.DEPTH_BUFFER_BIT);g.uniformMatrix4fv(u.lampe,false,X);g.uniform1i(u.modus,2);
   if(!o.nur)this.jeTeil(o,(_,i)=>{this.teilNr(u,i);g.bindVertexArray(o.koerper[i].va);g.drawElements(g.TRIANGLES,o.koerper[i].n,g.UNSIGNED_SHORT,0)});this.dinge(u,o,true)}
  const k=o.kam,K=M4.mal(M4.linse(k.mm,n/H,k.sy||0,k.sx||0),M4.blick(k.ort,k.ziel,k.oben));
  if(sz){g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,sz.tiefe)}
  g.bindFramebuffer(g.FRAMEBUFFER,this.fm);g.viewport(0,0,n,H);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.sch);g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,this.da);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_3D,this.fas);g.activeTexture(g.TEXTURE2);
  const an=P=>{g.useProgram(P.p);u=P.u;this.stell(u,h);g.uniformMatrix4fv(u.kam,false,K);g.uniformMatrix4fv(u.lampe,false,L);g.uniform3fv(u.auge,k.ort);g.uniform3f(u.himmel,.6,.656,.8);g.uniform1i(u.schatten,0);g.uniform1i(u.dach,4);g.uniformMatrix4fv(u.dachM,false,D);g.uniform1i(u.faser,1);g.uniform1i(u.gesicht,2);raum()},raum=()=>{g.uniform1i(u.szene,3);g.uniform1f(u.licht,sz?sz.licht:1);g.uniform2f(u.bildT,n,H);sz?g.uniform4f(u.raumT,sz.nah,sz.fern,sz.g,1):g.uniform4f(u.raumT,0,0,0,0)};
  if(sz){g.useProgram(this.PB.p);u=this.PB.u;g.uniformMatrix4fv(u.kam,false,K);g.uniformMatrix4fv(u.lampe,false,L);g.uniform1i(u.schatten,0);g.uniform2f(u.fuss,wo.X,wo.tief);g.uniform1f(u.hoehe,wo.H||0);raum();g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);g.bindVertexArray(this.leer);g.drawArrays(g.TRIANGLE_STRIP,0,4);g.depthMask(true);g.disable(g.BLEND)}
  an(this.PD);g.uniform3f(u.mitte,0,0,0);g.uniform1f(u.klar,0);g.bindTexture(g.TEXTURE_2D,this.druck);this.dinge(u,o);const UM=Math.max(.016,2.6*3.4/H);g.enable(g.CULL_FACE);g.cullFace(g.FRONT);g.uniform1f(u.um,UM);this.dinge(u,o);g.uniform1f(u.um,0);g.disable(g.CULL_FACE);
  an(this.PF);g.bindTexture(g.TEXTURE_2D,o.gesicht);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);const f=o.farbe;g.uniform1f(u.lagen,1);const fe=Math.max(2.6,Math.min(4.6,4.6*Math.sqrt((sz?n*.4:n)/700)));g.uniform1f(u.fein,fe);g.uniform1f(u.laenge,0);g.uniform1f(u.schaerfe,-.55-.8*Math.min(1,n/560));g.uniform1f(u.zeit,o.zeit);g.uniform1i(u.art,f.art);g.uniform3fv(u.f0,f.f0);g.uniform3fv(u.f1,f.f1);g.uniform3fv(u.f2,f.f2);g.uniform3fv(u.bauch,rgb('#F1F3FA'));g.uniform4f(u.fleck,.46,.80,this.ue?.17:.42,.37);
  if(!o.nur)this.jeTeil(o,(_,i)=>{this.teilNr(u,i);g.uniform3f(u.mitte,0,0,i===1?1.62:0);g.bindVertexArray(o.koerper[i].va);g.drawElementsInstanced(g.TRIANGLES,o.koerper[i].n,g.UNSIGNED_SHORT,0,1)});if(!o.nur){g.enable(g.CULL_FACE);g.cullFace(g.FRONT);g.uniform1f(u.um,UM);this.jeTeil(o,(_,i)=>{this.teilNr(u,i);g.uniform3f(u.mitte,0,0,i===1?1.62:0);g.bindVertexArray(o.koerper[i].va);g.drawElements(g.TRIANGLES,o.koerper[i].n,g.UNSIGNED_SHORT,0)});g.uniform1f(u.um,0);g.disable(g.CULL_FACE)}
  if(o.dinge.some(d=>d.klar)){an(this.PD);g.uniform1f(u.klar,1);g.depthMask(false);this.dinge(u,{kleider:[],dinge:o.dinge.filter(d=>d.klar)});g.depthMask(true)}
  g.bindFramebuffer(g.READ_FRAMEBUFFER,this.fm);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,this.ft);const e=Math.min(this.gr,n+Math.ceil((o.rand||0)*n)+2);g.blitFramebuffer(0,0,e,e,0,0,e,e,g.COLOR_BUFFER_BIT,g.NEAREST);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.gr,this.gr);g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.clear(g.COLOR_BUFFER_BIT);g.useProgram(this.PE.p);g.bindVertexArray(this.leer);g.bindTexture(g.TEXTURE_2D,this.bt);g.uniform1i(this.PE.u.bild,2);g.uniform2f(this.PE.u.px,1/this.gr,1/this.gr);g.uniform1f(this.PE.u.rand,(o.rand||0)*n);g.drawArrays(g.TRIANGLES,0,3);g.bindVertexArray(null);return H}
}
/* ---- Bewegungen ---- */
const cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
function werte(c,x){// Regler zur Zeit x (0 bis 1), weich zwischen den 32 Bildern
 const h={...RUHE},p=x*32,i=Math.floor(p)%32,t=p-Math.floor(p);
 for(const k in c){const a=c[k];if(!Array.isArray(a)){h[k]=a;continue}
  let v=[a[(i+31)%32],a[i],a[(i+1)%32],a[(i+2)%32]];if(WINKEL.includes(k))v=v.map(q=>q-360*Math.round((q-v[1])/360));
  h[k]=k==='X'&&Math.abs(v[2]-v[1])>.8?v[1]:cr(...v,t)}
 return h}
const atem={D:4,z:1.0,sy:.026,c:{hebl:8,vornl:8,hebr:8,vornr:8,q:[],kn:[],ks:[],lean:[],hochl:[],hochr:[]},f:['auf/froh','zu/froh'],g:'0'.repeat(25)+'110'+'0'.repeat(4),G:[]};
for(let i=0;i<32;i++){const s=Math.sin(i/16*Math.PI),t=Math.sin(i/16*Math.PI-.7);atem.c.q.push(1+.010*s);atem.c.kn.push(1.6*t);atem.c.ks.push(1.6*Math.sin(i/16*Math.PI+.9));atem.c.lean.push(.008*Math.sin(i/16*Math.PI+.4));atem.c.hochl.push(1.5*t);atem.c.hochr.push(1.5*t)}
const bewegungen=new Map([['stand',atem]]);
// Was ein Sticker selbst auf dem Kopf, vor den Augen oder am Körper hat, trägt Kilo dort nicht doppelt. Lebt ein Sticker von den Augen, bleibt die Brille weg
const OHNE={kopf:'hampel bumm cowboy detektiv frier geist koch krank krone kuerbis lauf musik ostern party pirat schlaf silvester sommer torte turm weihnacht zauber',augen:'augenroll cool detektiv geist lachtraen muede pirat skepsis verliebt weinen zwinker',arme:'boxen',guertel:'guertel sommer',ruecken:'held geist',hals:'held geist medaille schwitz'};
for(const k in OHNE)OHNE[k]=OHNE[k].split(' ');
async function bewegung(id){// Datei eines Stickers: Regler, Gesichter, Gegenstände und wie sie sich bewegen
 if(bewegungen.has(id))return bewegungen.get(id);
 const p=(async()=>{const[b,j,s]=await packung('st/'+id),g=Z.g,netze=[];
  const lies=(o,n)=>new Int16Array(b.slice(s+o,s+o+n*2));
  const N=j.N.map(q=>{let o=s+q.o;const v=Float32Array.from(new Int16Array(b.slice(o,o+q.v*6)),x=>x*q.s);o+=q.v*6;const e=new Int8Array(b,o,q.v*4),n=new Float32Array(q.v*3),C=new Float32Array(q.v*4),E=new Float32Array(q.v*3),pal=q.c.map(c=>[...c.slice(0,3).map(x=>(x/255)**2.2),...c.slice(3).map(x=>x/255)]);
   for(let i=0;i<q.v;i++){n[i*3]=e[i*4]/127;n[i*3+1]=e[i*4+1]/127;n[i*3+2]=e[i*4+2]/127;const c=pal[e[i*4+3]&255];C.set(c.slice(0,4),i*4);E.set(c.slice(4),i*3)}
   o+=q.v*4;o+=-(o-s-q.o)&3;return{v,n,C,E,i:new Uint16Array(b.slice(o,o+q.t*2)),klar:pal.some(c=>c[5]>.4),feste:pal.some(c=>c[5]<=.4)}});
  for(const q of j.G){const m=N[q.n];q.klar=m.klar;q.anz=m.v.length/3;
   if(q.w){q.modus=3;const a=lies(q.wo,q.anz*3*q.w),V=Float32Array.from(a,x=>x*q.ws),nn=new Float32Array(V.length);
    for(let f=0;f<q.w;f++){const P=V.subarray(f*q.anz*3,(f+1)*q.anz*3),O=nn.subarray(f*q.anz*3,(f+1)*q.anz*3);if(f===0){O.set(m.n);continue}
     for(let t=0;t<m.i.length;t+=3){const[A,B,D]=[m.i[t]*3,m.i[t+1]*3,m.i[t+2]*3],x=P[B]-P[A],y=P[B+1]-P[A+1],z=P[B+2]-P[A+2],u=P[D]-P[A],w=P[D+1]-P[A+1],r=P[D+2]-P[A+2],X=y*r-z*w,Y=z*u-x*r,W=x*w-y*u;for(const k of[A,B,D]){O[k]+=X;O[k+1]+=Y;O[k+2]+=W}}
     for(let k=0;k<O.length;k+=3){const l=Math.hypot(O[k],O[k+1],O[k+2])||1;O[k]/=l;O[k+1]/=l;O[k+2]/=l}}
    q.mitte=Array.from({length:q.w},(_,f)=>{const P=V.subarray(f*q.anz*3,(f+1)*q.anz*3);return[0,1,2].map(k=>{let a=9,b=-9;for(let i=k;i<P.length;i+=3){a=Math.min(a,P[i]);b=Math.max(b,P[i])}return(a+b)/2})});
    const F=Z.feld([[0,V,3],[1,nn,3],[4,m.C,4],[5,m.E,3],[6,V,3],[7,nn,3]],m.i);q.F={...F,vp:F.bu[0],vn:F.bu[1]}}
   else{q.modus=q.m?0:1;q.F=m.F||=Z.feld([[0,m.v,3],[1,m.n,3],[4,m.C,4],[5,m.E,3]],m.i);if(q.m)q.M=Float32Array.from(lies(q.mo,q.m*12),x=>x*q.ms)}}
  j.id=id;ordne(j,N);delete j.N;return j})();
 bewegungen.set(id,p);p.catch(()=>bewegungen.delete(id));
 if(bewegungen.size>26)for(const[k,v]of bewegungen)if(k!=='stand'&&!inBenutzung(k)){bewegungen.delete(k);bereitAkt.delete(k);Promise.resolve(v).then(j=>j.G.forEach(q=>{if(q.F.va){Z.frei(q.F);q.F.va=null}}));break}
 return p}
// Gegenstände hängen an einer Hand, an beiden, am Kopf oder stehen frei. Das zeigt sich daran, wozu ihr Abstand über alle Bilder gleich bleibt
const rahmen=(f,p,e=.1)=>{const o=f(p),a=[0,1,2].map(i=>f(p.map((x,k)=>x+(k===i?e:0))).map((x,k)=>(x-o[k])/e));return new Float32Array([...a[0],0,...a[1],0,...a[2],0,...o,1])},KO=[0,-.5,3];
const umkehr=m=>{const a=m,d=a[0]*(a[5]*a[10]-a[6]*a[9])-a[4]*(a[1]*a[10]-a[2]*a[9])+a[8]*(a[1]*a[6]-a[2]*a[5]),c=[a[5]*a[10]-a[6]*a[9],a[2]*a[9]-a[1]*a[10],a[1]*a[6]-a[2]*a[5],0,a[6]*a[8]-a[4]*a[10],a[0]*a[10]-a[2]*a[8],a[2]*a[4]-a[0]*a[6],0,a[4]*a[9]-a[5]*a[8],a[1]*a[8]-a[0]*a[9],a[0]*a[5]-a[1]*a[4],0].map(x=>x/d);return new Float32Array([...c,...[0,1,2].map(i=>-(c[i]*a[12]+c[4+i]*a[13]+c[8+i]*a[14])),1])};
const punkt=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);
function ordne(j,netze){
 if(j.id==='krank')j.G.shift(); // das Thermometer sah am Ring wie eine Zigarette aus
 for(const q of j.G){if(!q.M)continue;const v=netze[q.n].v,c=[0,1,2].map(i=>{let a=9,b=-9;for(let k=i;k<v.length;k+=3){a=Math.min(a,v[k]);b=Math.max(b,v[k])}return(a+b)/2});q.c=c;if(q.m<2){q.an='';continue}
  const W={k:[],l:[],r:[],b:[]};for(let f=0;f<q.m;f++){const m=q.M.subarray(f*12,f*12+12);if(!(m[0]||m[1]||m[2]))continue;const p=[0,1,2].map(i=>m[i*4]*c[0]+m[i*4+1]*c[1]+m[i*4+2]*c[2]+m[i*4+3]),h=werte(j.c,f/q.m);
   W.k.push(punkt(umkehr(rahmen(z=>U.altKopf(h,z),KO)),p));const H={};for(const[n,s]of[['l',-1],['r',1]]){H[n]=rahmen(z=>U.altHand(h,s,z),[0,0,0]);W[n].push(punkt(umkehr(H[n]),p))}W.b.push([0,1,2].map(i=>p[i]-(H.l[12+i]+H.r[12+i])/2))}
  const st=l=>{const n=l.length,m=[0,1,2].map(i=>l.reduce((a,p)=>a+p[i],0)/n);return[Math.max(...l.map(p=>Math.hypot(...p.map((x,i)=>x-m[i])))),Math.hypot(...m)]},E=Object.entries(W).map(([k,l])=>[k,...st(l)]);
  const gut=E.filter(e=>e[1]<.09&&e[2]<(e[0]==='k'?1.6:e[0]==='b'?.7:1.5)).sort((a,b)=>a[1]+a[2]*.02-b[1]-b[2]*.02);q.an=j.id==='heben'&&W.b.length&&E[3][2]<.9?'b':gut.length?gut[0][0]:'';if(globalThis.ZEIG_AN)console.log(j.id,q.an||'frei',E.map(e=>e[0]+e[1].toFixed(2)+'/'+e[2].toFixed(2)).join(' '))}}
const FIT=[1,1.0,1]; // Kopf der Grundfigur auf den neuen
function dinge(j,x,h,fi,heim){
 const l=[],aH=[1,0].map(i=>U.altHand(h,i?-1:1)),dH=[1,0].map((i,n)=>fi.hand[i].map((x,k)=>x-aH[n][k]));let KM=null;const kopfM=()=>KM||=M4.mal(rahmen(z=>fi.kopf(z.map((x,i)=>x*FIT[i])),KO),umkehr(rahmen(z=>U.altKopf(h,z),KO)));
 // Startseite: Die große Figur hat Schultern, Hände und Kopf woanders als die Grundfigur. Was keiner Hand fest zugeordnet ist, rückt mit dem mit, was gerade am nächsten ist: eine Hand, der Kopf, sonst der Rumpf. Was am Boden liegt, bleibt liegen
 let dK=null,dB=null;const nah=(p,a,r0,r1)=>1-weich((Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2])-r0)/(r1-r0)),
  frei=p=>{dK||=(a=>fi.kopf(KO.map((x,i)=>x*FIT[i])).map((x,k)=>x-a[k]))(U.altKopf(h,KO));dB||=[0,1,2].map(k=>[1,-1].reduce((a,s,i)=>a+(fi.schulter[i][k]*fi.g-U.altSchulter(h,s)[k])/2,0));
   let wl=nah(p,aH[0],.45,1.15),wr=nah(p,aH[1],.45,1.15);const n=wl+wr;if(n>1){wl/=n;wr/=n}const ue=1-Math.min(1,n),wk=ue*nah(p,U.altKopf(h,KO),.9,1.7),wb=(ue-wk)*weich((p[2]-.5)/.8);
   return[0,1,2].map(k=>wl*dH[0][k]+wr*dH[1][k]+wk*dK[k]+wb*dB[k])};
 const ruecke=(q,m)=>{if(q.an==='k'){m.set(M4.mal(kopfM(),m));return}const p=punkt(m,q.c),d=q.an==='l'?dH[0]:q.an==='r'?dH[1]:q.an==='b'?dH[0].map((x,k)=>(x+dH[1][k])/2):heim?frei(p):U.rueck(h,p).map((x,k)=>x-p[k]);for(let i=0;i<3;i++)m[12+i]+=d[i]};
 for(const q of j.G){const F=q.F;if(!F.va)continue;
  if(q.modus===3){const p=x*q.w,i=Math.floor(p)%q.w,o={...F,modus:3,klar:q.klar,v:q.anz,a:i,b:(i+1)%q.w,mi:p-Math.floor(p)};if(heim&&q.mitte){const M=new Float32Array(M4.eins);M.set(frei(q.mitte[i]),12);o.M=M}l.push(o);continue}
  if(q.modus===1){l.push({...F,modus:1,klar:q.klar,teil:q.e});continue}
  const p=x*q.m,i=Math.floor(p)%q.m,t=q.m>1?p-Math.floor(p):0,a=q.M.subarray(i*12,i*12+12),b=q.M.subarray((i+1)%q.m*12,(i+1)%q.m*12+12),leer=z=>!(z[0]||z[1]||z[2]||z[4]||z[5]||z[6]),m=new Float32Array(16);
  if(leer(a)&&leer(b))continue;const r=t<.5?a:b;if(leer(r))continue;
  const sprung=leer(a)||leer(b)||Math.hypot(a[3]-b[3],a[7]-b[7],a[11]-b[11])>1.3;
  for(let s=0;s<4;s++){let la=0,lb=0,lm=0;for(let z=0;z<3;z++){const A=sprung?r[z*4+s]:a[z*4+s],B=sprung?A:b[z*4+s],v=A+(B-A)*t;m[s*4+z]=v;la+=A*A;lb+=B*B;lm+=v*v}if(s<3&&lm>1e-12){const f=(Math.sqrt(la)*(1-t)+Math.sqrt(lb)*t)/Math.sqrt(lm);for(let z=0;z<3;z++)m[s*4+z]*=f}}
  m[15]=1;ruecke(q,m);const k=(i,j)=>m[(i+1)%3*4+(j+1)%3]*m[(i+2)%3*4+(j+2)%3]-m[(i+1)%3*4+(j+2)%3]*m[(i+2)%3*4+(j+1)%3],n=new Float32Array(9);let g=0;for(let a=0;a<3;a++)for(let c=0;c<3;c++){n[a*3+c]=k(a,c);g=Math.max(g,Math.abs(n[a*3+c]))}if(g>0)for(let a=0;a<9;a++)n[a]/=g;
  l.push({...F,modus:0,klar:q.klar,M:m,N:n})}
 return l}
/* ---- Startseite: Kilo läuft zwischen den Hanteln herum ----
   Zu jedem Hantelbild gehört eine Datei mit Kamera und Weg (128 Stützstellen über T Sekunden) und ein Bild mit der Tiefe jedes Punkts, damit er hinter den Hanteln verschwindet. */
const szenen=new Map;let heimBild='';
function szeneVon(n){if(!szenen.has(n)){const p=(async()=>{const d=await(await hol('start/'+n+'.json')).json(),b=new Image();b.src=ORT+'start/'+n+'-tiefe.webp?'+STAND;await b.decode();const g=Z.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,b);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.BROWSER_DEFAULT_WEBGL);Z.para(g.TEXTURE_2D,g.LINEAR,g.LINEAR);return{...d,tiefe:t}})();p.catch(()=>szenen.delete(n));szenen.set(n,p)}return szenen.get(n)}
function aufDemWeg(s,zeit){// Ort, Blick und Schritt zur Zeit: weich zwischen den Stützstellen
 const M=s.X.length,t=zeit%s.T,p=t/s.T*M,i=Math.floor(p),f=p-i,w=(k,um=0)=>{const a=s[k],g=j=>a[(j+M)%M]+um*Math.floor(j/M);return cr(g(i-1),g(i),g(i+1),g(i+2),f)};
 const X=w('X'),Y=w('Y'),h=w('h',s.um),ph=w('ph',s.n*2*Math.PI),a=Math.max(0,Math.min(1,w('a'))),at=Math.sin(2*Math.PI*t/s.T*Math.round(s.T/2.1)),H=schritt(ph,a,at,zeit);H.yaw=h*180/Math.PI;
 return{h:H,ort:s.ort.map((x,k)=>(x-[X,Y,s.z][k])/s.g),geht:a>.05,zu:s.blinz.some(b=>t>=b&&t<b+.15)}}
function schritt(ph,a,at,zeit){const sin=Math.sin,cos=Math.cos,ru=Math.max(0,1-a),H={...RUHE};
 // Ein Schritt je Bein: 60 % steht der Fuß am Boden und wandert so schnell nach hinten, wie der Körper nach vorn kommt, dann schwingt er vor. Darum rutscht nichts.
 const bein=q=>{q-=Math.floor(q);if(q<.6)return[q/.6*2-1,0];const u=(q-.6)/.4;return[cos(Math.PI*u),sin(Math.PI*u)**1.5]},z=ph/(2*Math.PI),[yl,hl]=bein(z),[yr,hr]=bein(z+.5),last=sin(ph-.35); // last: Gewicht wandert über den stehenden Fuß
 // Das Becken sinkt beim Aufsetzen und hebt sich über dem stehenden Bein, die Arme schwingen gegengleich zu den Beinen
 H.q=1+.010*ru*at;H.vor=3.2*a;H.twist=4*a*cos(ph-.25);H.lean=-.018*a*last;H.X=0;H.fyl=.42*a*yl;H.fyr=.42*a*yr;H.fl=.25*a*hl;H.fr=.25*a*hr;H.H=a*(-.06+.028*cos(2*ph-1.2*Math.PI));
 H.kn=1.5+1.0*a*cos(2*ph-1.5)+1.2*ru*at;H.ks=1.0*a*last+ru*1.6*sin(zeit*.7);
 const f=a*cos(ph+.15),arm=f=>[.21-.06*Math.max(f,0)+.012*ru*at,-.05-.36*f-.02*ru*at,-(1.03-.10*Math.max(f,0)-.03*Math.abs(f))+.012*ru*at];H.arm=[arm(f),arm(-f)];return H}
/* ---- Startseite: Drehbuch ----
   Ferrito steht nicht einfach da. Er kommt von außen herein (geht, joggt oder springt von oben), zeigt sich, trainiert oder macht etwas anderes, dreht eine Runde um die Hanteln und geht auch wieder hinaus.
   Das Drehbuch ist eine Liste von Akten {art, t0, t1}: ein, akt (Bewegung eines Stickers in voller Größe), runde (der Weg aus der Datei), warte, aus, weg. weiter() hängt den nächsten an, der Zufall wählt, keine Bewegung kommt kurz nacheinander zweimal.
   EIN: Richtungen in Grad, aus denen er kommen kann, ohne durch eine Hantel zu laufen (0 von rechts, 90 von hinten, -90 von vorn). Auf dem Scheibenstapel gibt es keinen Weg, dort springt er. */
const EIN={liegend:[0,38,-32],langhantel:[0,-32],kugel:[0,36,-32],scheiben:[],stapel:[0,-30]};
const PLATZ={liegend:[.15,-.56]}; // wo er sich zeigt, wenn der Anfang der Runde halb hinter der Hantel liegt: Abstand dazu
// Sticker, die in voller Größe und von schräg oben gut aussehen: für den Auftritt, als Training und für alles andere
const AUFTRITT='stark cool hi jubel held klatsch'.split(' '),TRAINING='curl kettle knie kreuz boxen seil hampel expander scheibe stark'.split(' '),SONST='tanz gitarre selfie salto cool jubel hi wasser shake stoppuhr schwitz banane denk musik kopfstand kaffee'.split(' ');
const TEMPO=1.55,SCHRITT=4.64,FALL=30; // Figurlängen je Sekunde, Schrittphase je Figurlänge (passt zum Gang in den Dateien), Fallbeschleunigung
const weich=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},halb=w=>((w+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,wahl=l=>l[Math.floor(Math.random()*l.length)];
let buch=null;
const bereitAkt=new Map; // Sticker, die samt Gesichtern geladen sind
export function ladeAkt(id){if(bereitAkt.has(id))return Promise.resolve();bereitAkt.set(id,null);return bewegung(id).then(async j=>{j.gt=await Promise.all(j.f.map(gesicht));bereitAkt.set(id,j)}).catch(()=>{bereitAkt.delete(id)})}
const passt=(b,id)=>lookFuer(b.look,id)===b.look; // trägt er etwas, das der Sticker selbst mitbringt, passt der nicht
function vorladen(b,l,n=1){const frei=l.filter(id=>!bereitAkt.has(id)&&passt(b,id));for(let i=0;i<n&&frei.length;i++)ladeAkt(frei.splice(Math.floor(Math.random()*frei.length),1)[0])}
// Ist Ferrito an der Stelle P in der Höhe H noch im Bild?
function imBild(s,P,hoch,H=0){const m=s.ort.map((x,k)=>(x-[P[0],P[1],s.z][k])/s.g),K=M4.mal(M4.linse(s.mm,1/hoch,s.sy,s.sx),M4.blick(m,m.map((x,k)=>x+s.ax[k]),s.oben));
 for(const p of[[-1.1,0,0],[1.1,0,0],[-1.1,0,3.7],[1.1,0,3.7],[0,0,1.8]]){const q=[0,1,3].map(i=>K[i]*p[0]+K[4+i]*p[1]+K[8+i]*(p[2]+H)+K[12+i]);if(q[2]>0&&Math.abs(q[0]/q[2])<1.02&&Math.abs(q[1]/q[2])<1.02)return true}return false}
function draussen(s,Z,w,hoch){const d=[Math.cos(w*Math.PI/180),Math.sin(w*Math.PI/180)];let L=.4;while(L<7&&imBild(s,[Z[0]+d[0]*L,Z[1]+d[1]*L],hoch))L+=.1;return{L:L+.15,r:d}}
function hoehe(s,Z,hoch){let H=2;while(H<14&&imBild(s,Z,hoch,H))H+=.25;return H+.5}
const rundeAb=s=>{let i=3;while(i<s.a.length&&s.a[i]<.02)i++;return(i-1)*s.T/s.X.length}; // so lange steht er in der Datei am Anfang
// Ein gerader Gang zum Punkt Z hin oder von ihm weg: r zeigt von Z nach draußen, L ist die Strecke, hs und he sind Blick am Anfang und am Ende, ba die Zeit zum Anlaufen (0: er ist schon unterwegs)
function gang(s,o){const br=.8,ba=o.ba||0;let v=o.tempo;if(o.L<v*(ba+br)/2)v=o.L/((ba+br)/2);const hp=o.raus?Math.atan2(o.r[0],-o.r[1]):Math.atan2(-o.r[0],o.r[1]),dh=halb(o.raus?hp-o.hs:o.he-hp),td=Math.abs(dh)<.3?.3:.75;
 return{...o,v,ba,br,lauf:o.lauf||1,hp,dh,td,tw:ba+br+(o.L-v*(ba+br)/2)/v,d:ba+br+(o.L-v*(ba+br)/2)/v+td}}
const platz=(s,b)=>{const p=PLATZ[b.start];return p?[s.X[0]+p[0],s.Y[0]+p[1]]:[s.X[0],s.Y[0]]};
// Die Akte. Jeder gibt zurück, was imBuch() zum Rechnen braucht, d ist die Dauer
const AKT={
 ein(s,b,wie,w){if(wie==='sprung'){const H=hoehe(s,platz(s,b),b.hoch),fall=Math.sqrt(2*H/FALL);return{wie,H,fall,d:fall+.9}}
  const Z=platz(s,b);return gang(s,{wie,Z,...draussen(s,Z,w,b.hoch),tempo:TEMPO*s.g*(wie==='joggen'?1.9:1),lauf:wie==='joggen'?1.35:1,he:s.h[0]})},
 aus(s,b,wie,w){if(wie==='sprung'){const H=hoehe(s,platz(s,b),b.hoch);return{wie,H,v0:Math.sqrt(2*FALL*(H+1)),d:.45+Math.sqrt(2*(H+1)/FALL)}}
  const Z=platz(s,b);return gang(s,{wie,raus:true,Z,...draussen(s,Z,w,b.hoch),tempo:TEMPO*s.g,hs:s.h[0]})},
 // vom Platz zum Anfang der Runde und zurück, wo beides nicht derselbe Punkt ist
 hin(s,b){const Z=[s.X[0],s.Y[0]],P=platz(s,b),L=Math.hypot(P[0]-Z[0],P[1]-Z[1]);return gang(s,{wie:'gehen',Z,r:[(P[0]-Z[0])/L,(P[1]-Z[1])/L],L,tempo:TEMPO*s.g,ba:.5,von:s.h[0],he:s.h[0]})},
 her(s,b){const P=[s.X[0],s.Y[0]],Z=platz(s,b),L=Math.hypot(P[0]-Z[0],P[1]-Z[1]);return gang(s,{wie:'gehen',Z,r:[(P[0]-Z[0])/L,(P[1]-Z[1])/L],L,tempo:TEMPO*s.g,ba:.5,von:s.h[0],he:s.h[0]})},
 akt(s,b,id){const j=bereitAkt.get(id);return j&&{j,d:Math.max(1,Math.round(6.5/j.D))*j.D+.9}},
 runde:s=>({d:s.T-rundeAb(s)+3*s.T/s.X.length}),warte:(s,b,d)=>({d}),weg:(s,b,d)=>({d})};
function weiter(B,s,b){
 const v=B.akte.at(-1),neu=(art,...a)=>{const o=AKT[art](s,b,...a);if(!o)return null;o.art=art;o.t0=v?v.t1:0;o.t1=o.t0+o.d;B.akte.push(o);return o},wege=EIN[b.start]||[];
 if(B.plan){const n=B.plan[0];if(!n)return neu('warte',60);if(n[0]==='akt'&&!bereitAkt.get(n[1])){ladeAkt(n[1]);return neu('warte',.25)}B.plan.shift();return neu(...n)} // fester Ablauf für die Tests
 const akt=l=>{const da=l.filter(id=>bereitAkt.get(id)&&passt(b,id)&&!B.zuletzt.includes(id));vorladen(b,[...TRAINING,...SONST],2);if(!da.length)return null;const id=wahl(da);B.zuletzt.push(id);if(B.zuletzt.length>6)B.zuletzt.shift();B.seit++;B.ohne++;return neu('akt',id)},
  irgendein=()=>akt(Math.random()<.55?TRAINING:SONST)||akt([...TRAINING,...SONST]),runde=()=>{B.ohne=0;return neu(PLATZ[b.start]?'hin':'runde')};
 if(!v||v.art==='weg'){// Einlauf: nie derselbe wie beim letzten Mal
  let alt='';try{alt=localStorage.getItem('eisen.heim')||''}catch(e){}
  const l=[...wege.flatMap(w=>[['gehen',w],['gehen',w],['joggen',w]]),['sprung',0],...(wege.length?[]:[['sprung',1]])].filter(x=>x.join()!==alt),e=wahl(l);try{localStorage.setItem('eisen.heim',e.join())}catch(e){}
  B.seit=0;B.ohne=1;return neu('ein',...e)}
 if(v.art==='ein')return akt(AUFTRITT)||irgendein()||neu('warte',1.2);
 if(v.art==='aus')return neu('weg',1.2+Math.random()*1.5);
 if(v.art==='hin')return neu('runde');
 if(v.art==='runde'&&PLATZ[b.start])return neu('her');
 if(v.art==='runde'||v.art==='her')return irgendein()||neu('warte',1.5);
 if(v.art==='warte')return irgendein()||(B.ohne?runde():neu('warte',1.5));
 const z=Math.random();
 if(B.seit>=2&&z<.28)return wege.length?neu('aus','gehen',wahl(wege)):neu('aus','sprung');
 if(B.ohne&&z<.7)return runde();
 return neu('warte',.6+Math.random()*.8)}
// Wo Ferrito zur Zeit t des Drehbuchs ist und was er tut: Haltung h, Ort der Kamera, ob er sich schnell bewegt, Augen zu, dazu die Bewegung eines Stickers {j, x, m}
function imBuch(B,s,b,t,zeit){
 while(!B.akte.length||B.akte.at(-1).t1<=t){weiter(B,s,b);if(B.akte.length>40)B.akte.splice(0,20)}
 const A=B.akte.find(a=>t<a.t1),u=Math.max(0,t-A.t0),P0=platz(s,b),at=Math.sin(zeit*1.5),zu=zeit%3.7<.15,ort=P=>s.ort.map((x,k)=>(x-[P[0],P[1],s.z][k])/s.g),steh=()=>{const H=schritt(0,0,at,zeit);H.yaw=s.h[0]*180/Math.PI;return H};
 if(A.art==='runde')return{...aufDemWeg(s,rundeAb(s)+u),zu};
 if(A.art==='weg')return{weg:true};
 if(A.art==='warte')return{h:steh(),ort:ort(P0),zu};
 if(A.art==='akt')return{h:steh(),ort:ort(P0),zu,akt:{j:A.j,x:Math.max(0,u-.45)/A.j.D%1,m:weich(Math.min(u,A.d-u)/.45)}};
 if(A.wie==='sprung'){const H=steh();let hub=0,q=1,arm;// von oben landen und nachfedern, oder in die Knie und nach oben weg
  if(A.art==='ein'){const f=u-A.fall;if(f<0){hub=A.H-.5*FALL*u*u;arm=1}else{q=1-.30*Math.exp(-5.5*f)*Math.cos(11*f);arm=Math.exp(-6*f)}}
  else{const f=u-.45;if(f<0){q=1-.22*weich(u/.35);arm=-.4*weich(u/.35)}else{hub=A.v0*f-.5*FALL*f*f;arm=Math.min(1,f*8)}}
  H.H=hub;H.q=q;H.arm=H.arm.map(a=>[a[0]+.16*arm,a[1]-.10*Math.abs(arm),a[2]+(arm>0?1.75:.1)*arm]);if(hub>.05){H.fl=H.fr=.12;H.kn=-6}
  return{h:H,ort:ort(P0),geht:true,zu:false}}
 // gehen oder joggen: anlaufen, gleichmäßig gehen, am Ziel bremsen und zum Blick nach vorn drehen. Hinaus läuft dieselbe Rechnung rückwärts (tt), die Beine gehen trotzdem vorwärts
 const raus=!!A.raus,v=A.v,T0=A.ba,T1=A.tw-A.br,La=v*T0/2,weg=x=>x<=0?0:x<T0?v*x*x/(2*T0):x<T1?La+v*(x-T0):x<A.tw?La+v*(T1-T0)+v*(x-T1)-v*(x-T1)**2/(2*A.br):A.L,tt=raus?A.d-u:u,
  rest=A.L-weg(tt),tempo=(weg(tt+.02)-weg(tt-.02))/.04,ud=Math.max(0,Math.min(1,(tt-A.tw)/A.td)),a=A.lauf*tempo/A.tempo+.45*Math.sin(Math.PI*ud),
  ph=(raus?-1:1)*(SCHRITT*A.tempo/s.g/A.lauf*Math.min(tt,A.tw)+2.6*A.td*(1-Math.cos(Math.PI*ud))/Math.PI),H=schritt(ph,a,at,zeit);
 let yaw=A.hp+(raus?-1:1)*A.dh*weich(ud);if(A.von!=null)yaw+=halb(A.von-A.hp)*(1-weich(u/.5));H.yaw=yaw*180/Math.PI;
 return{h:H,ort:ort([A.Z[0]+A.r[0]*rest,A.Z[1]+A.r[1]*rest]),geht:true,zu}}
/* ---- Übungen vormachen ---- Bewegung, Hanteln und Geräte stehen in uebung.js */
const SPIEL=8;let uSeit=['',0]; // acht Wiederholungen, dann ruht er, das schont den Akku
let U=null,uLad=null;const uNetze=new Map;
const uebung=()=>uLad||=import('./uebung.js?7').then(m=>U=m).catch(e=>{uLad=null;throw e});
function uNetz(b,n){const k=n==='seil'||n==='arm'||n==='ende'?n:[b.ueb,n,b.pl,b.kh].join('|');if(!uNetze.has(k)){const m=U.netz(b.ueb,n,{pl:b.pl||[20],kh:b.kh});uNetze.set(k,{...Z.feld([[0,m.v,3],[1,m.n,3],[4,m.C,4],[5,m.E,3]],m.i)});
  if(uNetze.size>40){const[a,x]=uNetze.entries().next().value;uNetze.delete(a);Z.frei(x)}}else{const x=uNetze.get(k);uNetze.delete(k);uNetze.set(k,x)}return uNetze.get(k)}
function uDinge(b,h){return U.sachen(b.ueb,h).map(([n,M])=>{const k=(i,j)=>M[(i+1)%3*4+(j+1)%3]*M[(i+2)%3*4+(j+2)%3]-M[(i+1)%3*4+(j+2)%3]*M[(i+2)%3*4+(j+1)%3],N=new Float32Array(9);let g=1e-9;for(let a=0;a<9;a++){N[a]=k(a/3|0,a%3);g=Math.max(g,Math.abs(N[a]))}return{...uNetz(b,n),modus:0,M,N:N.map(x=>x/g)}})}
/* ---- Aussehen ---- */
let Z=null,O=null,koerper=null,start=null;
const stuecke=new Map,gesichter=new Map,looks=new Map;
const stueck=n=>{if(!stuecke.has(n)){const p=teile('z-'+n);p.catch(()=>stuecke.delete(n));stuecke.set(n,p)}return stuecke.get(n)};
function gesicht(n){
 if(!gesichter.has(n)){const p=(async()=>{const b=new Image();b.src=ORT+'g/'+n.replace(/\//g,'_').replace(/,/g,'-')+'.webp?'+STAND;await b.decode();return Z.bildTex(b)})();p.catch(()=>gesichter.delete(n));gesichter.set(n,p)}
 return gesichter.get(n)}
const ARTEN={glanz:1,eis:2,lava:3,galaxie:4,regenbogen:5,diamant:6};
const lookFuer=(nr,bew)=>{const[a,f,k]=nr.split('|');return[a,f,(k?k.split(','):[]).filter(e=>{const z=O.zeug.find(q=>q[0]===e.split('.')[0]);if(bew==='uebung'&&z&&z[2]==='ruecken')return false;return z&&!(OHNE[z[2]]||[]).includes(bew)}).join()].join('|')};
function look(nr){// nr: Stufen|Farbe|Kleidung
 const s=nr;if(looks.has(s)){const p=looks.get(s);looks.delete(s);looks.set(s,p);return p}
 const p=(async()=>{const[a,f,k]=nr.split('|'),st=[...a].map(x=>x/5),F=O.farben.find(x=>x[0]===f)||O.farben[0],[f0,f1,f2]=(F[0]==='blau'?'#16267A,#6480F4,#A9C0FF':F[3]).split(',').map(rgb);
  const an=[...(k?k.split(','):[]).filter(e=>e!=='tier'),'tier'].map(e=>e.split('.')),T=await Promise.all(an.map(([n])=>stueck(n))),kleider=[],kn=[];
  const lang=koerper.map(q=>new Float32Array(q.v.length/3).fill(1));T.flat().forEach(q=>{if(q.frei){const l=lang[TEILE.indexOf(q.e)];q.frei.forEach((v,i)=>{l[i]=Math.min(l[i],v/255)})}});
  const eng=q=>q;
  for(const[i,q]of koerper.entries()){if(i<6){kn.push(Z.netz(q,st,lang[i]));await warte()}}
  {const f=Z.netz(koerper[6],st,null),Sw=U.schwanz();kn.push(f,f,Z.netz(Sw,st,Sw.kurz))}
  for(const[i,[n,c]]of an.entries())for(let q of T[i]){const da=x=>an.some(([m])=>m===x),pl=x=>(O.zeug.find(z=>z[0]===x)||[])[2]||'';
   if(n.endsWith('guertel')&&!da('sakko')&&an.some(([m])=>pl(m).includes('oben')))q={...q,v:q.v.map((x,i)=>i%3===2?x:x*(da('anzugweste')?1.09:1.055))}; // über einem Oberteil etwas weiter
   // Schmuck auf der Brust liegt auf der obersten Lage, die Krawatte unter Weste und Sakko
   const ob=an.some(([m])=>pl(m).includes('oben')),hoch=n==='ansteckblume'?da('sakko')?.10:da('anzugweste')?.07:ob?.035:0:['kette','medaille','blumenkette','fliege','krawatte'].includes(n)?da('sakko')&&n!=='krawatte'&&n!=='fliege'?.085:da('anzugweste')&&n!=='krawatte'&&n!=='fliege'?.06:ob?.03:0:0;
   if(hoch&&q.no)q={...q,v:q.v.map((x,i)=>x+q.no[i]/127*hoch)};
   const w=(O.stoffe.find(x=>x[0]===(c||(O.zeug.find(z=>z[0]===n)||[])[6]))||O.stoffe[0])[3];const weit=x=>x;const lang2=n==='umhang'?{...q,v:q.v.map((x,i)=>{const z=q.v[i-i%3+2];return i%3===2?(x>1?x:1-(1-x)*1.38):x*(i%3?.95:1.04)*(z<1?1-.10*(1-z):1)})}:null;kleider.push({...Z.netz(lang2||weit(eng(q)),st,null,true),tier:n==='tier',...(n==="umhang"?{nr:9}:{}),art:ART[n]||1,f:rgb(w),f2:rgb(w==='#FFFFFF'?'#16205E':'#EDEFF4'),druck:DRUCK.includes(n),zeichen:{cap:2,jacke:3,hemd:4,anzugweste:5,sakko:6}[n]||0,hose:HOSE.includes(n)&&q.e==='rumpf'?['hemd','anzugweste','sakko'].some(da)?2:1:0});if(q.e==='fl')kleider.push({...kleider.at(-1),nr:7});await warte()}
  return{koerper:kn,kleider,farbe:{f0,f1,f2,art:ARTEN[F[4]]||0}}})();
 looks.set(s,p);p.catch(()=>looks.delete(s));
 if(looks.size>7)for(const[k,v]of looks)if(![...B].some(b=>b.lk===k||b.lv===k)){looks.delete(k);Promise.resolve(v).then(l=>{l.weg=true;[...new Set([...l.koerper,...l.kleider])].forEach(x=>Z.frei(x))}).catch(()=>0);break}
 return p}
/* ---- Leinwände ---- */
const B=new Set;let laeuft=false,guete=3,mittel=16,letzte=0,ruhe=0;
const inBenutzung=id=>[...B].some(b=>b.bew===id);
// Nimmt das Handy der Seite die Grafik weg (etwa im Hintergrund), wird alles neu aufgebaut
function verloren(){const l=[...B];B.clear();laeuft=false;Z=null;start=null;looks.clear();gesichter.clear();szenen.clear();uNetze.clear();bereitAkt.clear();buch=null;for(const k of[...bewegungen.keys()])if(k!=='stand')bewegungen.delete(k);const neu=()=>l.filter(b=>b.c.isConnected).forEach(b=>zeig(b.c,{...b,von:null,l2:null,an:false,da:false,fertig:false,gleich:false}));document.hidden?document.addEventListener('visibilitychange',neu,{once:true}):setTimeout(neu,400)}
export function bereit(o){// einmal: Grafik, Fell und Körper laden. Schlägt es fehl, bleibt die App bei den Bildern
 O=O||o;return start||=(async()=>{const z=Z=new Zeichner();z.dann=verloren;[koerper]=await Promise.all([koerper||teile('koerper'),uebung()]);await Z.faser();const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');try{await document.fonts.load('900 190px "Big Shoulders Display"')}catch(e){}x.font='900 150px "Big Shoulders Display",Impact,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('EISENTO',256,256,460);Z.druck=Z.bildTex(c);return true})().catch(e=>{start=null;throw e})}
const KAM={ort:[0,-9.6,2.45],ziel:[0,0,2.08]};
const WEIT={jubel:.9,hampel:.94,schock:.95}; // springt hoch: Platz für die Hörner
function linseVon(j,rand){const z=j.z*(WEIT[j.id]||1);let mm=74*z,sy=j.sy??.472*(1-z)
 if(rand){mm*=330/360;sy=sy*330/360-.0639}else if(j!==atem)sy-=.05;return{...KAM,mm,sy}}
async function lade(b){
 if(b.ueb){await uebung();if(!U.kennt(b.ueb))throw Error('Übung');b.lk=lookFuer(b.look,'uebung');const l=await look(b.lk);b.g=await Promise.all(['auf/froh','anstr/zaehne','zu/froh','gross/klein/sorge'].map(gesicht));b.l=l;b.j=atem;b.fix??=b.fest!=null;if(O.ruhig()&&!b.fix)b.fest=U.DAUER*U.standbild(b.ueb,b.fe);return}
 if(b.start){b.lk=b.look;const[s,l]=await Promise.all([szeneVon(b.start),look(b.lk)]);b.g=await Promise.all([gesicht('ernst'),gesicht('ernstzu')]);b.s3=s;b.l=l;b.j=atem;if(b.fest==null&&!b.dreh){vorladen(b,AUFTRITT);vorladen(b,[...TRAINING,...SONST],2)}return}
 b.lk=lookFuer(b.look,b.bew);b.lv=b.von&&lookFuer(b.von,b.bew);const[j,l,l2]=await Promise.all([bewegung(b.bew),look(b.lk),b.lv&&look(b.lv)]);b.l2=l2;b.g=await Promise.all(j.f.map(gesicht));b.j=j;b.l=l}
const stelle=(h,fi,l,b)=>({ue:fi,faust:!/boxhand/.test(b.lk),mitte:h,haltung:{...h,q:fi.q,H:0,X:0,tief:0,yaw:0,roll:0,salto:0,fl:0,fr:0,fyl:0,fyr:0}});
function zeichne(b,x,zeit,lagen){
 const c=b.c,n=c.width,j=b.j,alt=b.l2&&zeit-b.ab<1.5,l=alt?b.l2:b.l;if(b.l2&&!alt&&!b.um){b.um=true;b.wechsel&&b.wechsel()}if(l.weg)return false;
 if(b.ueb){if(b.seit==null){if(uSeit[0]!==b.ueb||zeit-uSeit[1]>SPIEL*U.DAUER)uSeit=[b.ueb,zeit];b.seit=uSeit[1]}
  const v=b.fest??Math.min(zeit-b.seit,SPIEL*U.DAUER);b.ruht=b.fest==null&&v>=SPIEL*U.DAUER;const h=U.haltung(b.ueb,v,b.fe),H=Math.round(n*(b.hoch||1)),t=(zeit+1)%4.7;
  Z.mal({gr:n,hoch:b.hoch,haltung:{...RUHE,q:1+.006*Math.sin(zeit*2.2),vor:h.vor,kn:h.kopf},ue:h,faust:!/boxhand/.test(b.lk),koerper:l.koerper,kleider:l.kleider,dinge:uDinge(b,h),farbe:l.farbe,gesicht:b.g[b.fe>=0?3:h.h>.35&&h.h<.97?1:t<.15?2:0],kam:U.kamera(b.ueb,b.hoch||1,b.alle),lagen:Math.min(lagen,16),zeit});
  const k=c.getContext('2d');k.globalCompositeOperation='copy';k.drawImage(Z.c,0,Z.gr-H,n,H,0,0,n,H);vorher.delete(b.s);vorher.set(b.s,c);return true}
 if(b.start){const s=b.s3,H=Math.round(n*b.hoch),k=c.getContext('2d');let w;
  if(b.fest!=null&&!b.dreh)w=aufDemWeg(s,b.fest);// „Bewegung reduzieren“: er steht an seinem Platz
  else{const D=b.dreh||(buch&&buch.name===b.start?buch:buch={name:b.start,akte:[],zuletzt:[],seit:0});if(D.ab==null)D.ab=zeit;else if(zeit-D.mal>3)D.ab+=zeit-D.mal;D.mal=zeit;w=imBuch(D,s,b,b.fest??zeit-D.ab,zeit)} // war die Seite zu, geht es dort weiter
  if(w.weg){k.clearRect(0,0,n,H);vorher.set(b.s,c);b.takt=b.takte[1];return true}
  const m=w.ort;let h=w.h,sachen=[],ges=b.g[+w.zu];b.takt=w.geht?b.takte[0]:w.akt?22:b.takte[1];
  if(w.akt&&w.akt.m>0){const{j,x,m}=w.akt,hs=werte(j.c,x);if(j.id==='klatsch')for(const s of'lr'){hs['dreh'+s]=hs['dreh'+s]*2.6-5;hs['vorn'+s]=78}
   h={...h};for(const k in hs)if(typeof hs[k]==='number')h[k]=(w.h[k]||0)+(hs[k]-(w.h[k]||0))*m;h.st=m;
   if(m>.5)ges=j.gt[+j.g[Math.floor(x*32)%32]]||j.gt[0]}
  const fi=U.figur(h,'voll',w.akt&&w.akt.j.id);
  if(w.akt&&w.akt.m>.5){const g=weich(w.akt.m*2-1);sachen=dinge(w.akt.j,w.akt.x,h,fi,true);if(g<1)for(const q of sachen)if(q.modus===0)for(let i=0;i<12;i++)if(i%4<3)q.M[i]*=g} // Gegenstände wachsen in die Hand
  Z.mal({gr:n,hoch:b.hoch,...stelle(h,fi,l,b),koerper:l.koerper,kleider:l.kleider,dinge:sachen,farbe:l.farbe,gesicht:ges,kam:{ort:m,ziel:m.map((x,k)=>x+s.ax[k]),oben:s.oben,mm:s.mm,sx:s.sx,sy:s.sy},szene:{tiefe:s.tiefe,nah:s.nah,fern:s.fern,g:s.g,licht:.88},lagen:Math.min(lagen,13),zeit});
  k.globalCompositeOperation='copy';k.drawImage(Z.c,0,Z.gr-H,n,H,0,0,n,H);vorher.set(b.s,c);return true}
 const h=werte(j.c,x),gi=Math.floor(x*32)%32;if(b.gang!=null)Object.assign(h,schritt(b.gang*2*Math.PI,1,0,0));if(b.zeit!=null)h.zeit=b.zeit;if(j.id==='klatsch')for(const s of'lr'){h['dreh'+s]=h['dreh'+s]*2.6-5;h['vorn'+s]=78} // breite Brust: die Fäuste treffen sich erst weiter vorn
 Object.assign(h,b.haltung||{});
 const fi=U.figur(h,b.bew==='stand'?'voll':b.bew==='geist'?'geist':'stick',b.bew);Z.mal({gr:n,...stelle(h,fi,l,b),koerper:l.koerper,kleider:b.nur?l.kleider.filter(k=>!k.tier):l.kleider,dinge:dinge(j,x,h,fi),farbe:l.farbe,gesicht:b.g[+j.g[gi]]||b.g[0],kam:b.kam||linseVon(j,b.rand),lagen,nur:b.nur,zeit,rand:b.rand?.0125:0});
 const k=c.getContext('2d');k.globalCompositeOperation='copy';k.drawImage(Z.c,0,Z.gr-n,n,n,0,0,n,n);if(b.bew==='stand')zuletzt=c;if(b.s){vorher.delete(b.s);vorher.set(b.s,c);if(vorher.size>30)vorher.delete(vorher.keys().next().value)}return true}
const LAGEN=[9,13,18,24];
function takt(t){
 for(const b of B)if(!b.c.isConnected){B.delete(b);auge&&auge.unobserve(b.c)}
 if(!B.size||!Z||Z.weg){laeuft=false;return}
 requestAnimationFrame(takt);const d=t-letzte;letzte=t;
 const faellig=[...B].filter(b=>b.da&&b.sicht&&!b.ruht&&(!b.fertig||!O.ruhig())&&t-(b.zul||-1e4)>=b.takt*(guete?1:2)-4).sort((a,b)=>(a.zul||0)-(b.zul||0));if(!faellig.length)return;
 // Kommt das Handy nicht mit: erst weniger Fellschichten, dann weniger Leinwände je Bild
 if(d<200){mittel+=(d-mittel)*.06;if(mittel>30&&t-ruhe>900&&guete>0){guete--;ruhe=t;mittel=20}}
 for(const b of faellig.slice(0,guete>1?4:2)){
  const s=b.c.width<420?Math.min(guete,2):guete,zeit=t/1000,x=O.ruhig()?b.still:(zeit/b.j.D)%1;if(!b.fertig)b.ab=O.ruhig()?-9:zeit;
  try{if(zeichne(b,x,O.ruhig()?0:zeit,LAGEN[s])){b.zul=t;if(!b.fertig){b.fertig=true;b.dann&&b.dann()}if(b.einmal){B.delete(b);auge&&auge.unobserve(b.c)}}}catch(e){B.delete(b);b.schief&&b.schief(e)}}}
let auge=null,zuletzt=null;
const vorher=new Map; // letzte Leinwand je Bild, damit ein Neuaufbau der Seite nicht blinkt
function starte(b){// laden, sobald die Leinwand in die Nähe kommt
 if(b.an)return;b.an=true;bereit().then(()=>lade(b)).then(()=>{b.da=true;if(!laeuft){laeuft=true;letzte=performance.now();requestAnimationFrame(takt)}}).catch(e=>{B.delete(b);b.schief&&b.schief(e)})}
const gross=(b,n)=>{if(b.c.width!==n){b.c.width=n;b.c.height=Math.round(n*(b.hoch||1))}};
// Einen Kilo in eine Leinwand setzen: {bew: Sticker oder 'stand', ueb: Übung mit pl Scheiben je Seite und kh Größe der Kurzhantel, hoch: Höhe zu Breite, look, gr: Bildpunkte, von: Aussehen davor, rand: weißer Rand, takt: ms je Bild, einmal: nur ein Bild, gleich: letztes Bild als Anfang, dann, wechsel, schief}
export function zeig(c,o){
 const b={c,takt:33,still:.1,sicht:!window.IntersectionObserver,gr:300,takte:[16,33],...o};for(const a of B)if(a.c===c)B.delete(a);b.s=[b.bew,b.look,b.rand?1:0].join();
 if(b.ueb)b.s='ueb-'+b.ueb+b.look;
 if(b.start){b.s='heim-'+b.start+b.look;if(O&&O.ruhig())b.fest=3.6;if(heimBild!==b.start){heimBild=b.start;buch=null}}
 B.add(b);gross(b,b.gr);const v=o.gleich?zuletzt:vorher.get(b.s);if(v&&v!==c&&v.width>1){c.getContext('2d').drawImage(v,0,0,v.width,v.height,0,0,c.width,c.height);b.bekannt=true}
 if(!auge&&window.IntersectionObserver)auge=new IntersectionObserver(l=>l.forEach(e=>{for(const b of B)if(b.c===e.target){b.sicht=e.isIntersecting;if(b.sicht){gross(b,b.gr);starte(b)}else if(b.fertig&&b.rand&&!b.einmal){gross(b,1);b.fertig=false}}}),{rootMargin:'120px'});
 if(auge){auge.unobserve(c);auge.observe(c)}else starte(b);return b}
// Übung noch einmal vormachen
export function nochmal(c){for(const b of B)if(b.c===c&&b.ruht){uSeit=['',0];b.seit=null;b.ruht=false}}
// Häufigen Fehler vormachen (fe: Nummer in FALSCH, -1 heißt richtig). Die Bewegung beginnt von vorn
export function fehler(c,fe){for(const b of B)if(b.c===c){b.fe=fe>=0?fe:null;uSeit=['',0];b.seit=null;b.ruht=false;if(b.fest!=null&&!b.fix&&U)b.fest=U.DAUER*U.standbild(b.ueb,b.fe)}}
// Ein einzelnes Bild, etwa für die Kacheln der Kleidung
export async function bild(c,o){await bereit();const b={c,still:.1,takte:[16,33],...o};B.add(b);try{await lade(b);if(!zeichne(b,b.still,b.zeit||0,b.lagen||16))throw Error('weg')}finally{B.delete(b)}return c}
