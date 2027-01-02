/* 3D patient, probe, needle and drape, drawn with WebGL2 into an offscreen canvas and copied onto the body map.
   Local frame, in cm: x and y as in the scenes, z up out of the skin. Body surface: body.js (BodyParts3D, CC BY 4.0). */
const P3=(()=>{
const S=Math.sin,C=Math.cos,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const fr=(ex,ey,n,cx,cy)=>({ex,ey,n,cx,cy}),yaw=30*RAD,wr=[-.28,0,-.96];
/* ex, ey and n are the scene axes in the body model (x to the patient's right, y front, z head); cx, cy place the scene origin. size is half the grid width. win is the drape opening: centre and half sizes. arm: the right arm is held out, abducted and rolled outward by these degrees. */
const SC={
 ij:{f:fr([C(yaw),-S(yaw),0],[0,0,-1],[S(yaw),C(yaw),0],1.08,-144.6),size:24,floor:-9,win:[.2,-.1,4.5,4.6],view:[.2,.4,15.5]},
 subclav:{reach:4.7,f:fr([-1,0,0],[0,-.42,.9075],[0,.9075,.42],-11,126.75),size:24,floor:-14,win:[0,.2,5.4,4.6],view:[0,.6,16.5]},
 femoral:{f:fr([-1,0,0],[0,0,1],[0,1,0],-4.6,88.4),size:24,floor:-14,win:[-.7,0,4.4,5.2],view:[-.2,.4,16.5]},
 radial:{f:fr([-.96,0,-.28],[-.28,0,.96],[0,1,0],-.96*27-.28*91.4,-.28*27+.96*91.4),size:12,floor:-4.6,win:[.1,.9,3,4.2],view:[.1,.9,10.5],small:1},
 axillary:{f:null,arm:[90,60],size:24,floor:-14,win:[0,.2,4.6,4.8],view:[0,.4,16]},
 piv:{f:null,size:14,floor:-6,win:[0,.4,5,4.4],view:[0,.5,13],small:1},
 /* lean: as in anatomy-build/mk.py. prone: the patient lies face down */
 knee:{f:fr([1,0,0],[0,0,1],[0,-1,0],7.9,47),size:24,floor:-12,win:[0,-.7,4.4,5.6],view:[0,-.3,17.5],reach:6.5,lean:.35,prone:1},
 aorta:{f:fr([-1,0,0],[0,0,1],[0,1,0],0,108),size:30,floor:-22,view:[0,0,38],body:1},
 phantom:{size:14,floor:-7,view:[.3,.8,19],syn:(x,y)=>{const d=Math.max(Math.abs(x-.3)-8.7,Math.abs(y-1.1)-5.6);return d>0?-7:-.35*ss(-.5,0,d)}},
 lung:{f:fr([-Math.SQRT1_2,Math.SQRT1_2,0],[0,0,1],[Math.SQRT1_2,Math.SQRT1_2,0],-3,125.5),size:30,floor:-22,view:[1.5,1,31],body:1},
 heart:{f:fr([-1,0,0],[0,0,1],[0,1,0],0,130.5),size:32,floor:-22,view:[1.5,-2.5,40],body:1},
 ruq:{f:fr([-C(84*RAD),S(84*RAD),0],[0,0,1],[S(84*RAD),C(84*RAD),0],-2,115),size:30,floor:-22,view:[-1,-1,42],body:1,side:1,cam:[-90,112],see:[[-90,112],[-90,88],[-62,104],[-118,104]]},
 luq:{f:fr([-C(-98*RAD),S(-98*RAD),0],[0,0,1],[S(-98*RAD),C(-98*RAD),0],2.2,117),size:30,floor:-22,view:[1,-1,42],body:1,side:1,cam:[90,112],see:[[90,112],[90,88],[62,104],[118,104]]},
 pelvis:{f:fr([-1,0,0],[0,0,1],[0,1,0],0,92),size:30,floor:-22,view:[0,2,38],body:1}};
/* the arm swings out about the shoulder (17.2, 137); before that it can roll about its own long axis. */
const SH=[17.2,137],AX=V3.norm([-7.5,-1.5,42]),swingArm=(p,[ab,roll],point=1)=>{ const o=point?[20,-3.5,127]:[0,0,0],q=V3.sub(p,o),c=C(roll*RAD),s=S(roll*RAD),k=V3.dot(q,AX)*(1-c),x=V3.cross(AX,q),t=q.map((v,i)=>v*c-x[i]*s+AX[i]*k+o[i]),ca=C(ab*RAD),sa=S(ab*RAD),h=point?SH:[0,0]; return[h[0]+(t[0]-h[0])*ca-(t[2]-h[1])*sa,t[1],h[1]+(t[0]-h[0])*sa+(t[2]-h[1])*ca]; };
/* inner side of the right upper arm, a hand's breadth below the armpit */
{ const A=SC.axillary,v=p=>swingArm(p,A.arm,0),o=swingArm([16.8,-4,111],A.arm),ex=v([0,-1,0]),ey=v([0,0,1]); A.f=fr(ex,ey,v([-1,0,0]),V3.dot(o,ex),V3.dot(o,ey)); }
/* upper third of the right forearm, palm up, along the line from wrist to elbow */
{ const ey=V3.norm([-2.5,-3.5,21]),x=V3.norm(V3.cross(ey,[0,1,0])),y=V3.cross(x,ey),a=15*RAD,ex=V3.add(V3.mul(x,C(a)),y,-S(a)),n=V3.add(V3.mul(y,C(a)),x,S(a)),o=V3.add([23,-2,104],x,.45); /* turned 15 degrees toward the cephalic vein, as in anatomy-build/mk.py */ SC.piv.f=fr(ex,ey,n,V3.dot(o,ex),V3.dot(o,ey)); }
let gl,cv,prog,U={},raw=null,cache={},bodyVao=null,dead=false,cur=null,sig='',az=0,azT=0,el=52,elT=52,VP,eye,tex,camPreset='front';

const VS=`#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t;
uniform mat4 VP; uniform mat4 M; uniform int mat; uniform vec4 foot; uniform vec4 footB; uniform float br; out vec3 w,N; out vec2 uv;
float box(vec2 q){ vec2 d=q-foot.xy; d=vec2(d.x*footB.x+d.y*footB.y,-d.x*footB.y+d.y*footB.x); vec2 e=abs(d)-foot.zw+.15; return length(max(e,0.))+min(max(e.x,e.y),0.)-.15; }
void main(){ vec4 q=M*vec4(p,1.); N=mat3(M)*n; if(mat==0){ float d=max(box(q.xy),0.),g=footB.z*exp(-d*d/footB.w); q.z-=g; } if(mat!=11) q.z+=br*exp(-q.x*q.x/200.-(q.y+2.)*(q.y+2.)/130.); w=q.xyz; uv=t; gl_Position=VP*q; }`;
const FS=`#version 300 es
precision highp float; precision highp int; in vec3 w,N; in vec2 uv; out vec4 o;
uniform int mat; uniform vec3 eye,col; uniform vec4 foot,footB,win,capA,capB,capC,capD; uniform float alpha,isBody,small,wet,markerSide,cut; uniform sampler2D img,skinT,relT; uniform vec4 skinB,relB,relX,relZ; uniform vec3 relF;
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return .5*vn(p)+.28*vn(p*2.1+3.)+.15*vn(p*4.3+7.)+.07*vn(p*8.9); }
float rbox(vec2 q,vec2 c,vec2 h,float r){ vec2 e=abs(q-c)-h+r; return length(max(e,0.))+min(max(e.x,e.y),0.)-r; }
vec2 footLocal(vec2 q){ vec2 d=q-foot.xy; return vec2(d.x*footB.x+d.y*footB.y,-d.x*footB.y+d.y*footB.x); }
float footD(vec2 q){ return rbox(footLocal(q),vec2(0),foot.zw,.15); }
const vec3 L=vec3(-.42,.38,.82);
const vec3 L2=vec3(.62,-.48,.58);
const vec3 L3=vec3(.12,.84,.42);
/* soft shadow of a capsule on the way to the lamp */
float cap(vec3 p,vec4 a,vec4 b){ if(a.w<=0.) return 1.; vec3 d=normalize(L),u=b.xyz-a.xyz,r=p-a.xyz; float A=dot(u,u),B=dot(u,d),D=dot(u,r),E=dot(d,r),den=A-B*B,s=clamp(den>1e-4?(D-B*E)/den:0.,0.,1.),t=max(B*s-E,0.); s=clamp((B*t+D)/A,0.,1.); vec3 q=r+d*t-u*s; float R=mix(a.w,b.w,s),soft=.12+.13*t; return mix(1.,smoothstep(R-soft*.6,R+soft,length(q)),smoothstep(0.,.05,t+.05)); }
/* muscle under the skin, from relief.js: tilts the light on the skin and moves nothing. relB: the map's corner and size in the body model; relX, relZ: scene to body model; relF: the front of the body */
float rel(vec2 q){ return texture(relT,(q-relB.xy)/relB.zw).x*.51; }
/* returns the tilted normal, and in w how much lighter a ridge or darker a hollow is than its surroundings */
vec4 relief(vec3 n){ vec2 q=vec2(dot(relX.xyz,w)+relX.w,dot(relZ.xyz,w)+relZ.w),e=vec2(.25,0),r=vec2(1.1,0),k=vec2(.78); vec2 b=min(q-relB.xy,relB.xy+relB.zw-q); if(min(b.x,b.y)<1.2) return vec4(n,0); float f=smoothstep(.05,.4,dot(n,relF)); vec3 g=(relX.xyz*(rel(q+e)-rel(q-e))+relZ.xyz*(rel(q+e.yx)-rel(q-e.yx)))*f*3.;
 float m=(rel(q+r)+rel(q-r)+rel(q+r.yx)+rel(q-r.yx)+rel(q+k)+rel(q-k)+rel(q+vec2(k.x,-k.y))+rel(q+vec2(-k.x,k.y)))/8.; return vec4(normalize(n-g+n*dot(g,n)),clamp((rel(q)-m)*f*3.2,-.26,.18)); }
vec3 bump(vec3 n,float s,float k){ vec3 e=vec3(.04/s,0,0); float a=fb(w*s); vec3 g=vec3(fb((w+e.xyy)*s)-a,fb((w+e.yxy)*s)-a,fb((w+e.yyx)*s)-a)/e.x; return normalize(n-k*(g-n*dot(g,n))); }
void main(){ if(cut>1.5&&rbox(w.xy,win.xy,win.zw,.8)>.3) discard; vec3 n=normalize(N),v=normalize(eye-w),l=normalize(L),l2=normalize(L2),l3=normalize(L3); if(dot(n,v)<0.) n=mat==0?normalize(n-1.02*v*dot(n,v)):-n; /* skin is only ever seen from outside: at the edge of the chin its smoothed direction can tip away, and turning it round drew dark specks there */ vec3 c=col,emit=vec3(0.); float sp=.25,sh=30.,a=alpha,wrap=.15,ao=1.,rimK=.25; vec3 rimCol=vec3(.65,.88,1.);
 float sha=mat==9||mat==8||mat==2||mat==3||mat==14?1.:min(cap(w+n*.03,capA,capB),cap(w+n*.03,capC,capD));
 if(mat==0){ float ridge=0.; if(relB.z>0.){ vec4 R=relief(n); n=R.xyz; ridge=R.w; } vec2 fl=footLocal(w.xy); float f=rbox(fl,vec2(0),foot.zw,.15),m=fb(w*.55),m2=fb(w*3.1+9.); n=bump(n,small>.5?9.:5.5,.022); n=bump(n,1.3,.032); c=mix(vec3(.59,.335,.23),vec3(.72,.455,.33),m2); c*=.9+.2*m; c=mix(c,vec3(.64,.28,.21),.24*smoothstep(.50,.75,fb(w*.9+20.)));
   vec4 k=texture(skinT,(w.xy-skinB.xy)/skinB.zw); if(w.x>skinB.x&&w.y>skinB.y&&w.x<skinB.x+skinB.z&&w.y<skinB.y+skinB.w) c=mix(c,k.rgb*k.rgb/max(k.a,.01),k.a*(isBody>.5?.0:.34));
   float pores=vn(w*(small>.5?40.:24.)); c*=.95+.09*pores; c*=1.+ridge; wrap=.4; sp=.11+.1*m2; sh=18.; rimK=.18; rimCol=vec3(1.,.78,.66);
   float ge=f+.38*vn(w*1.6)-.11*vn(w*4.2),gs=small>.5?.48:.85,gel=smoothstep(gs,gs*.52,ge),lip=smoothstep(gs*1.08,gs*.72,ge)*smoothstep(gs*.28,gs*.72,ge); n=normalize(n+vec3(normalize(w.xy-foot.xy+1e-4),0.)*lip*.42); n=normalize(mix(n,bump(normalize(N),1.8,.045),gel*.82)); sp=mix(sp,.42,gel); sh=mix(sh,96.,gel); c=mix(c,c*vec3(.82,.92,1.)+vec3(.0,.018,.028),gel);
   float planeLine=smoothstep(small>.5?.08:.12,0.,abs(fl.y))*smoothstep(foot.z+.55,foot.z-.05,abs(fl.x))*smoothstep(0.,.18,f);
   float mkHalf=smoothstep(-.05,.18,(markerSide>.5?fl.x:-fl.x));
   emit+=mix(vec3(.12,.72,.92),vec3(1.,.50,.18),mkHalf)*planeLine*mix(.28,.48,mkHalf);
   ao=mix(.45,1.,smoothstep(-.05,.7,f)); if(isBody<.5){ float wd=-rbox(w.xy,win.xy,win.zw,.8); ao*=mix(.5,1.,smoothstep(-.1,.8,wd)); if(wd<-.6) discard; } }
 else if(mat==1){ float d=rbox(w.xy,win.xy,win.zw,.8); if(d<0.||cut>.5&&d>(small>.5?4.2:7.)) discard; float weave=vn(w*32.)*.45+vn(vec3(w.x*64.,w.y*8.,w.z*9.))*.3+vn(vec3(w.x*8.,w.y*64.,w.z*9.))*.25; n=bump(n,.75,.085); n=bump(n,2.6,.035); c=vec3(.075,.25,.39)*(.86+.26*weave); float rimBand=1.-smoothstep(.0,.06,abs(d-.38)); c=mix(c,vec3(.24,.56,.72),.55*rimBand); c*=mix(1.22,1.,smoothstep(0.,.14,d)); sp=.06+.08*rimBand; sh=14.; wrap=.32; ao=.74+.26*smoothstep(-.4,.5,fb(w*.75)); rimK=.15; }
 else if(mat==2){ float g=smoothstep(.0,.012,abs(uv.y-.36)); float g2=smoothstep(.0,.01,abs(uv.y-.72)); c*=mix(.52,1.,g)*mix(.86,1.,g2); if(uv.y<.36) c*=vec3(.70,.77,.83); float side=pow(1.-max(dot(n,v),0.),3.); c*=1.-.18*side; sp=.72; sh=95.; wrap=.22; rimK=.32; n=normalize(n+.01*(vec3(vn(w*60.),vn(w*60.+9.),vn(w*60.+17.))-.5)); }
 else if(mat==4){ sp=1.8; sh=110.; c=mix(vec3(.38,.43,.48),vec3(.88,.92,.95),.5+.5*n.z); rimK=.45; }
 else if(mat==6){ n=bump(n,2.4,.028); float grain=fb(w*3.2); c*=mix(.86,1.12,grain); sp=.58; sh=74.; wrap=.28; rimK=.42; rimCol=mix(col*1.5+vec3(.25),vec3(.7,.9,1.),.35); }
 else if(mat==13){ n=bump(n,3.8,.032); float grain=fb(w*4.2); c*=mix(.88,1.08,grain); sp=.22; sh=28.; wrap=.26; rimK=.24; rimCol=vec3(1.,.96,.88); }
 else if(mat==14){ sp=.5; sh=60.; wrap=.35; emit=col*.55; rimK=.35; rimCol=vec3(1.,.72,.4); }
 else if(mat==18){ /* muscle: clear in the middle, darker at the edge, so the vessels behind stay in view */ n=bump(n,2.2,.03); float q=1.-abs(dot(normalize(N),v)); c*=mix(.78,1.1,fb(w*3.)); a=mix(alpha,min(1.,alpha+.6),q*q); c*=1.-.35*q*q; sp=.1; sh=20.; wrap=.3; rimK=.05; }
 else if(mat==15){ n=bump(n,4.5,.035); float fib=vn(vec3(w.x*16.,w.y*3.,w.z*16.)); c*=mix(.86,1.16,fib); sp=.48; sh=52.; wrap=.32; rimK=.5; rimCol=vec3(1.,.86,.42); emit=col*.16; }
 else if(mat==8){ float tick=smoothstep(.024,.006,abs(fract(uv.y*9.)-.5))*step(.12,uv.y)*step(uv.y,.88); c=mix(c,vec3(.95,.98,1.),tick*.6); sp=.9; sh=110.; }
 else if(mat==9){ vec4 t=texture(img,uv); float lum=dot(t.rgb,vec3(.299,.587,.114)); float ex=min(uv.x,1.-uv.x),ey=min(uv.y,1.-uv.y),e=min(ex,ey); float rim=1.-smoothstep(.004,.024,e);
   float ticks=(1.-smoothstep(.003,.012,abs(fract(uv.y*5.)-.5)))*smoothstep(.07,.02,ex);
   float mkEdge=smoothstep(.038,.006,markerSide>.5?1.-uv.x:uv.x);
   vec3 beamCol=mix(vec3(.22,.82,1.),vec3(1.,.52,.22),mkEdge);
   vec3 rgb=t.rgb*1.12+vec3(.01,.04,.06)+beamCol*(rim*.85+ticks*.45);
   float al=clamp(mix(.68,.95,clamp(lum*1.45,0.,1.))+rim*.32+ticks*.18,0.,.97);
   o=vec4(rgb,al); return; }
 else if(mat==16){ float ex=min(uv.x,1.-uv.x),ey=min(uv.y,1.-uv.y),e=min(ex,ey); float rim=1.-smoothstep(.003,.022,e);
   float ticks=(1.-smoothstep(.003,.011,abs(fract(uv.y*5.)-.5)))*smoothstep(.065,.02,ex);
   float mkEdge=smoothstep(.036,.006,markerSide>.5?1.-uv.x:uv.x);
   vec3 beamCol=mix(vec3(.22,.86,1.),vec3(1.,.54,.22),mkEdge);
   float m=max(rim,ticks*.65); if(m<.04) discard;
   o=vec4(beamCol,m*alpha); return; }
 else if(mat==11){ if(cut>.5&&rbox(w.xy,win.xy,win.zw,.8)<(small>.5?3.8:6.4)) discard; float t=vn(w*18.); n=bump(n,.5,.05); c=vec3(.56,.64,.69)*col*(.92+.12*t); sp=.03; wrap=.3; rimK=.1; }
 else if(mat==12){ sp=.26; if(w.z<-1.&&isBody<.5&&n.z>.9) c=vec3(.26,.31,.35); sh=68.; wrap=.5; float f=footD(w.xy); c*=.92+.16*fb(w*.8); ao=mix(.55,1.,smoothstep(-.05,.6,f)); }
 float d=dot(n,l),dif=max((d+wrap)/(1.+wrap),0.); float d2=max(dot(n,l2),0.); float d3=max(dot(n,l3),0.);
 vec3 h=normalize(l+v),h2=normalize(l2+v);
 float s=pow(max(dot(n,h),0.),sh)*sp*(sh+8.)/40.*step(0.,d);
 float s2=pow(max(dot(n,h2),0.),sh*.6)*sp*.28*d2;
 float fre=pow(1.-max(dot(n,v),0.),3.4);
 vec3 sss=mat==0?vec3(1.,mix(.83,1.,dif),mix(.73,1.,dif)):vec3(1.);
 vec3 lit=vec3(1.18,1.14,1.07)*dif*mix(.26,1.,sha)*sss + vec3(.22,.35,.46)*d2*ao + vec3(.22,.28,.33)*(.58+.42*n.z)*ao;
 vec3 r=c*lit*mix(.76,1.,ao)+emit+(s*sha*vec3(1.,.97,.93)+s2*vec3(.75,.9,1.))+fre*rimK*(.35+.65*d3)*rimCol;
 if(mat==8){ a=clamp(alpha+s+fre*.62,0.,1.); }
 r=r/(1.+.22*r); o=vec4(pow(r,vec3(1./2.05)),a); }`;

const cross=(a,b)=>V3.cross(a,b),add=(a,b,s=1)=>V3.add(a,b,s),nor=a=>V3.norm(a);
function decode(){ if(raw) return raw; const b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,q=new Uint16Array(b(BODY.v)),i=new Uint16Array(b(BODY.i)),v=new Float32Array(q.length); for(let k=0;k<q.length;k++) v[k]=(BODY.lo[k%3]+(BODY.hi[k%3]-BODY.lo[k%3])*q[k]/65535)*100; raw={v,i}; join(); return raw; }
/* for the flank views the arms are raised beside the head, turning a little more with each step away from the shoulder */
const[,armA,,armB]=typeof BODY==='undefined'?[]:BODY.parts; let far=null; /* far: distance of each arm point from the edge where the arm joins the body */
/* the arms and the body are separate shells whose open edges match to a tenth of a millimetre: make each pair of edge points the same point. Edges lower down are small gaps between the fingers */
function join(){ const{v,i}=raw,n=new Map(),E=[new Set(),new Set()]; for(let t=0;t<i.length;t+=3) if(i[t]<armB) for(let a=0;a<3;a++){ const p=i[t+a],q=i[t+(a+1)%3],k=p<q?p*65536+q:q*65536+p; n.set(k,(n.get(k)||0)+1); } for(const[k,c]of n) if(c===1) for(const p of[Math.floor(k/65536),k%65536]) if(v[p*3+2]>110) E[p>=armA?1:0].add(p); raw.rim=[...E[1]]; for(const a of raw.rim) for(const b of E[0]) if(Math.hypot(v[a*3]-v[b*3],v[a*3+1]-v[b*3+1],v[a*3+2]-v[b*3+2])<.05){ for(let k=0;k<3;k++) v[a*3+k]=v[b*3+k]; break; } }
function reachOf(){ const{v,rim}=decode(); far=new Float32Array(armB-armA); for(let k=armA;k<armB;k++){ let m=1e9; for(const e of rim) if(v[e*3]*v[k*3]>0) m=Math.min(m,(v[k*3]-v[e*3])**2+(v[k*3+1]-v[e*3+1])**2+(v[k*3+2]-v[e*3+2])**2); far[k-armA]=Math.sqrt(m); } }
/* turn one skin point (right side, or mirrored) with the arm. The shoulder cap belongs to the body shell, so how far a point turns depends on where it is, the same for both shells: the edge they share stays closed */
function lift(p,k,s){ const m=p[0]<0?-1:1,arm=k>=armA; if(s.arm&&m<0||!arm&&p[2]<115) return; if(!far) reachOf(); const[ab,roll]=s.arm||[138,0],u=(p[0]*m-14.3)*.987-(p[2]-119.5)*.162,d=arm?far[k-armA]:0,w=mix(ss(0,9,u)*ss(117,125,p[2]),1,ss(0,8,d)); if(w<=0) return; const q=swingArm([p[0]*m,p[1],p[2]],[ab*w,roll*ss(0,8,d)]); p[0]=q[0]*m; p[1]=q[1]; p[2]=q[2]; }
/* let the skin round the shoulder settle after the arm has moved, held at the join and along the arm */
function relax(o){ const{i}=decode(),n=armB-armA,A=[],cnt=new Float32Array(n),hold=Float32Array.from(far,d=>d<.01?0:.5*(1-ss(8,14,d))); for(let t=0;t<i.length;t+=3) if(i[t]>=armA&&i[t]<armB) for(let a=0;a<3;a++){ const p=i[t+a]-armA,q=i[t+(a+1)%3]-armA; if(hold[p]||hold[q]){ A.push(p,q); cnt[p]++; cnt[q]++; } } const T=new Float32Array(n*3); for(let it=0;it<8;it++){ T.fill(0); for(let e=0;e<A.length;e+=2) for(let k=0;k<3;k++){ const p=A[e],q=A[e+1]; T[p*3+k]+=o[(armA+q)*3+k]; T[q*3+k]+=o[(armA+p)*3+k]; } for(let v=0;v<n;v++) if(hold[v]&&cnt[v]) for(let k=0;k<3;k++){ const z=(armA+v)*3+k; o[z]+=(T[v*3+k]/cnt[v]-o[z])*hold[v]; } } }
function toLocal(s,part){ const{v}=decode(),f=s.f,o=new Float32Array(v.length); for(let k=0;k<v.length;k+=3){ const p=[v[k],v[k+1],v[k+2]]; if((s.side||s.arm)&&k<armB*3) lift(p,k/3,s); o[k]=V3.dot(p,f.ex)-f.cx; o[k+1]=V3.dot(p,f.ey)-f.cy; o[k+2]=V3.dot(p,f.n); } if(s.side||s.arm) relax(o); return o; }
function blur(a,n,r,mx){ let b=a; const R=Math.ceil(mx?r:2.5*r),K=new Float64Array(2*R+1).map((_,k)=>Math.exp(-(k-R)*(k-R)/(2*r*r))); for(const d of[1,n]){ const o=new Float32Array(n*n); for(let y=0;y<n;y++)for(let x=0;x<n;x++){ const i=y*n+x,q=d===1?x:y,z=i-q*d; let s=mx?-1e9:0,w=0; for(let k=-R;k<=R;k++){ const j=q+k<0?0:q+k>=n?n-1:q+k,t=b[z+j*d]; if(mx){ if(t>s) s=t; } else { const g=K[k+R]; s+=t*g; w+=g; } } o[i]=mx?s:s/w; } b=o; } return b; }
function field(s){ const n=s.n=193,h=s.h=2*s.size/(n-1),H=new Float32Array(n*n).fill(-1e3); let loc=null;
 if(s.syn){ for(let j=0;j<n;j++)for(let i=0;i<n;i++) H[j*n+i]=Math.max(s.floor,s.syn(i*h-s.size,j*h-s.size)); }
 else { loc=toLocal(s); const I=raw.i,armFrom=BODY.parts[1],armTo=BODY.parts[3]; for(let t=0;t<I.length;t+=3){ if(s.body&&I[t]>=armFrom&&I[t]<armTo) continue; const q=[0,1,2].map(k=>{const a=I[t+k]*3;return[(loc[a]+s.size)/h,(loc[a+1]+s.size)/h,loc[a+2]]}),[a,b,c]=q,D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]); if(Math.abs(D)<1e-9) continue;
   const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),x1=Math.min(n-1,Math.floor(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),y1=Math.min(n-1,Math.floor(Math.max(a[1],b[1],c[1])));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){ const u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/D,w=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/D; if(u<-1e-4||w<-1e-4||u+w>1.0001) continue; const z=a[2]+u*(b[2]-a[2])+w*(c[2]-a[2]); if(z>H[y*n+x]) H[y*n+x]=z; } }
  const z0=s.z0=H[((n-1)/2)*n+(n-1)/2]; for(let k=0;k<n*n;k++) H[k]=Math.max(s.floor,H[k]-z0); for(let k=2;k<loc.length;k+=3) loc[k]-=z0; }
 if(s.side) mend(s,H);
 s.H=s.syn?H:blur(H,n,s.small?3:2.4); const o=s.o0=at(s,s.H,0,0); for(let k=0;k<n*n;k++) s.H[k]-=o; s.loc=loc; return s; }
/* the raised arm leaves an opening at the armpit: bridge it row by row and remember where */
function mend(s,H){ const n=s.n,h=s.h,G=s.gap=new Uint8Array(n*n); for(let j=0;j<n;j++){ let a=-1; for(let i=0;i<n;i++){ if(H[j*n+i]<-8) continue; if(a>=0&&i-a>1&&(i-a)*h<20) for(let k=a+1;k<i;k++){ const t=(k-a)/(i-a); H[j*n+k]=mix(H[j*n+a],H[j*n+i],t)+(i-a)*h*.35*t*(1-t); G[j*n+k]=1; } a=i; } } }
function patch(s){ const n=s.n,G=s.gap,m=sheet(n,n,(i,j)=>{ const x=i*s.h-s.size,y=j*s.h-s.size; return[x,y,at(s,s.H,x,y)-.12]; }),K=[],on=(i,j)=>{ for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++) if(G[clamp(j+b,0,n-1)*n+clamp(i+a,0,n-1)]) return 1; }; for(let t=0;t<m.I.length;t+=3){ const q=m.I[t]; if(on(q%n,q/n|0)) K.push(m.I[t],m.I[t+1],m.I[t+2]); } return K.length?up({...m,I:Uint32Array.from(K)}):null; }
function at(s,H,x,y){ const n=s.n,u=clamp((x+s.size)/s.h,0,n-1.001),v=clamp((y+s.size)/s.h,0,n-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*n+i; return (H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+n]*(1-a)+H[k+n+1]*a)*b; }
function normal(s,x,y,e,k=1){ return nor([k*(at(s,s.H,x-e,y)-at(s,s.H,x+e,y))/(2*e),k*(at(s,s.H,x,y-e)-at(s,s.H,x,y+e))/(2*e),1]); }

function vao(pos,nrm,uv,idx,dyn){ const v=gl.createVertexArray(),bs=[]; gl.bindVertexArray(v); [[pos,3],[nrm,3],[uv,2]].forEach(([d,k],i)=>{ const b=gl.createBuffer(); bs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,k,gl.FLOAT,false,0,0); }); const b=gl.createBuffer(); bs.push(b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW); gl.bindVertexArray(null); return{v,n:idx.length,bs}; }
const free=m=>{gl.deleteVertexArray(m.v);m.bs.forEach(b=>gl.deleteBuffer(b))};
/* a surface from a grid of points: f(i,j) gives a position */
function sheet(nu,nv,f,uv){ const P=new Float32Array(nu*nv*3),N=new Float32Array(nu*nv*3),T=new Float32Array(nu*nv*2),I=new Uint32Array((nu-1)*(nv-1)*6); let k=0; for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){ P.set(f(i,j),(j*nu+i)*3); T.set(uv?uv(i,j):[i/(nu-1),j/(nv-1)],(j*nu+i)*2); if(i<nu-1&&j<nv-1){ const a=j*nu+i; I.set([a,a+1,a+nu,a+1,a+nu+1,a+nu],k); k+=6; } } facing(P,N,I); return{P,N,T,I}; }
function facing(P,N,I){ for(let t=0;t<I.length;t+=3){ const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,u=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],v=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],n=cross(u,v); for(const q of[a,b,c]){N[q]+=n[0];N[q+1]+=n[1];N[q+2]+=n[2]} } for(let k=0;k<N.length;k+=3){ const l=Math.hypot(N[k],N[k+1],N[k+2])||1; N[k]/=l;N[k+1]/=l;N[k+2]/=l; } }
const up=m=>vao(m.P,m.N,m.T,m.I);
/* tube along points with a radius at each point */
function tube(pts,rad,seg=14){ const n=pts.length; let u=null; const R=pts.map((p,i)=>{ const d=nor(V3.sub(pts[Math.min(n-1,i+1)],pts[Math.max(0,i-1)])); u=nor(V3.sub(u||(Math.abs(d[2])<.9?[0,0,1]:[1,0,0]),V3.mul(d,V3.dot(u||(Math.abs(d[2])<.9?[0,0,1]:[1,0,0]),d)))); return[u,cross(d,u)]; }); const m=sheet(seg+1,n,(i,j)=>{ const a=i/seg*2*Math.PI,r=typeof rad==='number'?rad:rad[j]; return add(add(pts[j],R[j][0],C(a)*r),R[j][1],S(a)*r); }); for(let j=0;j<n;j++)for(let i=0;i<=seg;i++){ const a=i/seg*2*Math.PI; m.N.set(add(V3.mul(R[j][0],C(a)),R[j][1],S(a)),(j*(seg+1)+i)*3); } return m; }
const disc=(p,d,r)=>{ const u=nor(cross(d,Math.abs(d[2])<.9?[0,0,1]:[1,0,0])),v=cross(d,u),m=sheet(25,2,(i,j)=>add(add(p,u,C(i*Math.PI/12)*r*j),v,S(i*Math.PI/12)*r*j)); for(let k=0;k<50;k++) m.N.set(d,k*3); return m; };
/* probe shell in its own frame: x across the footprint, y elevation, z away from the skin */
function probeMesh(sc,small,probeType){ const pt=probeType||sc.probe,lin=pt==='linear',cur=pt==='curved',half=lin?(sc.probe==='linear'?sc.half:2.0):cur?(sc.probe==='curved'?sc.half:.56):(sc.probe==='phased'?sc.half:.72),rad=cur?(sc.probe==='curved'?sc.rad:5):1.1,hw=lin?half+.16:cur?rad*S(half)+.18:1.15,th=lin?(small?.36:.52):cur?.85:.9,k=small?.72:1,rf=cur?rad:1e4,sag=x=>cur?rf-Math.sqrt(Math.max(0,rf*rf-x*x)):.04*(x/hw)**4;
 const pr=lin?[[0,.97,.86],[.12,1,1],[.7,1,1.06],[1.5,1,1.2],[2.6,.93,1.5],[3.8,.68,1.75],[5,.52,1.8],[7,.47,1.7],[8.6,.45,1.6],[9.4,.36,1.25],[9.8,.16,.55]]:cur?[[0,.98,.88],[.15,1,1],[.9,1.02,1.1],[2.2,.98,1.25],[3.6,.72,1.45],[5,.5,1.5],[7.4,.45,1.4],[9,.43,1.3],[9.8,.33,1],[10.2,.13,.4]]:[[0,.96,.9],[.12,1,1],[.7,1.03,1.05],[1.6,1.2,1.25],[2.6,1.38,1.4],[4.4,1.25,1.35],[7,1.08,1.2],[8.8,1,1.12],[9.6,.75,.85],[10,.3,.32]];
 const seg=48,fine=[]; for(let i=0;i<pr.length-1;i++){ const st=5; for(let j=0;j<st;j++){ const t=j/st,g=k=>{const a=pr[Math.max(0,i-1)][k],b=pr[i][k],c=pr[i+1][k],d=pr[Math.min(pr.length-1,i+2)][k];return i===0||k===0?mix(b,c,t):.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)}; fine.push([g(0),g(1),g(2)]); } } fine.push(pr[pr.length-1]); const top=pr[pr.length-1][0];
 const ring=(q,i)=>{ const a=i/seg*2*Math.PI,e=mix(5.5,2.3,ss(.8,4.5,q[0])),ca=C(a),sa=S(a),r=(Math.abs(ca)**e+Math.abs(sa)**e)**(-1/e),x=ca*r*q[1]*hw,y=sa*r*q[2]*th; return[x,y,q[0]*k+sag(x)*(1-ss(0,3.2,q[0]))]; };
 const shell=sheet(seg+1,fine.length,(i,j)=>ring(fine[j],i),(i,j)=>[i/seg,fine[j][0]/top]),face=sheet(25,9,(i,j)=>{ const x=(i/12-1)*hw*.97,y=(j/4-1)*th*.86; return[x,y,sag(x)-.012] });
 const mk=(sc.marker==='right'?1:-1),mz=lin?2.1*k:2.1,mx=hw*(lin?.96:cur?.98:1.28),mark=tube([[mk*mx,0,mz-.45*k],[mk*(mx+.09),0,mz-.3*k],[mk*(mx+.09),0,mz+.3*k],[mk*mx,0,mz+.45*k]],[.02,.11*k+.02,.11*k+.02,.02],10);
 const cab=[]; for(let i=0;i<=22;i++){ const t=i/22; cab.push([mix(0,-mk*3,t*t),mix(0,7,t*t),top*k-.1+9*t-6*t*t]); } const strain=tube(cab.slice(0,4),[.34*k,.3*k,.26*k,.2*k],16),cable=tube(cab,.17*k,12);
 return{shell:up(shell),face:up(face),mark:up(mark),strain:up(strain),cable:up(cable),hw,th,k}; }

function init(){ cv=document.createElement('canvas'); gl=cv.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true}); if(!gl||typeof BODY==='undefined') throw Error('no 3D'); const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}; prog=gl.createProgram(); gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(prog); if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog)); const k=gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS); for(let i=0;i<k;i++){const u=gl.getActiveUniform(prog,i);U[u.name]=gl.getUniformLocation(prog,u.name)} tex=gl.createTexture(); cv.addEventListener('webglcontextlost',()=>dead=true); }
function skinTexture(key){ const c=document.createElement('canvas'),v=MAP.view[key],m=1.5,b=[v[0]-m,v[1]-m,v[2]-v[0]+2*m,v[3]-v[1]+2*m],k=512/Math.max(b[2],b[3]); c.width=Math.round(b[2]*k); c.height=Math.round(b[3]*k); const g=c.getContext('2d'); g.setTransform(k,0,0,k,-b[0]*k,-b[1]*k); if(!SC[key].body&&key!=='phantom') MAP.draw[key](g); const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); for(const[p,q]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,p,q); return{t,b}; }
function build(key){ const s=SC[key]; if(s.ready) return s; s.key=key; field(s); const n=s.n,h=s.h,pt=(H,o)=>(i,j)=>[i*h-s.size,j*h-s.size,H[j*n+i]+(o?o(i*h-s.size,j*h-s.size):0)];
 if(s.body){ const l=s.loc,I=Uint32Array.from(raw.i),N=new Float32Array(l.length); facing(l,N,I); s.skin=vao(l,N,new Float32Array(l.length/3*2),I); if(s.side) s.patch=patch(s);
  /* sheet over the lower body */ const D=blur(blur(s.H,n,5,1),n,4),top=key==='heart'?-17.5:-14.5; const F=s.side?SC.heart:s,B=s.side?(F.H||field(F),blur(blur(F.H,n,5,1),n,4)):D,g=F.f,to=s.side?q=>{ const w=[0,1,2].map(i=>g.ex[i]*(q[0]+g.cx)+g.ey[i]*(q[1]+g.cy)+g.n[i]*(q[2]+F.z0)); return[V3.dot(w,s.f.ex)-s.f.cx,V3.dot(w,s.f.ey)-s.f.cy,V3.dot(w,s.f.n)-s.z0]; }:q=>q,tp=s.side?-33:key==='pelvis'?-4.6:top;
  s.bed=up(sheet(2,2,(i,j)=>to([(i*2-1)*70,(j*2-1)*80,-20]))); s.sheet=up(sheet(n,70,(i,j)=>{ const x=(i*F.h-F.size)*1.15,y=tp-j*.5; return to([x,y,at(F,B,x,Math.max(y,-F.size))+.9+.28*S(x*.8+y*.25)*S(x*.23-y*.4)*ss(0,4,j*.5)]) })); }
 else s.skin=up(sheet(n,n,pt(s.H)));
 if(s.win){ const q=s.small?.6:1,D=blur(blur(s.H,n,Math.round(1.6*q/h),1),n,1.5*q/h),[cx,cy,hw,hh]=s.win; s.drape=up(sheet(n,n,(i,j)=>{ const x=i*h-s.size,y=j*h-s.size,d=Math.hypot(Math.max(Math.abs(x-cx)-hw,0),Math.max(Math.abs(y-cy)-hh,0)),k=ss(0,5*q,d),base=mix(at(s,s.H,x,y)+.1,D[j*n+i]+.2,ss(0,1.6*q,d)); return[x,y,base+q*k*(.45*S(x*.55/q+1.3*S(y*.21/q))*S(y*.33/q+.7)+.2*S((x+y)*1.05/q+S(x*.4/q)*2))]; })); }
 s.probes={[SCENES[key].probe]:probeMesh(SCENES[key],s.small,SCENES[key].probe)}; s.probe=s.probes[SCENES[key].probe]; s.tx=skinTexture(key); s.ready=true; return s; }
/* ---------- the whole patient: body, bed, gown ---------- */
const toS=(s,p)=>[V3.dot(p,s.f.ex)-s.f.cx,V3.dot(p,s.f.ey)-s.f.cy,V3.dot(p,s.f.n)-s.z0-s.o0],dirS=(s,v)=>[V3.dot(v,s.f.ex),V3.dot(v,s.f.ey),V3.dot(v,s.f.n)];
const toBody=(s,q)=>[0,1,2].map(i=>s.f.ex[i]*(q[0]+s.f.cx)+s.f.ey[i]*(q[1]+s.f.cy)+s.f.n[i]*(q[2]+s.z0+s.o0));
/* arms, head and body are separate shells whose edges match: share the shading there, so the joins do not show */
function weld(p,N){ const M=new Map(); for(let k=0;k<p.length;k+=3){ const q=Math.round(p[k]*50)*73856093^Math.round(p[k+1]*50)*19349663^Math.round(p[k+2]*50)*83492791,l=M.get(q); l?l.push(k):M.set(q,[k]); } for(const l of M.values()) if(l.length>1){ const a=l[0],same=l.filter(k=>Math.hypot(p[k]-p[a],p[k+1]-p[a+1],p[k+2]-p[a+2])<.03&&N[k]*N[a]+N[k+1]*N[a+1]+N[k+2]*N[a+2]>-.6); let n=[0,0,0]; for(const k of same) n=n.map((v,i)=>v+N[k+i]); n=nor(n); for(const k of same) for(let i=0;i<3;i++) N[k+i]=n[i]; } }
/* one continuous skin: the body mesh, made finer round the site and eased onto the working surface the probe rides on, so the two never part */
/* the muscle relief map and where this scene sits on it */
let relTex=null;
function reliefFor(s){ if(typeof RELIEF==='undefined'||!s.f){ gl.uniform4f(U.relB,0,0,0,0); gl.uniform1i(U.relT,2); return; } const R=RELIEF,f=s.f; gl.activeTexture(gl.TEXTURE2); if(!relTex){ relTex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,relTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1); gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,R.nx,R.nz,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from(atob(R.b),c=>c.charCodeAt(0))); gl.pixelStorei(gl.UNPACK_ALIGNMENT,4); for(const[p,q]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,p,q); } gl.bindTexture(gl.TEXTURE_2D,relTex); gl.uniform1i(U.relT,2); gl.uniform4f(U.relB,R.x0-R.h/2,R.z0-R.h/2,R.nx*R.h,R.nz*R.h); const row=i=>[f.ex[i],f.ey[i],f.n[i],f.ex[i]*f.cx+f.ey[i]*f.cy+f.n[i]*(s.z0+s.o0)]; gl.uniform4fv(U.relX,row(0)); gl.uniform4fv(U.relZ,row(2)); gl.uniform3f(U.relF,f.ex[1],f.ey[1],f.n[1]); }
function bareSkin(s){ if(s.body) return s.skin; if(s.bare) return s.bare; const q=s.small?.6:1,[cx,cy,hw,hh]=s.win,off=(x,y)=>Math.hypot(Math.max(Math.abs(x-cx)-hw,0),Math.max(Math.abs(y-cy)-hh,0)),P=Array.from(s.loc); let I=Array.from(raw.i); for(let k=2;k<P.length;k+=3) P[k]-=s.o0;
 for(let pass=0;pass<4;pass++){ const mid=new Map(),lim=.55*q,cutAt=(a,b)=>{ const k=a<b?a*1048576+b:b*1048576+a; if(mid.has(k)) return mid.get(k); const A=a*3,B=b*3,x=(P[A]+P[B])/2,y=(P[A+1]+P[B+1])/2,z=(P[A+2]+P[B+2])/2; let m=-1; if(off(x,y)<7*q&&Math.hypot(P[A]-P[B],P[A+1]-P[B+1],P[A+2]-P[B+2])>lim&&Math.abs(z-at(s,s.H,x,y))<4*q){ m=P.length/3; P.push(x,y,z); } mid.set(k,m); return m; },J=[];
  for(let t=0;t<I.length;t+=3){ let a=I[t],b=I[t+1],c=I[t+2],x=cutAt(a,b),y=cutAt(b,c),z=cutAt(c,a),n=(x>=0)+(y>=0)+(z>=0); if(!n){ J.push(a,b,c); continue; } if(n===3){ J.push(a,x,z,x,b,y,z,y,c,x,y,z); continue; } while(n===1?x<0:z>=0){ [a,b,c,x,y,z]=[b,c,a,y,z,x]; } n===1?J.push(a,x,c,x,b,c):J.push(x,b,y,a,x,y,a,y,c); } I=J; if(!mid.size) break; }
 const p=Float32Array.from(P),i=Uint32Array.from(I),N=new Float32Array(p.length); facing(p,N,i); for(let k=0;k<p.length;k+=3){ const d=off(p[k],p[k+1]); if(d>6*q) continue; const h=at(s,s.H,p[k],p[k+1]),w=(1-ss(1.2*q,6*q,d))*ss(mix(.1,.5,ss(0,2*q,d)),mix(.45,.9,ss(0,2*q,d)),N[k+2])*(1-ss(.3*q,.9*q,Math.abs(h-p[k+2]))); p[k+2]+=w*(h-p[k+2]); } N.fill(0); facing(p,N,i); weld(p,N); return s.bare=vao(p,N,new Float32Array(p.length/3*2),i); }
/* the mattress under the patient: wider when both arms are up, with an arm board when one is out. Face down, the feet hang over its end */
function mattress(s){ if(s.mat) return s.mat; /* in small pieces: one huge triangle reaching behind the camera can be drawn wrongly */ const q=(a,b,c,d)=>up(sheet(5,13,(i,j)=>toS(s,a.map((_,k)=>mix(mix(a[k],b[k],i/4),mix(c[k],d[k],i/4),j/12))))),box=(x,X,z,Z,t,b)=>{ if(s.prone) [t,b]=[12.7,24]; const A=[x,t,z],B=[X,t,z],D=[x,t,Z],E=[X,t,Z],l=p=>[p[0],b,p[2]]; return[q(A,B,D,E),q(l(A),l(B),A,B),q(l(D),l(E),D,E),q(l(A),l(D),A,D),q(l(B),l(E),B,E)]; },w=s.side?72:44; return s.mat=[...box(-w,w,s.prone?12:-5,s.side?200:182,-14.7,-26),...(s.arm?box(w,90,122,150,-14.7,-19):[])]; }
/* gown for the whole-body view: cloth over the trunk and thighs, from just below the area being scanned */
const GT={heart:113,lung:111,aorta:93.5,ruq:97.5,luq:97.5,pelvis:87.4},GB={f:fr([-1,0,0],[0,0,1],[0,1,0],0,92),size:48,floor:-30,body:1},GP={...GB,f:fr([1,0,0],[0,0,1],[0,-1,0],0,92)};
function gownMesh(s){ if(s.gown) return s.gown; const G=s.prone?GP:GB,F=G.H?G:field(G),n=F.n,D=F.D||(F.D=blur(blur(F.H,n,5,1),n,4)),top=GT[s.key]||135,nv=Math.round((top-50)/.6),W=[]; for(let j=0;j<nv;j++){ const y=top-j*.6-92; let w=0; for(let x=0;x<26;x+=.5) if(at(F,F.H,x,y)>-16) w=x; W.push(w); }
 const wid=j=>{ let t=0,c=0; for(let k=-8;k<=8;k++){ t+=W[clamp(j+k,0,nv-1)]; c++; } return t/c+.7; };
 return s.gown=up(sheet(71,nv,(i,j)=>{ const x=(i/35-1)*wid(j),y=top-j*.6-92+(top===135?7.5*ss(6,14,Math.abs(x))*(1-ss(0,22,j*.6)):0),z=at(F,D,x,y)+.5+.22*S(x*.8+y*.25)*S(x*.23-y*.4); return toS(s,toBody(F,[x,y,z])); })); }
function probeFor(s,sim){ const pt=sim.probeType; return s.probes[pt]||(s.probes[pt]=probeMesh(SCENES[s.key],s.small,pt)); }

/* scene point to patient frame. Depth runs along the surface normal, or straight down for the heart whose own chest is already curved. */
function place(s,p,key){ if(key==='phantom') return[p[0],p[1],-p[2]]; if(ANAT[key]?.skin){ return[p[0],p[1],at(s,s.H,p[0],p[1])+SCENES[key].skin(p[0],p[1])-p[2]]; } const n=normal(s,p[0],p[1],s.small?.5:1.1,s.lean); return add([p[0],p[1],at(s,s.H,p[0],p[1])],n,-p[2]); }
/* a vessel or nerve laid under the skin. Where the skin is steep, as on the side of the wrist, placing it would stretch it into a ribbon, so no part is drawn further from its middle than its true size */
function hose(s,v,ts,key){ const mid=ts.map(t=>{ const c=vesselPoint(v,t); return[c,place(s,c,key)]; }),len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]); return sheet(17,ts.length,(i,j)=>{ const q=vesselSurface(v,ts[j],i*Math.PI/8),p=place(s,q,key),[c,C0]=mid[j],r=len(q,c),R=len(p,C0); return R>r?add(C0,V3.sub(p,C0),r/R):p; }); }
/* rotation taking the scene's skin normal to the model's */
function turn(s,x,y,key){ const n=normal(s,x,y,s.small?.5:1.1),z=SCENES[key].skin,h=.05,m=nor([(z(x+h,y)-z(x-h,y))/(2*h),(z(x,y+h)-z(x,y-h))/(2*h),1]),a=cross(m,n),c=V3.dot(m,n); return v=>{ const w=[v[0],v[1],-v[2]],q=cross(a,w),d=V3.dot(a,w)/(1+c); return[w[0]*c+q[0]+a[0]*d,w[1]*c+q[1]+a[1]*d,w[2]*c+q[2]+a[2]*d]; }; }
const M4=(x,y,z,o)=>new Float32Array([...x,0,...y,0,...z,0,...o,1]),ID=M4([1,0,0],[0,1,0],[0,0,1],[0,0,0]);
let last=0,fill=0,art=false,key0='',hold=false,anc=null,ancKey='';
/* aim between the lesson's usual centre and the probe's own middle */
function aim(s,T){ const g=cur&&cur.next,cm=MAP.calm?.matches; if(g&&(ancKey!==g.key||!anc)){ anc=g.mid; ancKey=g.key; } else if(g&&!hold&&!still) anc=cm?g.mid.slice():anc.map((q,i)=>q+(g.mid[i]-q)*.12); return anc&&ancKey===g?.key?T.map((q,i)=>mix(q,anc[i],s.body||cur.nd?.85:.62)):T; }
const zoom=s=>s.body?.64:s.small?1.3:1.22;
/* gown: cloth on. wv: how far the camera has moved back to the whole-body view, 0 to 1. wa, we: its own turn and height */
let gown=true,wv=0,wvT=0,wa=0,we=70,wasCam='front';
let still=false; const LB={};
/* turn and pull back from the close view to the whole patient, head at the top of the screen */
const quat=(r,u,b)=>{ const m=[r[0],u[0],b[0],r[1],u[1],b[1],r[2],u[2],b[2]],t=m[0]+m[4]+m[8]; let q; if(t>0){ const k=2*Math.sqrt(t+1); q=[(m[7]-m[5])/k,(m[2]-m[6])/k,(m[3]-m[1])/k,k/4]; } else if(m[0]>m[4]&&m[0]>m[8]){ const k=2*Math.sqrt(1+m[0]-m[4]-m[8]); q=[k/4,(m[1]+m[3])/k,(m[2]+m[6])/k,(m[7]-m[5])/k]; } else if(m[4]>m[8]){ const k=2*Math.sqrt(1+m[4]-m[0]-m[8]); q=[(m[1]+m[3])/k,k/4,(m[5]+m[7])/k,(m[2]-m[6])/k]; } else { const k=2*Math.sqrt(1+m[8]-m[0]-m[4]); q=[(m[2]+m[6])/k,(m[5]+m[7])/k,k/4,(m[3]-m[1])/k]; } return q; };
function stepBack(s,T,d,r,u,f){ const a=wa*RAD,e=we*RAD,t=wv*wv*(3-2*wv),low=innerWidth>1180?44*(devicePixelRatio||1)/(cv.height*2**P3.used):0,tall=(s.side||s.arm?204:184)/(1-low),pr=s.prone?-1:1,F=nor(dirS(s,[pr*S(a)*C(e),-pr*S(e),C(a)*C(e)])),R=nor(dirS(s,[-pr*C(a),0,S(a)])),U=cross(R,F),G=add(toS(s,[0,0,s.side||s.arm?92:88]),U,-tall*low/2),far=tall/2/Math.tan(.21),A=quat(r,u,V3.mul(f,-1)),B=quat(R,U,V3.mul(F,-1)); let c=A.reduce((q,v,i)=>q+v*B[i],0); const g=c<0?-1:1; c=Math.min(1,c*g); const w=Math.acos(c),k=S(w),p=k<1e-4?1-t:S((1-t)*w)/k,h=k<1e-4?t:S(t*w)/k,q=A.map((v,i)=>v*p+B[i]*h*g),l=Math.hypot(...q),[x,y,z,o]=q.map(v=>v/l);
 const M=[[1-2*(y*y+z*z),2*(x*y+z*o),2*(x*z-y*o)],[2*(x*y-z*o),1-2*(x*x+z*z),2*(y*z+x*o)],[2*(x*z+y*o),2*(y*z-x*o),1-2*(x*x+y*y)]],D=d*(far/d)**t,K=(D-d)/(far-d),tg=T.map((v,i)=>mix(v,G[i],K)),f2=V3.mul(M[2],-1); eye=add(tg,f2,-D); cur.tgt=tg; return[M[0],M[1],f2]; }
function camera(s,asp){ const[tx,ty,ex]=s.view,a=az*RAD,e=el*RAD,T=aim(s,[tx,ty,s.body?0:.6]); let f=[-S(a)*C(e),C(a)*C(e),-S(e)],r=[C(a),S(a),0],u=cross(r,f); const fov=.42,d=ex*zoom(s)*(cur?.nd?1.12:1)/2/Math.tan(fov/2)/Math.max(1,1/asp*.92); eye=add(T,f,-d); cur={...cur,tgt:T}; const F=1/Math.tan(fov/2); let n,z; if(wv>0) [r,u,f]=stepBack(s,T,d,r,u,f); const d1=V3.dot(V3.sub(cur.tgt||T,eye),f); n=d1*.3; z=d1*4; const V=[[...r,-V3.dot(r,eye)],[...u,-V3.dot(u,eye)],[-f[0],-f[1],-f[2],V3.dot(f,eye)]]; const R=[V[0].map(q=>q*F/asp),V[1].map(q=>q*F),V[2].map((q,i)=>q*(z+n)/(n-z)+(i===3?2*z*n/(n-z):0)),V[2].map(q=>-q)]; VP=new Float32Array(16); for(let i=0;i<4;i++)for(let j=0;j<4;j++) VP[j*4+i]=R[i][j]; cur={...cur,r,u,f,F,asp}; }
const proj0=p=>{ const q=[0,1,2,3].map(i=>VP[i]*p[0]+VP[4+i]*p[1]+VP[8+i]*p[2]+VP[12+i]); return[(q[0]/q[3]*.5+.5)*cv.width,(.5-q[1]/q[3]*.5)*cv.height]; };
function pick(px,py){ const x=(px/cv.width*2-1)*cur.asp/cur.F,y=(1-py/cv.height*2)/cur.F,d=add(add(cur.f,cur.r,x),cur.u,y),t=(cur.z-eye[2])/Math.min(d[2],-.05),p=add(eye,d,t); return[p[0],p[1]]; } /* on the level of the skin under the probe, so a drag follows the pointer */

function frameOf(sim){ const key=sim.key,s=build(key),b=sim.basis,p=sim.pose,tr=turn(s,p.x,p.y,key),pb=probeFor(s,sim),pt=sim.probeType,up=tr(V3.mul(b.a,-1)),foot=[p.x,p.y,at(s,s.H,p.x,p.y)]; return{key,s,b,up,l:tr(b.l),foot,top:(pt==='linear'?9.8:pt==='curved'?10.2:10)*pb.k,pb,mid:midOf(sim,s,key,add(foot,up,4.6*pb.k))}; }
/* in the needle lessons the picture is centred between the probe and the syringe */
function midOf(sim,s,key,m){ const n=sim.needle; if(!n) return m; const k=s.small?.55:1,[x,y]=n.entry,q=add([x,y,at(s,s.H,x,y)],nor(turn(s,x,y,key)(n.dir)),-mod3(sim,n,s)-4*k); return m.map((v,i)=>mix(v,q[i],.45)); }
function render(sim,xray,needle){ const key=sim.key,s=build(key),W=cv.width,H=cv.height,nx=frameOf(sim); cur={...(cur||{}),next:nx,nd:!!needle}; camera(s,W/H); cur.next=nx; cur.s=s; gl.viewport(0,0,W,H); gl.clearColor(.075,.12,.15,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(prog); gl.uniformMatrix4fv(U.VP,false,VP); gl.uniform3fv(U.eye,eye); gl.uniform1f(U.br,cur.br||0);
 const b=sim.basis,p=sim.pose,tr=(cur.z=at(s,s.H,sim.pose.x,sim.pose.y),turn)(s,p.x,p.y,key),pb=probeFor(s,sim),up3=tr(V3.mul(b.a,-1)),l3=tr(b.l),e3=cross(up3,l3),sink=(.03+sim.press*(s.small?.13:.55)),o=add([p.x,p.y,at(s,s.H,p.x,p.y)],up3,-sink),PM=M4(l3,e3,up3,o),n0=normal(s,p.x,p.y,1);
 const a=p.rot*RAD; gl.uniform4f(U.foot,p.x,p.y,pb.hw,pb.th); gl.uniform4f(U.footB,C(a),S(a),sink+(sim.probeType==='curved'?.12:0),s.small?.12:.75); gl.uniform4fv(U.win,s.win||[0,0,1e3,1e3]); gl.uniform1f(U.small,s.small?1:0); gl.uniform1f(U.isBody,s.body?1:0); gl.uniform1f(U.markerSide,SCENES[key].marker==='right'?1:0);
 gl.uniform4f(U.capA,...add(o,up3,1.6*pb.k),pb.hw*.62); gl.uniform4f(U.capB,...add(o,up3,9*pb.k),pb.hw*.5); let N=null;
 if(needle){ const q=turn(s,needle.entry[0],needle.entry[1],key),d=nor(q(needle.dir)),k=s.small?.55:1,e=[needle.entry[0],needle.entry[1],at(s,s.H,needle.entry[0],needle.entry[1])],shaft=mod3(sim,needle,s),hub=add(e,d,-shaft); N={d,k,e,hub,q}; gl.uniform4f(U.capC,...e,.05*k); gl.uniform4f(U.capD,...add(hub,d,-6*k),.62*k); } else gl.uniform4f(U.capC,0,0,0,0);
 gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,s.tx.t); gl.uniform1i(U.skinT,1); gl.uniform4fv(U.skinB,s.tx.b); gl.uniform1i(U.img,0); reliefFor(s); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tex);
 const draw=(m,mat,col=[1,1,1],al=1,M=ID)=>{ gl.uniform1i(U.mat,mat); gl.uniform3fv(U.col,col); gl.uniform1f(U.alpha,al); gl.uniformMatrix4fv(U.M,false,M); gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0); }, once=(m,...r)=>{const v=up(m);draw(v,...r);free(v)};
 const whole=wv>0&&!!s.f,bare=(!gown||whole)&&!!s.f,drawn=bare?bareSkin(s):s.skin; if(bare) gl.uniform1f(U.isBody,1); gl.uniform1f(U.cut,0);
 const skinMat=key==='phantom'?12:0,skinCol=key==='phantom'?[.24,.47,.56]:[1,1,1],skin=o=>{ draw(drawn,skinMat,skinCol,o); if(s.patch) draw(s.patch,skinMat,skinCol,o); };
 if(xray){ skin(); gl.clear(gl.DEPTH_BUFFER_BIT); /* the mapped tissue ends just past the drape's opening: with no drape, stop it there */ gl.uniform1f(U.cut,bare&&s.win?2:0); const cut=key==='phantom'?6.4:s.reach||s.size*.45; for(const v of sim.vs){
    const ts=[];
    for(let t=Math.max(v.t[0],-cut);t<=Math.min(v.t[1],cut)+.01;t+=.4){
      const y=v.a[1]+v.d[1]*t;
      if(key!=='phantom'||y>-4.45&&y<6.65) ts.push(t);
    }
    if(ts.length>1) once(hose(s,v,ts,key),6,v.art?[.72,.07,.07]:[.10,.22,.62]);
  }
  const own=key==='pelvis'?pelvic(s,sim):[]; for(const o of organs(s,key)){ if(o.bladder&&own.length) continue; let M=ID; if(o.beat&&sim.P){ const k=1-o.beat*clamp(sim.P[0],0,1),q=o.mid; M=new Float32Array(ID); M[0]=M[5]=M[10]=k; M[12]=q[0]*(1-k); M[13]=q[1]*(1-k); M[14]=q[2]*(1-k); } draw(o.m,o.mat||6,o.col,1,M); }
  for(const e of extras(s,key)) draw(e.m,e.mat,e.col,1,ID);
  { const Q=cava(s,sim)||[]; for(const m of Q) draw(m,6,[.16,.30,.70]); if(Q.length){ /* and faintly through the liver in front of it */ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.depthFunc(gl.GREATER); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); for(const m of Q) draw(m,6,[.22,.38,.80],.45); gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND); } }
  for(const o of own){ const thin=o.al<1; if(thin){ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } draw(o.m,6,o.col,o.al); if(thin){ gl.disable(gl.BLEND); gl.depthMask(true); } } if(!sim.ph?.womb||key!=='pelvis'){ const f=freeMesh(s,sim); if(f) draw(f,6,[.78,.06,.10]); }
  { const Q=[...muscles(s,key).map(o=>[o.m,[.62,.20,.18],o.al]),...lungs(s,key).map(o=>[o.m,[.84,.52,.66],.36])]; if(Q.length){ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); for(const[m,c,al]of Q) draw(m,18,c,al); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); } }
  if(key==='heart'&&!ANAT.heart?.fd){ const E=(c,ax,r,col)=>once(sheet(29,17,(i,j)=>{ const u=i/28*2*Math.PI,w=j/16*Math.PI; let q=c; q=add(q,ax[0],-C(w)*r[0]); q=add(q,ax[1],S(w)*C(u)*r[1]); q=add(q,ax[2],S(w)*S(u)*r[2]); return place(s,q,key); }),6,col); E(hp(-.2,.9,-.5),[HW,HU,HV],[4.6,3.6,4.2],[.58,.14,.13]); const T=(P,r,col)=>once(tube(P.map(q=>place(s,q,key)),r),6,col); T([[-1.2,-2,8.6],[-1.6,-6,9.5],[-1.9,-14,9.5]],1,[.12,.26,.64]); T([hp(3.4,1.2,0),[1.6,3.4,8.1],[-.4,6.5,7.9],[1,8.4,10.5]],1.35,[.74,.11,.10]); }
  if(key==='phantom') for(const[x,y,r]of[[4.2,1,.75],[-4.4,1.2,.8],[7.4,1,.35]]) once(sheet(21,13,(i,j)=>{const u=i/20*2*Math.PI,w=j/12*Math.PI;return[x+r*S(w)*C(u),y+r*S(w)*S(u),-2.2+r*C(w)]}),6,[.1,.14,.19]);
  gl.uniform1f(U.cut,0); if(needle&&needle.len>.05) once(tube([N.e,add(N.e,N.d,needle.len)],.062*N.k,8),4);
  if(sim.wire){ const P=[],W=sim.wireNow(); for(let i=1;i<6;i++){ const q=place(s,[...W.slice(i*3,i*3+3)],key); if(!P.length||Math.hypot(...V3.sub(q,P[P.length-1]))>.02) P.push(q); } if(P.length>1) once(tube(P,.052,8),4); }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sim.eng.cv); for(const q of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,q,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  const m=sheet(33,9,(i,j)=>{ const q=V3.sub(sim.world(i/32,sim.depth*j/8),b.o); return add(o,tr(q)); },(i,j)=>{ const q=sim.toPx(i/32,sim.depth*j/8); return[q[0]/sim.eng.cv.width,q[1]/sim.eng.cv.height]; });
  const mv=up(m); draw(mv,9);
  gl.depthFunc(gl.GREATER); draw(mv,16,[1,1,1],.42);
  gl.depthFunc(gl.LEQUAL); draw(mv,16,[1,1,1],.95);
  free(mv); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND);
  gl.colorMask(false,false,false,false); skin(); gl.colorMask(true,true,true,true); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); skin(s.body||bare?.34:.28); gl.disable(gl.BLEND); gl.depthFunc(gl.LESS); }
 else skin();
 if(gown&&s.f){ gl.uniform1f(U.cut,whole&&s.win?1:0); if(s.drape) draw(s.drape,1); if(whole) draw(gownMesh(s),11,[.50,.74,.86]); else if(s.sheet) draw(s.sheet,11,[.36,.52,.62]); gl.uniform1f(U.cut,0); }
 if(bare) for(const m of mattress(s)) draw(m,11,[.34,.46,.55]); else if(s.bed) draw(s.bed,11,key==='ruq'?[.40,.52,.60]:[.22,.32,.40]);
 draw(pb.shell,2,[.84,.87,.90],1,PM); draw(pb.face,3,[.11,.14,.17],1,PM); draw(pb.mark,14,[1,.40,.12],1,PM); draw(pb.strain,3,[.18,.23,.27],1,PM); draw(pb.cable,3,[.28,.33,.37],1,PM);
 if(N){ const{d,k,e,hub}=N,A=x=>add(hub,d,-x*k),blood=sim.tipIn||null; once(tube([e,hub],.052*k,8),4); once(tube([A(-.05),A(.15),A(.75),A(.9)],[.1*k,.2*k,.26*k,.3*k],14),3,[.95,.42,.12]);
  if(!sim.wire){ const F=cur.fill||0,y=1.05+4.15*F,B=cur.art?[.74,.04,.035]:[.31,.02,.05]; if(F>.01) once(tube([A(1.05),A(y)],.46*k,18),6,B); if(F<.99) once(tube([A(y),A(5.2)],.44*k,18),3,[.62,.72,.76]); if(F>.01){ once(tube([A(.02),A(1.05)],.09*k,8),6,B); } once(tube([A(5.2),A(8.2)],.12*k,10),2,[.8,.83,.85]); once(tube([A(8.2),A(8.4)],.6*k,20),2,[.85,.88,.9]); once(disc(A(8.4),V3.mul(d,-1),.6*k),2,[.85,.88,.9]);
   gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); once(tube([A(.9),A(1.0),A(6.6),A(6.62)],[.15*k,.54*k,.54*k,.8*k],20),8,[.75,.86,.92],.2); gl.disable(gl.BLEND); }
  else { const P=[hub]; for(let i=1;i<=16;i++){ const t=i/16; P.push(add(add(hub,d,-7*k*t),[0,0,1],-3.2*k*t*t+1.2*k*S(t*3))); } once(tube(P,.045*k,8),4); } }
 cur.N=N; gl.bindVertexArray(null); }
/* ---------- mapped bones and organs inside the patient ---------- */
/* surface nets: one vertex per crossed cell, from a coarse occupancy grid */
function nets(V,nx,ny,nz,iso,pt){ const id=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[],at3=(x,y,z)=>x+nx*(y+ny*z),E=[]; for(let i=0;i<8;i++)for(const b of[1,2,4]) if(!(i&b)) E.push([i,i|b]);
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){ const v=[]; let m=0; for(let i=0;i<8;i++){ const q=V[at3(x+(i&1),y+(i>>1&1),z+(i>>2))]-iso; v.push(q); if(q>0) m|=1<<i; } if(m===0||m===255) continue; let n=0,a=0,b=0,c=0; for(const[i,j]of E) if(v[i]>0!==v[j]>0){ const t=v[i]/(v[i]-v[j]); a+=(i&1)+t*((j&1)-(i&1)); b+=(i>>1&1)+t*((j>>1&1)-(i>>1&1)); c+=(i>>2)+t*((j>>2)-(i>>2)); n++; } id[at3(x,y,z)]=P.length/3; P.push(...pt(x+a/n,y+b/n,z+c/n)); }
 const quad=(a,b,c,d)=>{ if(a<0||b<0||c<0||d<0) return; I.push(a,b,c,a,c,d); };
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){ const o=at3(x,y,z),q=V[o]>iso; for(const[s,u,w]of[[1,nx,nx*ny],[nx,nx*ny,1],[nx*ny,1,nx]]) if(q!==V[o+s]>iso){ const A=id[o-u-w],B=id[o-w],C=id[o],D=id[o-u]; q?quad(A,B,C,D):quad(D,C,B,A); } }
 const N=new Float32Array(P.length),p=Float32Array.from(P),i=Uint32Array.from(I); facing(p,N,i); return{P:p,N,T:new Float32Array(P.length/3*2),I:i}; }
/* free fluid as a red shape, rebuilt when the amount changes */
function freeMesh(s,sim){ const A=ANAT[s.key],f=A?.free,amt=sim.P?.[9]||0; if(!f?.v||!amt) return null; if(s.fm?.amt===amt) return s.fm.m; if(s.fm) free(s.fm.m); const[a,b,c]=f.n,V=new Float32Array(a*b*c),lv=amt*255/1.6; for(let i=0;i<V.length;i++) V[i]=lv-f.v[i]; const g=A.g*2,m=nets(V,a,b,c,0,(x,y,z)=>place(s,[A.o[0]+(x+.5)*g,A.o[1]+(y+.5)*g,A.o[2]+(z+.5)*g],s.key)); s.fm={amt,m:m.I.length?up(m):null}; return s.fm.m; }
/* the drawn bladder, uterus and the fluid behind it, from the same shapes as the image; rebuilt when they change */
function pelvic(s,sim){ const P=sim.P,w=sim.ph.womb; if(!P||P[11]<.05) return []; const k=[P[11],w?1:0,w?P[9]:0].join(); if(s.pv?.k===k) return s.pv.m; (s.pv?.m||[]).forEach(o=>free(o.m)); const m=[],c=[0,P[13],P[14]],r=[3.4*P[11],3.1*P[11],2.5*P[11]];
 const bladder={col:[.82,.69,.36],al:w?.22:1,m:up(sheet(29,17,(i,j)=>{ const u=i/28*2*Math.PI,t=j/16*Math.PI; return place(s,[c[0]+r[0]*S(t)*C(u),c[1]+r[1]*C(t),c[2]+r[2]*S(t)*S(u)],'pelvis'); }))};
 if(w){ const g=.3,n=[18,40,40],o=[-2.7,(w.body[0]+w.neck[0])/2-6,(w.body[1]+w.neck[1])/2-6],add=(f,col)=>{ const V=new Float32Array(n[0]*n[1]*n[2]); for(let z=0,i=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++) V[i++]=-f([o[0]+(x+.5)*g,o[1]+(y+.5)*g,o[2]+(z+.5)*g]); const q=nets(V,...n,0,(x,y,z)=>place(s,[o[0]+(x+.5)*g,o[1]+(y+.5)*g,o[2]+(z+.5)*g],'pelvis')); if(q.I.length) m.push({col,m:up(q)}); };
  add(p=>wombDist(w,p),[.80,.26,.38]); const a=Math.min(P[9],1.2); if(a>.05) add(p=>Math.max(ellDist(p,w.pod,[WOMB.pod[0],WOMB.pod[1],WOMB.pod[2]*a]),-wombDist(w,p),structureAt('pelvis',p)?.[0]==='Rectum'?.1:-9),[.78,.06,.10]); }
 m.push(bladder); /* last, and see-through in the female pelvis: otherwise it hides the uterus */ s.pv={k,m}; return m; }
/* how much of each cube a structure fills, made ready for nets(): smoothed, and empty at the edge of the mapped box, so that whatever the box cuts through ends in a clean face. Near the jaw the skin climbs steeply and stretches what lies under it, so the neck stops before that. */
const STOP={ij:-4.3};
function finish(V,a,b,c,o,g,key,soft=1){ const lim=STOP[key]??-1e9,wipe=()=>{ for(let z=0,i=0;z<c;z++)for(let y=0;y<b;y++)for(let x=0;x<a;x++,i++) if(!x||!y||!z||x===a-1||y===b-1||z===c-1||o[1]+(y+.5)*g<lim) V[i]=0; }; wipe(); if(!soft) return V; for(const s of[1,a,a*b]){ const p=V.slice(); for(let i=s;i<V.length-s;i++) V[i]=(p[i-s]+2*p[i]+p[i+s])/4; } wipe(); return V; }
const ORG=[[/./,[4],[.94,.89,.77],13],[/costal|disc/i,[3,11],[.64,.79,.87],13],[/^Liver/,[13],[.50,.18,.12],6],[/kidney/i,[13],[.64,.27,.20],6],[/^kidney|^renal [ps]/i,[15,16,17],[.64,.27,.20],6],[/^Bladder/,[12,14],[.82,.69,.36],6],[/^Rectum|^Colon/,[9,10],[.72,.52,.43],6],[/^Spleen/,[13],[.46,.15,.27],6],[/^Stomach/,[9,10],[.74,.52,.43],6],[/^Gallbladder/,[12],[.24,.50,.22],6],[/^Trachea|cartilage of/i,[5],[.72,.82,.86],13],[/aorta/i,[7],[.78,.11,.09],6],[/./,[7],[.78,.11,.09],6,'aorta'],[/./,[8],[.16,.30,.70],6,'aorta'],[/^Pancreas/,[13],[.80,.62,.36],6]]; /* the last item: only in that scene, and drawn at full detail */
const ASIDE={aorta:/^Stomach|^Colon/,heart:/^Scapula/}; /* not drawn: in the aorta scene pressure moves these off the great vessels; in the heart scene only a slice of the shoulder blade is mapped */
function organs(s,key){ const A=typeof ANAT!=='undefined'&&ANAT[key]; if(s.org||!A||!A.u) return s.org||[]; s.org=[]; const[nx,ny,nz]=A.n,st0=Math.max(1,Math.ceil(Math.max(nx,ny,nz)/84)),mx0=Math.floor(nx/st0),my0=Math.floor(ny/st0),mz0=Math.floor(nz/st0),mesh=(V,a,b,c,g,o,iso,col,beat=0,mat=6)=>{ const m=nets(V,a,b,c,iso,(x,y,z)=>place(s,[o[0]+(x+.5)*g,o[1]+(y+.5)*g,o[2]+(z+.5)*g],key)); if(m.I.length){ const q=[0,0,0],n=m.P.length/3; for(let i=0;i<m.P.length;i++) q[i%3]+=m.P[i]/n; s.org.push({m:up(m),col,beat,mid:q,mat,bladder}); } }; let bladder=false;
 for(const[re,ks,col,mat,just]of ORG){ bladder=/Bladder/.test(re.source)&&!/Gall/.test(re.source); if(just&&just!==key) continue; const[st,mx,my,mz]=just?[1,nx,ny,nz]:[st0,mx0,my0,mz0],on=new Uint8Array(256); let any=0; A.names.forEach((n,i)=>{ if(ks.includes(n[1])&&re.test(n[0])&&!ASIDE[key]?.test(n[0])) any=on[i]=1; }); if(!any) continue; const V=new Float32Array(mx*my*mz); for(let z=0,o=0;z<mz;z++)for(let y=0;y<my;y++)for(let x=0;x<mx;x++,o++){ let t=0; for(let c=0;c<st;c++)for(let b=0;b<st;b++)for(let a=0;a<st;a++) t+=on[A.L[x*st+a+nx*(y*st+b+ny*(z*st+c))]]; V[o]=t/st**3; } mesh(finish(V,mx,my,mz,A.o,A.g*st,key,!just),mx,my,mz,A.g*st,A.o,just?.42:.38,col,0,mat); }
 if(A.fd){ const f=A.field,[a,b,c]=f.n,M=a*b*c,o=f.o.map((v,i)=>v+[.5,-.5,-.45][i]),V=q=>{ const r=new Float32Array(M); for(let i=0;i<M;i++) r[i]=127-A.fd[q*M+i]; return r; }; mesh(V(6),a,b,c,f.g,o,0,[.60,.14,.13],.07,6); mesh(V(4),a,b,c,f.g,o,-5,[.78,.12,.10],0,6); mesh(V(5),a,b,c,f.g,o,-5,[.18,.32,.70],0,6); }
 return s.org; }
/* places for a muscle's name: near its middle first, then spread out, all inside the drape's opening */
function spots(s,P){ const W=s.win,Q=[],c=[0,0,0]; for(let i=0;i<P.length;i+=3) if(Math.abs(P[i]-W[0])<W[2]*.9&&Math.abs(P[i+1]-W[1])<W[3]*.9) Q.push([P[i],P[i+1],P[i+2]]); if(!Q.length) return []; for(const q of Q) q.forEach((v,i)=>c[i]+=v/Q.length); const out=[],far=Q.map(()=>1e9),d2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2; let k=Q.reduce((b,q,i)=>d2(q,c)<d2(Q[b],c)?i:b,0); while(out.length<24){ out.push(Q[k]); Q.forEach((q,i)=>far[i]=Math.min(far[i],d2(q,Q[k]))); k=far.reduce((b,v,i)=>v>far[b]?i:b,0); } return out; }
/* the names, last of all, where the muscle can be seen through the opening and clear of the vessels; one that has no room is left out. On a phone the drape's opening is too small for them */
function muscleNames(c,s,sim,proj,placed,w,h,d,foot,bareNow,corner){ if(!bareNow&&w<420*d) return; for(const o of s.mus||[]){ if(bareNow&&o.name==='Sternocleidomastoid') continue; /* its landmark is named already */ const l=c.measureText(o.name).width/2+5*d,clear=q=>q[0]>l&&q[0]<w-l&&q[1]>16*d&&q[1]<h-(8+foot)*d&&!(q[1]-12*d<corner[1]*d&&q[0]-l<corner[0]*d)&&!placed.some(b=>Math.abs(b[0]-q[0])<b[2]+l&&Math.abs(b[1]-q[1])<15*d); const W=s.win,seen=p=>{ const k=(eye[2]-at(s,s.H,p[0],p[1]))/(eye[2]-p[2]),x=eye[0]+(p[0]-eye[0])*k,y=eye[1]+(p[1]-eye[1])*k; return Math.abs(x-W[0])<W[2]*.95&&Math.abs(y-W[1])<W[3]*.95; },P=o.at.map(p=>{ const q=proj(p); return o.side?[q[0]+o.side*l,q[1]]:q; }),fits=(q,i)=>clear(q)&&(bareNow||seen(o.at[i])); if(!hold&&!(o.pin>=0&&fits(P[o.pin],o.pin))){ const V=[]; for(const v of sim.vs) for(let t=Math.max(v.t[0],-6);t<=Math.min(v.t[1],6);t+=.5) V.push(proj(place(s,vesselPoint(v,t),s.key))); if(HD) for(let t=0;t<=1;t+=.05) V.push([0,1].map(i=>HD.F[i]+(HD.T[i]-HD.F[i])*t)); const over=q=>V.some(a=>Math.abs(a[0]-q[0])<l+3*d&&Math.abs(a[1]-q[1]+4*d)<9*d); o.pin=P.findIndex((q,i)=>fits(q,i)&&!over(q)); } if(!(o.pin>=0)) continue; const[x,y]=P[o.pin]; placed.push([x,y,l]); c.lineWidth=3.5*d; c.strokeStyle='#0b1c26cc'; c.strokeText(o.name,x,y); c.fillStyle='#ffc4b8'; c.fillText(o.name,x,y); } }
/* muscles beside the vessels, from the mapped tissue; see-through, or they would hide the vessels */
function muscles(s,key){ if(s.mus) return s.mus; const A=typeof ANAT!=='undefined'&&ANAT[key],list=typeof MUSCLES!=='undefined'&&MUSCLES[key]; if(!list||!A?.L) return []; s.mus=[]; const[nx,ny,nz]=A.n,st=Math.max(1,Math.ceil(Math.max(nx,ny,nz)/84)),mx=Math.floor(nx/st),my=Math.floor(ny/st),mz=Math.floor(nz/st),on=new Uint8Array(256),V=list.map(()=>new Float32Array(mx*my*mz)),g=A.g*st;
 A.names.forEach((n,i)=>{ if(n[1]===1) on[i]=list.findIndex(q=>q[1].test(n[0]))+1; }); for(let z=0,i=0;z<mz*st;z++)for(let y=0;y<my*st;y++){ i=nx*(y+ny*z); const o=mx*((y/st|0)+my*(z/st|0)); for(let x=0;x<mx*st;x++,i++){ const q=on[A.L[i]]; if(q) V[q-1][o+(x/st|0)]+=1/st**3; } }
 list.forEach(([name,,al,side],i)=>{ const raw=[],m=nets(finish(V[i],mx,my,mz,A.o,g,key),mx,my,mz,.5,(x,y,z)=>{ const p=[A.o[0]+(x+.5)*g,A.o[1]+(y+.5)*g,A.o[2]+(z+.5)*g]; raw.push(...p); return place(s,p,key); }); if(!m.I.length) return; const pts=spots(s,raw); s.mus.push({name,al,side,pts,at:pts.map(p=>place(s,p,key)),m:up(m)}); }); return s.mus; }
/* the lungs, see-through: the same pleura as in the image, from lungIn() or from the scene's labels */
function lungs(s,key){ if(s.lungs) return s.lungs; const A=typeof ANAT!=='undefined'&&ANAT[key]; if(!A?.u) return []; s.lungs=[]; const on=A.names.map(n=>n[1]===9&&/lung/i.test(n[0])),lab=on.some(Boolean),[nx,ny,nz]=A.n,st=Math.max(1,Math.ceil(Math.max(nx,ny,nz)/84)),a=Math.floor(nx/st),b=Math.floor(ny/st),c=Math.floor(nz/st),g=A.g*st; if(!lab&&lungIn(key,A.o)===null) return s.lungs;
 const V=new Float32Array(a*b*c); for(let z=0,i=0;z<c;z++)for(let y=0;y<b;y++)for(let x=0;x<a;x++,i++){ if(lab){ let t=0; for(let r=0;r<st;r++)for(let q=0;q<st;q++)for(let p=0;p<st;p++) if(on[A.L[x*st+p+nx*(y*st+q+ny*(z*st+r))]]) t++; V[i]=t/st**3; } else V[i]=clamp(.5+lungIn(key,[A.o[0]+(x+.5)*g,A.o[1]+(y+.5)*g,A.o[2]+(z+.5)*g])/g/2,0,1); }
 const raw=[],m=nets(finish(V,a,b,c,A.o,g,key,lab),a,b,c,.5,(x,y,z)=>{ const p=[A.o[0]+(x+.5)*g,A.o[1]+(y+.5)*g,A.o[2]+(z+.5)*g]; raw.push(p); return place(s,p,key); }); if(m.I.length) s.lungs.push({m:up(m),pts:raw}); return s.lungs; }
/* the vena cava and hepatic vein under the heart, from CAVA; rebuilt as the vein changes size and moves with the breath */
function cava(s,sim){ const P=sim.P; if(s.key!=='heart'||!P) return null; const q=[P[11],P[18],P[12]].map(v=>Math.round(v*50)/50),k=q.join(); if(s.cv?.k===k) return s.cv.m; (s.cv?.m||[]).forEach(free); const[r,rx,br]=q,H=CAVA.hv,down=br*CAVA.rise,ring=(c,u,v,a)=>add(add(c,u,C(a)),v,S(a)),n=24,raw=[],put=p=>{ raw.push(p); return place(s,p,'heart'); };
 const main=sheet(21,n,(i,j)=>{ const e=j===0||j===n-1?0:1,t=clamp(j-1,0,n-3)/(n-3),y=mix(CAVA.top,CAVA.end,t); return put(ring([CAVA.x+CAVA.dx*ss(CAVA.y[0],CAVA.y[1],y),y-down,CAVA.z+CAVA.drop*br],[rx*e,0,0],[0,0,r*e],i/20*2*Math.PI)); }),u=nor(cross(H.d,[0,1,0])),v=cross(H.d,u);
 const side=sheet(13,10,(i,j)=>{ const e=j===9?0:1,t=Math.min(j,8)/8*H.len,w=(H.r+H.k*r-H.taper*t)*e; return put(ring([H.o[0]+H.d[0]*t,H.o[1]+H.d[1]*t-down,H.o[2]+H.d[2]*t],V3.mul(u,w),V3.mul(v,w),i/12*2*Math.PI)); }); s.cv={k,m:[up(main),up(side)],pts:raw}; return s.cv.m; }
/* nerves, tendons and the ligament. NERVES and LIGAMENT come from scenes.js, the same as in the image; THYROID too; the other numbers repeat shaders.js */
function extras(s,key){ if(s.ext) return s.ext; s.ext=[]; const addT=(pts,r,col,mat=15)=>{ const m=tube(pts.map(p=>place(s,p,key)),r,10); s.ext.push({m:up(m),col,mat}); };
 const addE=(c,r,col,mat=6)=>{ const m=sheet(19,11,(i,j)=>{ const u=i/18*2*Math.PI,w=j/10*Math.PI; return place(s,[c[0]+r[0]*S(w)*C(u),c[1]+r[1]*S(w)*S(u),c[2]+r[2]*C(w)],key); }); s.ext.push({m:up(m),col,mat}); };
 const nv=[.96,.76,.22], td=[.88,.87,.82],addV=(v,lo,hi,col,mat=15)=>{ const a=Math.max(lo,v.t[0]),n=17,m=hose(s,v,Array.from({length:n},(_,j)=>a+(Math.min(hi,v.t[1])-a)*j/(n-1)),key); s.ext.push({m:up(m),col,mat}); };
 for(const v of NERVES[key]||[]) addV(v,-(s.reach||5),s.reach||5,nv);
 if(key==='ij') addE(THYROID.c,THYROID.r,[.76,.35,.32],6);
 else if(key==='femoral'){ addV(LIGAMENT,-8,9,[.90,.90,.84],13); addE([2.15,-2.5,1.5],[.55,.7,.3],[.62,.58,.36],6); }
 else if(key==='radial'){ const ys=[-3,-1,1,3,5]; addT(ys.map(y=>[.66+.02*y,y,.34]),.14,td,13); }
 return s.ext; }
/* ---------- grips: what the pointer can take hold of ---------- */
let HD=null;
/* what the grips remember between frames, so that they glide and never hop: side of the turning grip, its angle, how far up the tail and needle grips sit */
let GR={};
function grips(c,sim,d,proj){ const g=frameOf(sim),w=c.canvas.width,h=c.canvas.height,M=16*d,cm=!!MAP.calm?.matches,ok=q=>q[0]>M&&q[0]<w-M&&q[1]>M&&q[1]<h-M,P=t=>proj(add(g.foot,g.up,t)); if(GR.key!==g.key) GR={key:g.key}; const fit=(a,b,f)=>{ if(ok(f(a))) return a; let lo=b,hi=a; for(let i=0;i<8;i++){ const m=(lo+hi)/2; ok(f(m))?lo=m:hi=m; } return lo; },ease=(k,v,r=.3)=>GR[k]=GR[k]==null||cm?v:hold?GR[k]:Math.abs(v-GR[k])<.01?v:GR[k]+(v-GR[k])*r; const st=ease('st',fit(g.top*.93,g.top*.4,P));
 const T=P(st),F=P(0),L=Math.hypot(T[0]-F[0],T[1]-F[1])||1,dx=(T[0]-F[0])/L,dy=(T[1]-F[1])/L,m=SCENES[g.key].marker==='right'?1:-1,k=g.s.small?.72:1;
 // the turning ring runs round the probe near its middle, the press grip sits on the side away from the marker
 const R0=(g.pb.hw+(g.s.small?.6:1.0)),e=nor(cross(g.up,g.l)),tz=2.4*k,ring=[]; for(let i=0;i<=40;i++){ const a=i/40*2*Math.PI; ring.push(proj(add(add(add(g.foot,g.up,tz),g.l,C(a)*R0),e,S(a)*R0))); }
 const off=q=>(q[0]-F[0])*dy-(q[1]-F[1])*dx,mv=off(proj(add(P0(g,tz),g.l,-m)))-off(proj(P0(g,tz))),u=Math.abs(proj(add(g.foot,cur.r))[0]-F[0]); if(!GR.side||!hold&&mv*GR.side<-.35*u) GR.side=mv<0?-1:1;
 const best=Math.atan2(GR.side*(off(ring[10])-off(ring[30])),GR.side*(off(ring[0])-off(ring[20]))),wr1=a=>Math.atan2(S(a),C(a)); if(GR.was&&GR.was!==GR.side) GR.turn=cm?0:wr1(GR.ang-best); GR.was=GR.side; GR.turn=cm||Math.abs(GR.turn||0)<.01?0:GR.turn*.78; const ra=GR.ang=best+GR.turn,tq=proj(add(add(add(g.foot,g.up,tz),g.l,C(ra)*R0),e,S(ra)*R0)).map((v,i)=>clamp(v,M,(i?h:w)-M));
 GR.lr=GR.lr==null||cm?-GR.side:GR.lr+(-GR.side-GR.lr)*.25; const pm=proj(add(g.foot,g.up,5.6*k)),pl=(g.pb.hw*.62+1.05*k)*u*GR.lr,pw=[pm[0]+dy*pl,pm[1]-dx*pl];
 HD={T,F,st,dx,dy,L,tq,ring,pw,d,w:Math.abs(proj(add(P0(g,3*k),cur.r,g.pb.hw))[0]-proj(P0(g,3*k))[0])};
 const on=MAP.on,hot=n=>on===n,dot=(q,r,n,isNd)=>{ c.save(); c.beginPath(); c.arc(q[0],q[1],(r+1.5)*d,0,7); c.fillStyle=hot(n)?'rgba(255,132,71,0.34)':isNd?'rgba(48,18,6,0.52)':'rgba(4,16,24,0.45)'; c.fill(); c.beginPath(); c.arc(q[0],q[1],r*d,0,7); c.fillStyle=hot(n)?'#ff8447':isNd?'rgba(66,28,12,0.92)':'rgba(14,56,78,0.92)'; c.fill(); c.lineWidth=1.9*d; c.strokeStyle=hot(n)?'#fff4ec':isNd?'#ffb082':'rgba(220,244,255,0.95)'; c.stroke(); c.restore(); };
 c.lineCap='round';
 // Active-axis 2D manipulation guides (read-only, zero feedback into pull())
 if(hot('turn')){ c.save(); c.beginPath(); ring.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q)); c.lineWidth=2*d; c.setLineDash([5*d,5*d]); c.strokeStyle='#ffffffcc'; c.stroke(); c.setLineDash([]);
   for(let q=0;q<40;q+=10){ const pt=ring[q]; c.fillStyle=q===(m>0?0:20)?'#ff8447':'#dff4ff'; c.beginPath(); c.arc(pt[0],pt[1],(q===(m>0?0:20)?4.2:2.4)*d,0,7); c.fill(); } c.restore(); }
 if(hot('press')||sim.press>.08){ const gx=pw[0]+(pw[0]>w*.75?-22:20)*d,gy=pw[1]-18*d,gh=36*d,pf=clamp(sim.press,0,1); c.save();
   c.fillStyle='rgba(6,18,26,0.85)'; c.beginPath(); c.roundRect(gx-3.5*d,gy-2*d,7*d,gh+4*d,3.5*d); c.fill();
   c.fillStyle=pf>=.6?'#6ee7b7':pf>=.15?'#38bdf8':'#87a9ba'; c.beginPath(); c.roundRect(gx-2*d,gy+gh*(1-pf),4*d,gh*pf,2*d); c.fill();
   c.strokeStyle='rgba(255,255,255,0.45)'; c.lineWidth=1*d; for(const tk of[.4,.9]){ c.beginPath(); c.moveTo(gx-4*d,gy+gh*tk); c.lineTo(gx+4*d,gy+gh*tk); c.stroke(); } c.restore(); }
 if(hot('tail')){ c.save(); c.strokeStyle='rgba(125,211,252,0.48)'; c.lineWidth=1.4*d; c.setLineDash([3*d,3*d]); c.beginPath(); c.arc(T[0],T[1],18*d,0,7); c.stroke(); c.setLineDash([]); c.restore(); }
 if(MAP.hint?.()){ const t=performance.now()/1500%1; for(const u of[t,(t+.5)%1]){ c.beginPath(); c.arc(T[0],T[1],(9+15*u)*d,0,7); c.strokeStyle=`rgba(255,132,71,${1-u})`; c.lineWidth=2.4*d; c.stroke(); } }
 dot(T,hot('tail')?10:8,'tail'); c.strokeStyle='#fff'; c.beginPath(); for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){ c.moveTo(T[0]+a*1.5*d,T[1]+b*1.5*d); c.lineTo(T[0]+a*4.6*d,T[1]+b*4.6*d); } c.lineWidth=1.8*d; c.stroke();
 dot(tq,9,'turn'); c.beginPath(); c.arc(tq[0],tq[1],4.4*d,.6,5.4); c.stroke(); { const t=5.4,x=tq[0]+4.4*d*C(t),y=tq[1]+4.4*d*S(t); c.beginPath(); c.moveTo(x-3*d,y-.6*d); c.lineTo(x+.6*d,y+.8*d); c.lineTo(x+.9*d,y-3*d); c.stroke(); }
 dot(pw,9,'press'); c.beginPath(); for(const o of[-2.6,1.4]){ const x=pw[0]-dx*(o+1.6)*d,y=pw[1]-dy*(o+1.6)*d; c.moveTo(x+(dx*2.6-dy*3.4)*d,y+(dy*2.6+dx*3.4)*d); c.lineTo(x,y); c.lineTo(x+(dx*2.6+dy*3.4)*d,y+(dy*2.6-dx*3.4)*d); } c.stroke();
 MAP.handle=tq; MAP.tail=T; MAP.pressAt=pw;
 HD.n=null; if(cur.N&&sim.needle&&!sim.wire){ const{hub,e:E3,d:v,k:q}=cur.N,at2=t=>proj(add(hub,v,-t*q)),H=at2(0),E=proj(E3),free=sim.needle.len<.05; const ta=ease('ta',fit(8.2,4.6,at2)); let tb=Math.min(3.2,ta-2.6);
  const A=at2(ta),B=at2(tb),l=Math.hypot(at2(tb-1)[0]-B[0],at2(tb-1)[1]-B[1])/q,z=at2(tb-1),x=(z[0]-B[0])/l/q,y=(z[1]-B[1])/l/q,W=Math.max(7*d,Math.abs(l*.62*q)),slide=[mix(H[0],E[0],.45),mix(H[1],E[1],.45)];
  HD.n={aim:ok(A)?A:null,at:ok(B)&&l>3*d?B:null,slide:free&&ok(slide)?slide:null,x,y,l:Math.max(l,3*d),H,E,end:at2(9),W,ta,st:Math.hypot(...V3.sub(E3,hub))+ta*q,free};
  if(hot('needle')&&HD.n.at){ c.save(); c.strokeStyle='rgba(255,176,130,0.75)'; c.lineWidth=1.5*d; for(let tk=-2;tk<=2;tk++){ const px=B[0]+x*tk*9*d,py=B[1]+y*tk*9*d; c.beginPath(); c.moveTo(px-y*4*d,py+x*4*d); c.lineTo(px+y*4*d,py-x*4*d); c.stroke(); } c.restore(); }
  c.strokeStyle='#fff4ec'; c.lineWidth=1.8*d;
  if(HD.n.slide){ dot(slide,7.5,'nslide',1); c.beginPath(); c.arc(slide[0],slide[1],2.8*d,0,7); for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){ c.moveTo(slide[0]+a*2.8*d,slide[1]+b*2.8*d); c.lineTo(slide[0]+a*4.8*d,slide[1]+b*4.8*d); } c.stroke(); }
  if(HD.n.at){ dot(B,9,'needle',1); c.beginPath(); for(const e of[1,-1]){ const X=B[0]+x*4.8*e*d,Y=B[1]+y*4.8*e*d; c.moveTo(B[0],B[1]); c.lineTo(X,Y); c.moveTo(X-(x*2.6*e-y*2.4)*d,Y-(y*2.6*e+x*2.4)*d); c.lineTo(X,Y); c.lineTo(X-(x*2.6*e+y*2.4)*d,Y-(y*2.6*e-x*2.4)*d); } c.stroke(); }
  if(HD.n.aim){ dot(A,hot('naim')?10:8.5,'naim',1); c.beginPath(); c.arc(A[0],A[1],4.2*d,-2.4,-.7); c.arc(A[0],A[1],4.2*d,.7,2.4); c.stroke(); c.fillStyle='#fff4ec'; c.beginPath(); c.arc(A[0],A[1],1.6*d,0,7); c.fill(); } }
 // 1-tap inline grip callout overlay (for touch & novice discovery)
 if(MAP.helpLabels){ const tag=(pt,txt,col='#e0f5ff',oy=-18)=>{ if(!pt) return; c.save(); c.font=`600 ${11*d}px Barlow,sans-serif`; const tw=c.measureText(txt).width+10*d,tx=clamp(pt[0]-tw/2,6*d,w-tw-6*d),ty=clamp(pt[1]+oy*d,28*d,h-26*d);
   c.fillStyle='rgba(5,15,22,0.92)'; c.beginPath(); c.roundRect(tx,ty-9*d,tw,18*d,4*d); c.fill(); c.strokeStyle=col; c.lineWidth=1*d; c.stroke();
   c.fillStyle=col; c.textAlign='center'; c.textBaseline='middle'; c.fillText(txt,tx+tw/2,ty); c.restore(); };
   tag(T,'Fan / rock','#7dd3fc',-20); tag(tq,'Turn','#7dd3fc',18); tag(pw,'Press','#7dd3fc',-19);
   if(HD.n?.aim) tag(HD.n.aim,'Aim needle','#ffb082',-20);
   if(HD.n?.at) tag(HD.n.at,'Advance','#ffb082',19);
   if(HD.n?.slide) tag(HD.n.slide,'Entry','#ffb082',-18);
   c.save(); c.font=`500 ${10.5*d}px Barlow,sans-serif`; const ht='Slide middle · Drag background to orbit · Hold for menu',hw=c.measureText(ht).width+14*d;
   c.fillStyle='rgba(5,15,22,0.88)'; c.beginPath(); c.roundRect((w-hw)/2,h-24*d,hw,18*d,9*d); c.fill(); c.fillStyle='#bdd7e4'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(ht,w/2,h-15*d); c.restore(); } }
const P0=(g,t)=>add(g.foot,g.up,t);
/* part of the probe under a canvas point */
function hit(px,py,slop){ if(!HD) return null; const near=(q,r)=>Math.hypot(px-q[0],py-q[1])<r*HD.d+slop,x=px-HD.F[0],y=py-HD.F[1],t=x*HD.dx+y*HD.dy,o=Math.abs(-x*HD.dy+y*HD.dx); if(near(HD.tq,10)) return'turn'; const N=HD.n; if(N){ const o=[['naim',N.aim,12],['needle',N.at,11],['nslide',N.slide,10]].filter(q=>q[1]&&near(q[1],q[2])).sort((a,b)=>Math.hypot(px-a[1][0],py-a[1][1])-Math.hypot(px-b[1][0],py-b[1][1])); if(o.length) return o[0][0]; } if(near(HD.pw,10)) return'press'; if(near(HD.T,12)) return'tail'; if(N){ const seg=(A,B)=>{ const a=B[0]-A[0],b=B[1]-A[1],t=clamp(((px-A[0])*a+(py-A[1])*b)/(a*a+b*b||1),0,1); return[Math.hypot(px-A[0]-a*t,py-A[1]-b*t),t]; },[q,u]=seg(N.H,N.end),[f]=seg(N.E,N.H); if(q<N.W+slop*.5) return u>.6?'naim':'needle'; if(N.free&&f<5*HD.d+slop*.5) return'nslide'; } if(t>-HD.w*.7&&t<HD.L*1.12&&o<HD.w*.8+slop) return t>HD.L*.6?'tail':'body'; return null; }
/* how far the pointer has just moved, plus a share of the distance still to make up: the most a held part may move in one step */
let PT=null; const reach=(x,y,left)=>{ const m=PT?Math.hypot(x-PT[0],y-PT[1])+.12*left:left; PT=[x,y]; return m; };
/* move the probe so its foot lands on a canvas point: small damped steps over the curved skin, each kept only if it gets closer, so the probe settles and never hunts */
const glideOn=(s,x,y)=>proj0([x,y,at(s,s.G||(s.G=blur(s.H,s.n,s.small?10:6)),x,y)]); // the drag follows a softened skin, so folds and edges do not throw it; the probe itself still rides the real one
function slide(sim,px,py){ const s=cur.s,p=sim.pose,r=sim.sc.range,f=(x,y)=>{ const q=glideOn(s,x,y); return[q[0]-px,q[1]-py]; },n=q=>Math.hypot(...q); let x=p.x,y=p.y,e=f(x,y),lam=.02; const h=.3,cm=Math.hypot(...V3.sub(eye,[x,y,0]).map(v=>v/(cur.F*cv.height/2))),k=1/(cm*cm);
 for(let i=0;i<12&&n(e)>.05;i++){ const a=f(x+h,y),b=f(x-h,y),c=f(x,y+h),d=f(x,y-h),A=[(a[0]-b[0])/2/h,(a[1]-b[1])/2/h],B=[(c[0]-d[0])/2/h,(c[1]-d[1])/2/h],aa=A[0]*A[0]+A[1]*A[1]+lam*k,bb=B[0]*B[0]+B[1]*B[1]+lam*k,ab=A[0]*B[0]+A[1]*B[1],D=aa*bb-ab*ab,g=A[0]*e[0]+A[1]*e[1],j=B[0]*e[0]+B[1]*e[1]; let u=-(bb*g-ab*j)/D,v=-(aa*j-ab*g)/D; const l=Math.hypot(u,v); if(l>1.5){ u*=1.5/l; v*=1.5/l; }
  const X=clamp(x+u,r[0],r[1]),Y=clamp(y+v,r[2],r[3]),E=f(X,Y); if(n(E)<n(e)-1e-4){ x=X; y=Y; e=E; lam=Math.max(.02,lam*.3); } else lam=lam*6+.02; } const w=x-p.x,z=y-p.y,far=Math.hypot(w,z),top=2.2*reach(px,py,n(f(p.x,p.y)))*cm+.002,j=far>top?top/far:1; return[p.x+w*j,p.y+z*j]; } /* where the skin is seen edge on, a small pointer step cannot throw the probe */
/* where a canvas point sits on the turning ring, in degrees round the probe */
function spin(px,py){ const g=cur.next,tz=2.4*(g.s.small?.72:1),c=add(g.foot,g.up,tz),x=(px/cv.width*2-1)*cur.asp/cur.F,y=(1-py/cv.height*2)/cur.F,d=add(add(cur.f,cur.r,x),cur.u,y),p=add(eye,d,(c[2]-eye[2])/Math.min(d[2],-.05)); return Math.atan2(p[1]-c[1],p[0]-c[0])/RAD; }
/* direction from the skin point c to a held spot st away from it, when that spot follows the pointer; up is where it points now */
function lever(px,py,c,up,st){ const x=(px/cv.width*2-1)*cur.asp/cur.F,y=(1-py/cv.height*2)/cur.F,d=nor(add(add(cur.f,cur.r,x),cur.u,y)),e=V3.sub(eye,c),b=V3.dot(e,d),q=b*b-V3.dot(e,e)+st*st;
 if(q<=0) return nor(add(e,d,-b)); const r=Math.sqrt(q),A=nor(add(e,d,-b-r)),B=nor(add(e,d,-b+r)); return V3.dot(A,up)>=V3.dot(B,up)?A:B; }
/* near the edge of its reach a small pointer step would swing the lever wildly, so the turn is kept in step with the pointer */
function calmTurn(px,py,c,up,st,to){ const q=proj0(add(c,up,st)),far=Math.hypot(...V3.sub(add(c,up,st),eye)),top=2.2*reach(px,py,Math.hypot(q[0]-px,q[1]-py))*far/(cur.F*cv.height/2)/st+.002,a=Math.acos(clamp(V3.dot(up,to),-1,1)); if(a<=top) return to; const s=S(a)||1; return nor(up.map((v,i)=>(v*S(a-top)+to[i]*S(top))/s)); }
/* both answers are in scene axes, pointing out of the skin */
const lean=(sim,x,y,st)=>{ const g=cur.next; return back(g.s,sim.pose.x,sim.pose.y,g.key)(calmTurn(x,y,g.foot,g.up,st,lever(x,y,g.foot,g.up,st))); };
const swing=(sim,x,y,st)=>{ const g=cur.next,N=cur.N,n=sim.needle; return back(g.s,n.entry[0],n.entry[1],g.key)(calmTurn(x,y,N.e,V3.mul(N.d,-1),st,lever(x,y,N.e,V3.mul(N.d,-1),st))); };
/* undo turn(): a direction in the patient frame to the scene */
function back(s,x,y,key){ const n=normal(s,x,y,s.small?.5:1.1),z=SCENES[key].skin,h=.05,m=nor([(z(x+h,y)-z(x-h,y))/(2*h),(z(x,y+h)-z(x,y-h))/(2*h),1]),a=cross(n,m),c=V3.dot(m,n); return v=>{ const q=cross(a,v),d=V3.dot(a,v)/(1+c),w=[v[0]*c+q[0]+a[0]*d,v[1]*c+q[1]+a[1]*d,v[2]*c+q[2]+a[2]*d]; return[w[0],w[1],-w[2]]; }; }
/* ---------- where on the body ---------- */
/* landmarks shown in each scene with the gown off, and the plain name of the site */
const NEAR={ij:['windpipe','scm','clavR','notch','jaw'],subclav:['clavR','notch'],femoral:['asisR','tubR','groinR'],radial:['styloid'],axillary:['nippleR','clavR'],piv:['elbow'],knee:['fibR','medR'],aorta:['xiphoid','navel','marginR','marginL'],lung:['clavR','notch','nippleR','xiphoid','marginR'],heart:['clavL','notch','nippleL','xiphoid','marginL'],ruq:['nippleR','marginR','rib10R','asisR'],luq:['nippleL','marginL','rib10L','asisL'],pelvis:['navel','pubis','asisR','asisL']},FAR=['notch','clavR','nippleR','xiphoid','marginR','navel','asisR','pubis','groinR','elbow','styloid'],BACK=['scapR','medR','fibR','heelR'];
const SITE={ij:'Right side of the neck',subclav:'Below the right collarbone',femoral:'Right groin',radial:'Right wrist',axillary:'Right inner upper arm',piv:'Right forearm',knee:'Back of the right knee',aorta:'Upper abdomen',lung:'Right front of the chest',heart:'Front of the chest',ruq:'Right flank',luq:'Left flank',pelvis:'Lower abdomen'};
const MARKED=/^(Clavicle|Sternum|Windpipe|Inguinal ligament|Navel|Pubic bone|Xiphoid)/; /* hand-placed names that the mapped landmarks replace */
/* a landmark in the scene, moved with the arm when the arm is held out */
function markAt(s,m){ let p=m.p.slice(),n=m.n; if(['styloid','elbow'].includes(m.id)&&(s.side||s.arm)){ const A=s.arm||[138,0]; p=swingArm(p,A); n=swingArm(n,A,0); } return{t:m.name,p:add(toS(s,p),dirS(s,n),.1),n:dirS(s,n)}; }
function landmarks(c,s,sim,proj,placed,w,h,d,foot,on,corner){ const key=s.key,face=m=>{ const v=V3.sub(eye,m.p); return V3.dot(v,m.n)>.12*Math.hypot(...v); },dot=(q,r=2.8)=>{ c.beginPath(); c.arc(q[0],q[1],r*d,0,7); c.fillStyle='#e0f5ff'; c.fill(); c.lineWidth=1.6*d; c.strokeStyle='#0b1c26'; c.stroke(); },say=(t,x,y)=>{ c.lineWidth=3.5*d; c.strokeStyle='#0b1c26cc'; c.strokeText(t,x,y); c.fillStyle='#e0f5ff'; c.fillText(t,x,y); };
 c.save(); c.textBaseline='alphabetic';
 if(!wv){ if(on) for(const id of NEAR[key]){ const m=markAt(s,MARKS.find(q=>q.id===id)),q=proj(m.p),b=6*d; if(!face(m)||q[0]<b||q[0]>w-b||q[1]<b||q[1]>h-b-foot*d) continue; const l=c.measureText(m.t).width/2+5*d,clear=(x,y)=>x>l&&x<w-l&&y>14*d&&y<h-(6+foot)*d&&!(y-12*d<corner[1]*d&&x-l<corner[0]*d)&&!placed.some(b=>Math.abs(b[0]-x)<b[2]+l&&Math.abs(b[1]-y)<15*d); const at2=[[0,-8],[0,18],[1,4],[-1,4],[.6,-14],[-.6,-14],[.6,24],[-.6,24],[0,-24],[0,34]].map(([i,j])=>[q[0]+i*(l+6*d),q[1]+j*d]).find(a=>clear(...a)); if(!at2||placed.some(b=>Math.hypot(b[0]-q[0],b[1]-4*d-q[1])<9*d)) continue; dot(q); say(m.t,...at2); placed.push([at2[0],at2[1],l],[q[0],q[1]+4*d,5*d]); } c.restore(); return; }
 /* whole body: names in the margins with a line to each point, so nothing covers the patient */
 if(wv<.97){ c.restore(); return; } const P=sim.pose,F=proj([P.x,P.y,at(s,s.H,P.x,P.y)+.2]); c.strokeStyle='#0b1c26'; c.lineWidth=5*d; c.beginPath(); c.arc(F[0],F[1],11*d,0,7); c.stroke(); c.strokeStyle='#38bdf8'; c.lineWidth=2.6*d; c.stroke();
 c.font=`600 ${11.5*d}px Barlow,sans-serif`; const L=[],rows=(list,side)=>{ list.sort((a,b)=>a.q[1]-b.q[1]); const top=(side<0?16:corner[2]||16)*d,step=15*d,y=list.map(a=>Math.max(top,a.q[1])); for(let i=1;i<y.length;i++) y[i]=Math.max(y[i],y[i-1]+step); const over=y.length?y[y.length-1]-(h-(30+foot)*d):0; if(over>0){ y[y.length-1]-=over; for(let i=y.length-2;i>=0;i--) y[i]=Math.min(y[i],y[i+1]-step); } list.forEach((a,i)=>{ const x=side<0?8*d:w-8*d,e=x-side*(c.measureText(a.t).width+5*d); c.strokeStyle=a.site?'#38bdf8':'rgba(224,245,255,.6)'; c.lineWidth=1.1*d; c.beginPath(); c.moveTo(e,y[i]-4*d); c.lineTo(a.q[0]+(a.site?side*12*d:0),a.q[1]); c.stroke(); if(!a.site) dot(a.q,2.2); c.textAlign=side<0?'left':'right'; say(a.t,x,y[i]); }); };
 if(on) for(const id of s.prone?BACK:FAR){ const m=markAt(s,MARKS.find(q=>q.id===id)); if(face(m)) L.push({t:m.t,q:proj(m.p)}); } L.push({t:SITE[key],q:F,site:1}); c.textAlign='left'; say(s.prone?'Patient’s left':'Patient’s right',8*d,h-(10+foot)*d); c.textAlign='right'; say(s.prone?'Patient’s right':'Patient’s left',w-8*d,h-(10+foot)*d); const mid=proj(toS(s,[0,5,95]))[0]; rows(L.filter(a=>a.site?a.q[0]<mid-4*d:a.q[0]<mid-6*d),-1); rows(L.filter(a=>a.site?a.q[0]>=mid-4*d:a.q[0]>=mid-6*d),1);
 c.restore(); }
/* small outline of the patient with a dot at the probe */
const OUT={};
function outline(s){ const k=s.arm?'arm':s.side?'side':s.prone?'prone':'flat'; if(OUT[k]) return OUT[k]; const o=document.createElement('canvas'),z=4; o.width=64*z; o.height=104*z; const g=o.getContext('2d'),{v,i}=decode(); g.fillStyle='#8fb9cd'; g.strokeStyle='#8fb9cd'; g.lineWidth=1; g.beginPath(); const X=[],Y=[]; for(let n=0;n<v.length;n+=3){ const p=[v[n],v[n+1],v[n+2]]; if((s.arm||s.side)&&n<armB*3) lift(p,n/3,s); const q=spotOn(p,s); X.push(q[0]*z); Y.push(q[1]*z); } for(let t=0;t<i.length;t+=3){ g.moveTo(X[i[t]],Y[i[t]]); g.lineTo(X[i[t+1]],Y[i[t+1]]); g.lineTo(X[i[t+2]],Y[i[t+2]]); g.closePath(); } g.fill('nonzero'); g.stroke(); return OUT[k]=o; }
const spotOn=(p,s)=>{ const k=s.arm||s.side?.37:.42; return[(s.arm?38:32)-p[0]*(s.prone?-k:k),92-p[2]*k]; }; /* seen from the front, so the patient's right is on the left; face down it is on the right */
let locSig='';
function locate(c2,sim){ const s=SC[sim.key]; if(dead||!s?.f||!s.ready) return null; const p=sim.pose,d=Math.min(3,devicePixelRatio||1),q=spotOn(toBody(s,[p.x,p.y,at(s,s.H,p.x,p.y)]),s),g=[sim.key,d,q.map(v=>v.toFixed(1))].join(); if(g===locSig&&c2.width===64*d) return SITE[sim.key]; locSig=g; c2.width=64*d; c2.height=104*d; const c=c2.getContext('2d'); c.scale(d,d); c.drawImage(outline(s),0,0,64,104); c.font='600 9px Barlow,sans-serif'; c.fillStyle='#d6eaf4'; c.textAlign='center'; c.fillText('Head',32,9); c.fillText('Feet',32,101); c.fillText(s.prone?'L':'R',7,64); c.fillText(s.prone?'R':'L',57,64); c.beginPath(); c.arc(...q,4.2,0,7); c.fillStyle='#38bdf8'; c.fill(); c.lineWidth=1.8; c.strokeStyle='#04121a'; c.stroke(); return SITE[sim.key]; }
const mod3=(sim,n,s)=>Math.max(.35,(s.small?4.2:7)-n.len);

return{
 low:0, /* the resolution step the last picture was drawn at */ used:0, ok:()=>!dead, get az(){return azT}, get cam(){return camPreset}, get fill(){return cur?.fill||0},
 set gown(v){gown=!!v}, get gown(){return gown}, get whole(){return wvT===1}, get moving(){return wv!==wvT}, canBare:key=>!dead&&!!SC[key]?.f, prone:key=>!!SC[key]?.prone, locate,
 reset(a,e,key){ wv=wvT=0; wa=0; we=70; const c=SC[key]?.cam||[0,52]; az=azT=a??c[0]; el=elT=e??c[1]; anc=null; camPreset='front'; },
 view(){ const o=SC[key0]?.see||[[0,52],[-58,42],[58,42],[0,86]],i=(o.findIndex(q=>q[0]===azT&&q[1]===elT)+1)%o.length; [azT,elT]=o[i]; camPreset=null; },
 preset(name,key=key0){ const s=SC[key]; if(!s) return; if(name==='whole'){ if(!s.f) return; if(wvT){ wvT=0; camPreset=wasCam; } else { wasCam=camPreset; wvT=1; wa=0; we=70; camPreset='whole'; } return; } wvT=0; camPreset=name; if(name==='side'){ [azT,elT]=s.side?(s.see?.[2]||[-62,104]):key==='ij'?[-74,28]:[74,28]; } else if(name==='top'){ [azT,elT]=s.side?(s.see?.[1]||[-90,88]):[0,86]; } else { const c=s.cam||(key==='ij'?[-34,44]:['femoral','radial','axillary'].includes(key)?[34,44]:[0,52]); [azT,elT]=c; } },
 /* returns false when 3D is not available, so the flat map is drawn instead */
 paint(c2,sim,xray,needle){ if(dead) return false; try{ if(!gl) init(); const c=c2.getContext('2d'),w=c2.width,h=c2.height; this.used=this.low; if(cv.width!==w>>this.low||cv.height!==h>>this.low){cv.width=w>>this.low;cv.height=h>>this.low;sig=''}
  const calm=!!MAP.calm?.matches;
  if(!hold&&cur?.next&&anc&&ancKey===sim.key){ const g=frameOf(sim).mid; still=Math.hypot(...V3.sub(g,anc))<.03; }
  if(calm){ az=azT; el=elT; } else { az+=(azT-az)*.25; el+=(elT-el)*.25; if(Math.abs(azT-az)<.2) az=azT; if(Math.abs(elT-el)<.2) el=elT; }
  wv=calm||Math.abs(wvT-wv)<.004?wvT:wv+(wvT-wv)*.14;
  const dt=Math.min(.12,(performance.now()-(last||0))/1000); last=performance.now(); if(key0!==sim.key){ key0=sim.key; fill=0; } if(sim.tipIn){ art=sim.tipIn.art; fill=calm?1:Math.min(1,fill+dt*(art?1.1*sim.ph.pulse()+.12:.42)); } else if(!needle||needle.len<.05) fill=calm?0:Math.max(0,fill-dt*2.5);
  const body=SC[sim.key].body&&!calm&&MAP.fast,br=body?Math.round(.42*sim.ph.breath()*40)/40:0; cur={...(cur||{}),fill,art,br};
  const p=sim.pose,g=[sim.key,sim.probeType,sim.m.steer||0,sim.head?1:0,sim.headTurn?1:0,br,Math.round(fill*50),sim.wire&&sim.wireT<1?sim.wireT:1,p.x,p.y,p.rot,p.tilt,p.rock,still||hold?0:sim.frames,sim.press,sim.depth,xray,az,el,gown,wv,wa,we,needle&&[needle.entry,needle.dir,needle.len],!!sim.wire,sim.tipIn&&sim.tipIn.art,xray&&sim.frames>>2].join();
  if(g!==sig){ render(sim,xray,needle); sig=g; if(gl.isContextLost()){dead=true;return false} }
  c.setTransform(1,0,0,1,0,0); c.drawImage(cv,0,0,w,h); const low=2**this.low,proj=p=>proj0(p).map(q=>q*low); const s=cur.s,d=devicePixelRatio||1,key=sim.key;
  /* Pre-puncture angle & beam intersection trajectory preview in Cutaway study mode */
  if(xray&&!wv&&needle&&needle.len<.05&&cur.N&&sim.basis&&!sim.wire){
    const b=sim.basis,N3=cur.N,e0=V3.dot(V3.sub(needle.entry,b.o),b.e),de=V3.dot(needle.dir,b.e),tCross=Math.abs(de)>1e-4?-e0/de:-1;
    if(tCross>0&&tCross<6){ const p0=proj(N3.e),p1=proj(add(N3.e,N3.d,tCross)); c.save(); c.setLineDash([4*d,4*d]); c.strokeStyle='rgba(255,156,105,0.78)'; c.lineWidth=1.6*d; c.beginPath(); c.moveTo(...p0); c.lineTo(...p1); c.stroke(); c.setLineDash([]); c.strokeStyle='#ff8447'; c.lineWidth=2*d; c.beginPath(); c.arc(p1[0],p1[1],5.5*d,0,7); c.stroke(); c.restore(); }
  }
  const foot=innerWidth>1180?40:0; // the camera buttons lie over the bottom edge on wide screens
  /* Cutaway needle shaft-vs-tip beam crossing callout (docked cleanly at bottom-left with leader lines) */
  if(xray&&!wv&&needle&&needle.len>.05&&cur.N&&sim.basis){
    const b=sim.basis,N3=cur.N,e0=V3.dot(V3.sub(needle.entry,b.o),b.e),de=V3.dot(needle.dir,b.e),tCross=Math.abs(de)>1e-4?-e0/de:-1;
    const tipP=proj(add(N3.e,N3.d,needle.len)),inSeg=tCross>=0&&tCross<=needle.len,past=inSeg?needle.len-tCross:0;
    const dock=(pt,txt,col,row)=>{ c.save(); c.font=`600 ${11*d}px Barlow,sans-serif`; const tw=c.measureText(txt).width,px=10*d,py=h-(14+foot+row*22)*d;
      c.strokeStyle=col; c.globalAlpha=.72; c.lineWidth=1.2*d; c.beginPath(); c.moveTo(px+tw+8*d,py); c.lineTo(pt[0],pt[1]); c.stroke(); c.globalAlpha=1;
      c.fillStyle='rgba(6,16,23,0.92)'; c.beginPath(); c.roundRect(px-2*d,py-9.5*d,tw+12*d,19*d,4*d); c.fill(); c.strokeStyle=col; c.lineWidth=1.1*d; c.stroke();
      c.fillStyle=col; c.textAlign='left'; c.textBaseline='middle'; c.fillText(txt,px+4*d,py); c.restore(); };
    if(inSeg&&past>.16){
      const crP=proj(add(N3.e,N3.d,tCross));
      c.save(); c.setLineDash([4*d,3*d]); c.strokeStyle='#ff8447'; c.lineWidth=1.8*d; c.beginPath(); c.moveTo(...crP); c.lineTo(...tipP); c.stroke(); c.setLineDash([]);
      c.strokeStyle='#38bdf8'; c.lineWidth=2.2*d; c.beginPath(); c.arc(crP[0],crP[1],6.5*d,0,7); c.stroke();
      c.strokeStyle='#ff5b4d'; c.fillStyle='rgba(255,91,77,0.32)'; c.beginPath(); c.arc(tipP[0],tipP[1],5.5*d,0,7); c.fill(); c.stroke(); c.restore();
      dock(crP,'Shaft in view','#38bdf8',1); dock(tipP,`Tip ${Math.round(past*10)} mm deeper`,'#ff9d8f',0);
    } else if(inSeg){
      c.save(); c.strokeStyle='#6ee7b7'; c.fillStyle='rgba(110,231,183,0.28)'; c.lineWidth=2.2*d; c.beginPath(); c.arc(tipP[0],tipP[1],6.5*d,0,7); c.fill(); c.stroke(); c.restore();
      dock(tipP,'Tip in view','#6ee7b7',0);
    } else {
      c.save(); c.setLineDash([3*d,3*d]); c.strokeStyle='#ffd24d'; c.lineWidth=1.8*d; c.beginPath(); c.arc(tipP[0],tipP[1],5.5*d,0,7); c.stroke(); c.restore();
      dock(tipP,'Tip not in the beam','#ffd24d',0);
    }
  }
  c.font=`600 ${12.5*d}px Barlow,sans-serif`; c.textAlign='center'; c.lineJoin='round';
  const placed=MAP.grips&&HD&&!wv?[HD.tq,HD.pw,HD.T,HD.n?.at,HD.n?.aim,HD.n?.slide].filter(Boolean).map(q=>[q[0],q[1]+4*d,9*d]):[]; const bareNow=!gown&&!!s.f,corner=MAP.corner?.()||[0,0]; const marks=()=>s.f&&landmarks(c,s,sim,proj,placed,w,h,d,foot,bareNow&&MAP.landmarks?.()!==false,corner); if(!wv) marks(); if(!wv) for(const[x,y,t]of MAP.labels[key]){ if(bareNow&&MARKED.test(t)) continue; const q=proj([x,y,at(s,s.H,x,y)+.1]),m=c.measureText(t).width/2+6; const Y0=clamp(q[1],18*d,h-(8+foot)*d),X=clamp(q[0],m+(Y0<corner[1]*d?corner[0]*d:0),w-m),hitL=y=>placed.some(b=>Math.abs(b[0]-X)<b[2]+m&&Math.abs(b[1]-y)<15*d); const id=key+t,L=LB[id]||(LB[id]={o:null,s:0}); if(L.o==null||!hold){ for(const o of[...(L.o==null?[]:[L.o]),0,-1,1,-1.6,1.6,-2.2,2.2,-2.8,2.8,-3.5,3.5]) if(!hitL(Y0+o*15.5*d)&&Y0+o*15.5*d>14*d&&Y0+o*15.5*d<h-(4+foot)*d){ if(L.o==null) L.s=o; L.o=o; break; } L.o??=0; L.s=calm?L.o:L.s+(L.o-L.s)*.2; } const Y=Y0+L.s*15.5*d; placed.push([X,Y,m]); c.lineWidth=3.5*d; c.strokeStyle='#0b1c26cc'; c.strokeText(t,X,Y); c.fillStyle='#fff'; c.fillText(t,X,Y); }
  if(wv) marks(); else if(xray) muscleNames(c,s,sim,proj,placed,w,h,d,foot,bareNow,corner);
  MAP.hm=SCENES[key].marker==='right'?-1:1; MAP.hr=1; MAP.s=1; if(MAP.grips&&!wv) grips(c,sim,d,proj); else HD=null;
  return true; }catch(e){ console.warn('3D view off:',e); dead=true; return false; } },
 /* canvas position of a point on the skin */ spot:(x,y)=>proj0([x,y,at(cur.s,cur.s.H,x,y)+.08]).map(q=>q*2**P3.used),
 pick:(x,y)=>pick(x/2**P3.used,y/2**P3.used),
 /* the pleura and the vena cava now drawn, as points in scene coordinates */ get lungs(){ return (cur?.s?.lungs||[]).flatMap(o=>o.pts); }, get cava(){ return cur?.s?.cv?.pts||[]; },
 /* the muscles now drawn, with points on each surface in scene coordinates */ get muscles(){ return (cur?.s?.mus||[]).map(o=>({name:o.name,pts:o.pts,named:o.pin>=0})); },
 hit, foot:sim=>glideOn(cur.s,sim.pose.x,sim.pose.y).map(q=>q*2**P3.used), slide:(sim,x,y)=>slide(sim,x/2**P3.used,y/2**P3.used), spin:(x,y)=>spin(x/2**P3.used,y/2**P3.used), lean:(sim,x,y)=>lean(sim,x/2**P3.used,y/2**P3.used,HD.st), swing:(sim,x,y)=>swing(sim,x/2**P3.used,y/2**P3.used,HD.n.st), hold(v){hold=v;PT=null}, get grip(){return HD}, orbit(dx,dy){ if(wvT){ wa=((wa+dx+180)%360+360)%360-180; we=clamp(we+dy,15,89); return; } camPreset=null; azT=((azT+dx+180)%360+360)%360-180; if(Math.abs(azT-az)>180) az+=az<azT?360:-360; elT=SC[key0]?.cam?clamp(elT+dy,62,150):clamp(elT+dy,24,87); az=azT; el=elT; } };
})();
