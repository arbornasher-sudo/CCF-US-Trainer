/* GLSL for the ultrasound engine.
   Everything is computed in "beam space": one texture column per scan line, one row per depth sample.
   Units are centimetres. World axes: x and y lie on the skin, z points into the body. */
const GLSL = {};

GLSL.quad = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;

GLSL.common = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec3 pPos,pLat,pAx,pEl;      // probe position and axes
uniform vec4 pGeo;                   // x: 0 linear 1 sector, y: half width (cm) or half angle, z: radius
uniform float depth,time,press,freq;
uniform vec2 res;                    // beam texture size
uniform vec3 fatL;                  // extra fat under the skin: thickness, start, height of the stretched slice
uniform float P[32];                 // scene parameters
const int MV=9;
uniform int nV; uniform vec4 vA[MV],vD[MV],vB[MV],vK[MV];
uniform vec4 tent; uniform vec3 tentDir;
uniform vec3 jA,jB,jD; uniform float puls; // needle shaft, how far it is dragging the tissue, and the arterial beat

float amp,att,spec,tid; vec3 vel,mat,raw; int hard;

uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 h3(vec3 c){ return vec3(pcg(uvec3(ivec3(c)+20000)))/4294967295.; }
float vn(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f);
  vec4 a=vec4(h3(i).x,h3(i+vec3(1,0,0)).x,h3(i+vec3(0,1,0)).x,h3(i+vec3(1,1,0)).x);
  vec4 b=vec4(h3(i+vec3(0,0,1)).x,h3(i+vec3(1,0,1)).x,h3(i+vec3(0,1,1)).x,h3(i+vec3(1,1,1)).x);
  a=mix(a,b,f.z); a.xy=mix(a.xz,a.yw,f.x); return mix(a.x,a.y,f.y); }
float ln(float d,float w){ d/=w; return exp(-d*d); }
float ell(vec3 p,vec3 r){ float a=length(p/r),b=length(p/(r*r)); return a<1e-4?-min(r.x,min(r.y,r.z)):a*(a-1.)/b; }
float ell2(vec2 p,vec2 r){ float a=length(p/r),b=length(p/(r*r)); return a<1e-4?-min(r.x,r.y):a*(a-1.)/b; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
void ray(float u,out vec3 o,out vec3 d){
  float s=u*2.-1.;
  if(pGeo.x<.5){ o=pPos+pLat*s*pGeo.y; d=normalize(pAx+pLat*pGeo.w); }
  else { float t=s*pGeo.y; d=pAx*cos(t)+pLat*sin(t); o=pPos+pLat*sin(t)*pGeo.z+pAx*(cos(t)-1.)*pGeo.z; }
}
void set(float a,float t,float id){ amp=a; att=t; tid=id; }
/* tissue textures */
void fat(vec3 p){ float n=vn(p*vec3(1.1,1.1,5.5)+vec3(0,0,2.*vn(p*.8))); float s=ln(abs(n-.5),.05)*smoothstep(.22,.58,vn(p*vec3(2.,2.,3.)+9.)); set(.05+.075*vn(p*3.)+.19*s,.55,2.); spec=.43*s; }
void muscle(vec3 p,vec3 f){ // f: fibre direction, streaks run along it
  vec3 a=normalize(cross(f,vec3(.13,.2,1.))),b=cross(f,a);
  vec3 q=vec3(dot(p,f)*.6,dot(p,a)*7.,dot(p,b)*13.);
  // Narrow septa follow the mapped fascicles through a change of scan plane.
  float n=vn(q),m=vn(q*vec3(1.4,1.8,1.7)+7.);
  float s=ln(n-.54,.065)*smoothstep(.26,.7,m)+.38*smoothstep(.68,.89,m);
  set(.065+.26*s+.065*vn(p*2.),.62,3.); spec=.42*s; }
void fascia(float d,float w,float g,float bz){ w*=.65; float l=ln(d,w); amp=mix(amp,.5,l*.6*g); spec+=.8*g*l*bz*(.35+1.1*vn(vec3(mat.xy*1.7,3.))); if(l>.5) tid=4.; }
void nerve(vec2 q,vec2 r,vec3 p,float along){ float d=ell2(q,r); if(d<.05){ float n=vn(vec3(q*vec2(17.,17.),along*.5)); 
   set(d>-.03?.6:mix(.1,.55,smoothstep(.35,.7,n)),.6,8.); spec*=.2; } }
void tendon(vec2 q,vec2 r,vec3 bd,float along){ float d=ell2(q,r); if(d<.03){ float n=vn(vec3(q*vec2(26.,34.),along*.6)); float an=pow(abs(bd.z),14.);
   set(mix(.08,.2+.75*n*n,an),.75,9.); spec=.3*an*n; } }
/* vessels, shared with the CPU side */
float vesselWall; 
bool vessels(vec3 pw,vec3 bd){ vec3 p=raw;
  vesselWall=9.;
  vec3 tp=p; if(tent.w>0.){ vec3 e=p-tent.xyz; tp=p-tentDir*tent.w*exp(-dot(e,e)/.05); }
  int best=-1; float bd0=9.; vec3 bn=vec3(0); float bt=0.;
  for(int i=0;i<nV;i++){
    vec3 q=tp-vA[i].xyz,D=vD[i].xyz; float t=dot(q,D);
    vec3 S=normalize(cross(D,vec3(0,0,1)));
    q-=D*t; float s=dot(q,S)-vB[i].x*t*t, z=q.z-vB[i].y*t*t; vec2 r=max(vB[i].zw,vec2(.012)); if(vK[i].x<.5) z+=.15*r.x*(min(s*s/(r.x*r.x),2.)-.35);
    float d=ell2(vec2(s,z),r); d=max(d,max(vA[i].w-t,t-vD[i].w));
    if(d<bd0){ bd0=d; best=i; vec2 g=normalize(vec2(s,z)/(r*r)+1e-5); bn=S*g.x+vec3(0,0,1)*g.y; bt=t; }
  }
  if(best<0) return false;
  vec4 K=vK[best]; bool art=K.x>.5; float w=art?clamp(vB[best].z*.2,.022,.09):.022;
  if(bd0>w){ vesselWall=bd0-w; return false; }
  float nb=pow(abs(dot(bn,bd)),3.);
  if(bd0>0.){ // wall
    float inner=ln(bd0,w*.28),outer=ln(bd0-w,w*.45);
    // Grazing rays return less of the wall. Keep the lumen boundary identical to vesselDist.
    set(art?.13+.3*outer:.16,.7+3.*(1.-smoothstep(.02,.3,abs(dot(bn,bd)))),K.w);
    spec=(art?.7*inner+.84*outer:.54)*(.03+.97*nb); mat=p; return true; }
  if(K.y>.5&&(bn.z*(vB[best].w+bd0)/vB[best].w+.75*vn(p*2.6)>-.12)){ float c1=vn(p*vec3(5.,3.,7.)); set(.035+.15*c1*c1,.5,39.); spec=0.; mat=p; vel=vec3(0); return true; }
  set(art?.006:.006+.011*smoothstep(.45,.85,vn((p+vD[best].xyz*time*-.6)*vec3(2.6))),.12,K.w); spec=0.; vel=vD[best].xyz*K.z*(1.-.7*pow(clamp(1.+bd0/vB[best].z,0.,1.),2.)); mat=p+vel*time*.05; hard=0; return true;
}
#ifdef ANATOMY
/* Labelled anatomy: aL holds one structure number per cube, aD the distance to the nearest edge (r), how much bone (g) and how much gas (b). */
uniform highp usampler3D aL; uniform highp sampler3D aD; uniform vec3 aO,aS; uniform vec4 aK[128]; uniform float tendY; // aK: fibre direction, kind
int aKind; float aDist; bool noGas=false; // noGas: a window where the lung is out of the way
void anatomy(vec3 p,vec3 bd){ vec3 c=(p-aO)/aS; vec3 D=texture(aD,c).xyz; aDist=D.x*.51; ivec3 n=textureSize(aL,0);
  vec3 j=h3(floor(p*90.)+7.)-.5; int L=int(texelFetch(aL,clamp(ivec3(floor(c*vec3(n)+j*.9)),ivec3(0),n-1),0).x); vec4 K=aK[L]; int k=int(K.w+.5); aKind=k; float d=aDist; float id=100.+float(L);
  if(D.y>.5){ hard=1; tid=k==4?id:5.; return; }
  if(D.z>.5&&noGas){ set(.1+.07*vn(p*2.),.6,2.); spec=0.; return; }
  if(D.z>.5&&!noGas){ hard=2; tid=k==5||k==9?id:10.; return; }
  if(k==0||k==4||k==9){ float deep=smoothstep(.5,1.6,p.z*7./aS.z); float lob=vn(p*vec3(1.7,1.3,3.)+5.),fi=vn(p*vec3(1.6,1.1,6.5)+vec3(0,0,3.*lob)); set(mix(amp,.085+.17*lob*lob+.07*fi,deep),.55,deep>.5?40.:2.); float s=ln(fi-.5,.042)*smoothstep(.28,.62,vn(p*vec3(2.1,1.6,2.6)+13.)); amp+=.36*s*deep; spec=spec*(1.-deep)+.4*s*deep; }
  else if(k==1){ bool tn=tendY>-50.&&p.y<tendY&&d<1.&&L!=20; if(tn){ vec3 a=normalize(cross(K.xyz,vec3(.13,.2,1.))); vec3 b=cross(K.xyz,a); float m=vn(vec3(dot(p,a)*30.,dot(p,b)*38.,dot(p,K.xyz)*.7)); float an=pow(abs(bd.z),10.); set(mix(.09,.16+.62*m*m,an),.7,id); spec=.25*an*m;
    if(L==3||L==16){ vec2 q=vec2(p.x,p.z)/vec2(.36,.23); q.x+=.5*mod(floor(q.y),2.); float e=length((fract(q)-.5)*vec2(1.,1.08)); float o=smoothstep(.4,.5,e); amp=mix(amp,.07,o); spec=spec*(1.-o)+.22*ln(e-.42,.045); } } else { muscle(p*(aS.z<4.5?2.2:1.),K.xyz); tid=id; float c2=vn(p*vec3(1.1,.4,1.1)+K.xyz*9.); amp*=.5+.42*c2; } }
  else if(k==2){ set(.42+.3*vn(p*vec3(9.,3.,16.)),.7,id); spec=.5; }
  else if(k==3||k==11){ set(.05+.05*vn(p*6.),.6,id); }
  else if(k==5){ set(.09,.6,id); }
  else if(k==6){ set(d<.12?.1+.1*vn(p*8.):.35+.3*vn(p*9.),.6,id); }
  else if(k==7||k==8){ spec=0.; set(.008,.12,id); vel=(p.z>0.?1.:0.)*K.xyz*(k==7?25.:8.)*.6; if(d<.03){ set(.3,.6,id); spec=.35; vel=vec3(0); } return; }
  else if(k==13){ mat=p; set(.16+.075*vn(p*3.),.5,id); spec=0.; }
  else if(k==10){ float c1=vn(p*vec3(3.,3.,3.)+11.); set(d<.22?.3+.12*vn(p*6.):.05+.42*c1*c1,.6,id); }
  else if(k==14){ set(.26+.12*vn(p*5.),.5,id); }
  else if(k==15){ mat=p; set(.06+.03*vn(p*4.),.45,id); spec=.6*ln(d-.03,.033); }
  else if(k==16){ mat=p; set(.03+.02*vn(p*4.),.45,id); spec=0.; }
  else if(k==17){ set(.4+.75*pow(vn(p*vec3(3.5,3.5,5.)),2.),.55,id); spec=.5*smoothstep(.55,.8,vn(p*4.+3.)); }
  else if(k==12){ spec=0.; set(.006,.1,id); return; }
  float w=k==3||k==5?.02:.016; float g=aS.z/float(n.z); float l=ln(max(d-.5*g,0.),w*(aS.z<4.5?.6:1.2))*(.35+.8*vn(p*vec3(1.6)+5.)); spec+=(k==0?.55:.8)*l; amp=mix(amp,.42,l*.55);
}
#endif
float skinTex(float d){ return ln(d-.03,.025)*.95+ln(d-.115,.022)*.32; }
void skinLayer(vec3 p,float d){ if(d<.16){ set(.25,.7,1.); spec=skinTex(d); } }
`;

/* ---------- Scenes ---------- */
GLSL.scene = {};

GLSL.scene.phantom = `
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=32.;vel=vec3(0);mat=p;hard=0;
  set(.2,.5,32.);
  if(p.z<.12){ set(.6,.6,32.); spec=skinTex(p.z); }
  if(vessels(p,bd)) return;
  float c=length(p-vec3(4.2,1.,3.)); if(c<.75){ set(.004,.1,30.); return; } spec+=1.2*ln(c-.78,.03)*pow(abs(bd.z),2.);
  if(c<.83){ float graz=1.-smoothstep(.04,.34,abs(dot(normalize(p-vec3(4.2,1.,3.)),bd))); att+=2.1*graz; }
  vec3 m=p-vec3(-4.4,1.2,2.6); float n=ell(m,vec3(.8,.9,.55)); if(n<0.) set(.95+.3*vn(p*6.),.7,44.);
  float s=length(p-vec3(7.4,1.,2.4)); if(s<.35){ set(1.2,3.,31.); hard=1; return; }
  for(int i=0;i<6;i++){ vec2 q=vec2(p.x+7.6,p.z-1.-float(i)); spec+=5.*exp(-dot(q,q)/.0012); if(dot(q,q)<.004) tid=45.; }
}`;

GLSL.scene.ij = `
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=2.;vel=vec3(0);mat=p;hard=0; float z=p.z,bz=pow(abs(bd.z),3.);
  fat(p); anatomy(p,bd); if(hard>0) return;
  // thyroid, brachial plexus and vagus are not in the mapped data
  float th=max(ell(vec3(p.x+1.75,(p.y+.6)*.42,z-1.95),vec3(.72,1.2,.55)),-aDist-(aKind==0?9.:0.)); if(th<0.&&(aKind==0||aKind==6)){ set(.46+.09*vn(p*5.),.5,11.); spec=0.; } if(aKind==0) spec+=.9*ln(th,.025)*bz;
  if(aKind!=5&&aKind!=3) for(int i=0;i<3;i++){ vec2 c=vec2(2.35+.1*float(i),1.75+.34*float(i)); vec2 q=vec2(p.x,z)-c-vec2(.05,.0)*p.y; float d=length(q)-.13; if(d<.03) set(d>-.02?.75:.1,.5,8.); }
  { vec2 q=vec2(p.x+.16,z-2.02); nerve(q,vec2(.11,.09),p,p.y); }
  skinLayer(p,z);
  if(vessels(p,bd)) return;
  if(vesselWall<.09) amp+=.13*ln(vesselWall,.05)*bz;
  if(z>3.2+.12*(p.x-1.)*(p.x-1.)&&p.y>3.6&&p.x>-1.2){ hard=2; tid=10.; }
}`;

GLSL.scene.subclav = `
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=2.;vel=vec3(0);mat=p;hard=0; float z=p.z,bz=pow(abs(bd.z),3.);
  fat(p); anatomy(p,bd); if(hard>0) return;
  for(int i=0;i<3;i++){ float f=float(i); vec2 q=vec2(p.y-1.3-f*.24,z-2.4-f*.2)-vec2(p.x*.16,0.); nerve(q,vec2(.15,.13),p,p.x); }
  skinLayer(p,z);
  if(vessels(p,bd)) return;
}`;

GLSL.scene.femoral = `
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=2.;vel=vec3(0);mat=p;hard=0; float z=p.z,bz=pow(abs(bd.z),3.);
  fat(p); anatomy(p,bd); if(hard>0) return;
  float w=.08*sin(p.x*.8+p.y*.6); if(p.y<2.7&&p.x>-3.2&&p.x<2.6) fascia(z-1.25-w,.03,.8,bz);
  nerve(vec2(p.x+1.55-.05*p.y,z-2.2-.08*(p.x+1.5)),vec2(.42,.16),p,p.y);
  float ln0=ell(p-vec3(2.0,-.6,1.55),vec3(.55,.7,.3)); if(ln0<0.) set(ln0>-.16?.13:.8,.5,35.); spec+=ln(ln0,.02)*bz;
  if(p.y>2.7&&p.y<3.4) { float l=ln(z-1.45-.05*(p.x+2.)*.5,.09); amp=mix(amp,.95,l); spec+=1.5*l; if(l>.5)tid=47.; }
  skinLayer(p,z);
  if(vessels(p,bd)) return;
}`;

GLSL.scene.radial = `
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=2.;vel=vec3(0);mat=p;hard=0; float z=p.z,bz=pow(abs(bd.z),3.);
  fat(p*2.); anatomy(p,bd); if(hard>0) return;
  nerve(vec2(p.x-1.5,z-.55),vec2(.2,.1),p*1.5,p.y); tendon(vec2(p.x-.66-.02*p.y,z-.34),vec2(.21,.115),bd,p.y); if(tid==9.) tid=55.; spec+=.6*ln(ell2(vec2(p.x-.66-.02*p.y,z-.34),vec2(.22,.125)),.012)*bz;
  skinLayer(p*2.,z*2.);
  if(vessels(p,bd)) return;
}`;

GLSL.scene.axillary = `
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=2.;vel=vec3(0);mat=p;hard=0; float z=p.z,bz=pow(abs(bd.z),3.);
  fat(p); anatomy(p,bd); if(hard>0) return;
  nerve(vec2(p.x+.42,z-1.22),vec2(.2,.14),p,p.y); nerve(vec2(p.x-.42,z-1.86),vec2(.17,.13),p,p.y);
  nerve(vec2(p.x+.12,z-2.12),vec2(.27,.14),p,p.y); nerve(vec2(p.x+1.55,z-1.93),vec2(.17,.1),p,p.y);
  skinLayer(p,z);
  if(vessels(p,bd)) return;
}`;

/* Peripheral IV (forearm / antecubital superficial veins, brachial artery, median nerve, radius/ulna). */
GLSL.scene.piv = `
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=2.;vel=vec3(0);mat=p;hard=0; float z=p.z,bz=pow(abs(bd.z),3.);
  fat(p*1.6);
  float fz=.86+.12*sin(p.x*1.1+.4)+.04*sin(p.y*.5);
  if(z>fz){ muscle(p*1.9,vec3(.04,1.,.03)); tid=3.;
    float sept=abs(p.x+.15-.05*p.y-.18*sin(z*1.8)); fascia(sept,.05,.55,bz); }
  fascia(z-fz,.032,.95,bz);
  // Forearm bones deep to flexor muscles
  float r1=length(vec2(p.x-.95,z-2.55))-.55, r2=length(vec2(p.x+1.15,z-2.75))-.58;
  if(min(r1,r2)<0.){ hard=1; tid=49.; return; }
  nerve(vec2(p.x+.14-.02*p.y,z-1.36),vec2(.17,.11),p*1.4,p.y);
  skinLayer(p*1.6,z*1.4);
  if(vessels(p,bd)) return;
}`;

/* Abdominal Aorta (AAA screening). x: patient left, y: cranial, z: depth.
   P[0]: aorta outer radius (cm), P[1]: thrombus thickness fraction, P[2]: pulse, P[3]: breath, P[4]: bowel gas amount */
GLSL.scene.aorta = `
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=2.;vel=vec3(0);mat=p;hard=0; float z=p.z,bz=pow(abs(bd.z),2.);
  if(z<.18){ set(.26,.7,1.); spec=skinTex(z); return; }
  fat(p*.9);
  float f1=1.45+.12*sin(p.x*.6), f2=2.55+.14*sin(p.x*.7+.8);
  if(z>f1&&z<f2){ float alba=smoothstep(.12,.55,abs(p.x)); muscle(p*.85,vec3(0.,1.,0.)); amp=mix(.36,amp,alba); tid=3.; }
  fascia(z-f1,.045,.75,bz); fascia(z-f2,.05,.95,bz);
  // Overlying bowel gas parts laterally as probe pressure increases (graded compression)
  float clearW=smoothstep(.08,.54,press)*4.2;
  if(z>3.0&&z<5.6&&P[4]>.05&&abs(p.x)>clearW-.35){
    float gx=abs(p.x)-clearW, gn=vn(vec3(p.x*.9,p.y*.75+P[3]*.25,z*.9)+4.2);
    if(gn>.46-P[4]*.16&&gx>-.1){ hard=2; tid=42.; return; }
  }
  // Retroperitoneal background tissue
  if(z>=f2){ float bg=vn(p*vec3(.9,.7,1.4)+2.); set(.10+.13*bg*bg,.52,40.); spec=.15*ln(abs(bg-.55),.04)*bz; }
  // Lumbar vertebral body anterior cortex + strong acoustic shadow
  float spZ=11.3+.11*p.y, spD=ell2(vec2(p.x,z-(spZ+1.35)),vec2(2.35,1.35));
  if(spD<0.){ hard=1; tid=41.; return; }
  // Abdominal aorta (just anterior and slightly left of spine)
  float aoR0=max(P[0],.95), bulge=exp(-pow((p.y+.4)/3.8,2.0));
  float aoR=mix(1.0,aoR0,bulge)*(1.+.045*P[2]);
  vec2 aoC=vec2(.72-.04*p.y,spZ-.22-aoR);
  float aoD=length(p.xz-aoC)-aoR;
  float wallW=.16;
  if(aoD<wallW&&p.y>-9.&&p.y<8.){
    if(aoD>=0.){ vec2 n2=normalize(p.xz-aoC+1e-4); float nb=pow(abs(dot(vec3(n2.x,0.,n2.y),bd)),2.5);
      set(.26+.28*ln(aoD,wallW*.45),.68+2.2*(1.-smoothstep(.05,.35,abs(dot(vec3(n2.x,0.,n2.y),bd)))),59.);
      spec=(.95*ln(aoD,wallW*.32)+.75*ln(aoD-wallW,wallW*.35))*(.15+.85*nb); mat=p; return; }
    // Optional crescentic mural thrombus inside AAA
    if(P[1]>.04&&aoR>1.35){
      float thk=P[1]*aoR*bulge*(.65+.35*clamp((aoC.y-p.z)/aoR,-.4,1.));
      if(aoD>-thk){ float tn=vn(p*vec3(2.4,1.6,2.8)+5.); set(.11+.18*tn*tn,.52,39.); spec=.18*ln(aoD+thk,.05)*bz; mat=p; return; }
    }
    set(.006,.12,59.); spec=0.; vel=vec3(0.,-1.,0.)*(10.+68.*P[2]); mat=p+vel*time*.03; return;
  }
  // Inferior vena cava (right of midline, oval, compresses with probe pressure)
  float ivcRx=1.08*(1.+.18*press), ivcRz=max(.14,.78*(1.-.68*smoothstep(.08,.65,press))*(1.-.22*P[3]));
  vec2 ivcC=vec2(-1.62+.03*p.y,spZ-1.45);
  float ivcD=ell2(p.xz-ivcC,vec2(ivcRx,ivcRz));
  if(ivcD<.08&&p.y>-9.&&p.y<8.){
    if(ivcD>=0.){ set(.2,.6,25.); spec=.55*bz; mat=p; return; }
    set(.006,.12,25.); spec=0.; vel=vec3(0.,1.,0.)*(14.+6.*P[3])*(1.-.5*press); mat=p+vel*time*.03; return;
  }
  // Superior mesenteric artery (bright echogenic collar anterior to upper aorta)
  if(p.y>-1.&&p.y<5.5){
    vec2 smaC=vec2(.62,aoC.y-aoR-1.45-.12*max(0.,p.y));
    float smaD=length(p.xz-smaC)-.32;
    if(smaD<.35){ if(smaD<0.){ set(.006,.12,7.); vel=vec3(0.,-1.,0.)*(8.+45.*P[2]); mat=p; return; }
      set(.48+.16*vn(p*4.),.58,7.); spec=.5*ln(smaD,.06)*bz; mat=p; return; }
  }
}`;

/* Lung: y is cranial, ribs run across. P: 0 slide(cm) 1 bline density 2 lung point y (or -99) 3 effusion 4 consolidation 5 resp 6 pulse 7 irregular pleura */
GLSL.scene.lung = `
uniform highp sampler2D aP; // over (x,y): r skin, g pleura. Over (x,z): b top of the diaphragm. All in cm.
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=2.;vel=vec3(0);mat=p;hard=0;
  vec2 q=(p.xy-aO.xy)/aS.xy; vec2 M=texture(aP,q).xy; float z=p.z-M.x,plz=M.y,d=p.z-plz,bz=pow(abs(bd.z),2.);
  if(z<.16){ set(.25,.7,1.); spec=skinTex(z); return; }
  fat(p); vec3 pi=p; pi.y+=P[5]*1.5;
  if(d<0.){
    if(P[7]>.5&&z>.42&&d<-.2){ float em=vn(p*vec3(2.8,2.2,3.6)+4.); if(em>.60){ hard=2; tid=6.; return; } }
    anatomy(p,bd); if(hard==0&&d>-.16) spec+=.5*ln(d+.09,.03); return; }   // endothoracic fascia just outside the pleura
  float yd=texture(aP,vec2(q.x,(max(p.z,plz+1.)-aO.z)/aS.z)).z-P[5]*1.5-.35*smoothstep(.9,0.,d); vec3 m=p; m.y+=P[0]; mat=m; spec=0.;
  float top=-.8+5.2*min(P[3],1.),air=top+.22*d+.25*sin(p.x*.9+d*.7); // the aerated lung floats above this level
  float dep=P[3]>0.?.9*P[3]*smoothstep(top+2.6,top,p.y):0.;
  if(p.y>yd){
    float sh=vn(vec3(p.x*2.,m.y*2.2,3.)),cz=0.;
    if(P[4]>0.) cz=P[4]*(3.4+1.4*sh)*smoothstep(yd+6.5,yd+4.2,m.y+.5*sh);
    if(P[3]>0.&&(d<dep||p.y<air)){ // fluid, with a tip of collapsed lung waving in it
      vec3 t=vec3(p.x*.35,p.y-(top-.9+.35*sin(p.x*.8)),d-2.6-.25*(p.y-top)+.12*sin(time*1.7)); float lb=ell(t,vec3(3.,2.1,1.15))+.18*(sh-.5);
      if(lb<0.){ set(.24+.09*vn(m*4.),.45,27.); spec=1.5*ln(lb,.04); float br=vn(vec3(m.x*3.,m.y*2.,m.z*3.2)); if(br>.8) spec+=1.2; return; }
      if(d>7.){ anatomy(p,bd); if(hard>0||aKind==1||aKind==4||aKind==7){ mat=p; return; } }
      set(.004,.1,26.); mat=p; vel=vec3(0,.3,0); if(P[8]>.5) amp=.03+.22*smoothstep(.62,.75,vn(p*5.+vec3(0,P[0]*1.5,time*.25)));
      spec=2.*ln(d,.03)*bz+1.4*ln(lb,.04)+1.6*ln(d-dep,.03)*step(air,p.y); return; }
    if(d<dep+cz){ set(.24+.08*vn(m*4.),.45,27.); spec=1.5*ln(d-dep,.03)*bz;
      float shred=ln(d-(dep+cz)+.28*(sh-.5),.09); if(P[4]>0.) spec+=2.6*shred;
      float br=vn(vec3(m.x*3.,m.y*2.,m.z*3.2)); if(P[4]>0.&&br>.76){ amp=1.6; spec+=2.; } return; }
    hard=2; tid=10.; return; }
  // below the diaphragm the organs move with breathing
  float dd=yd-p.y; if(d>dep+9.||p.z>13.) pi=p; anatomy(pi,bd); if(hard==0) mat=pi; if(aKind==0&&hard==0) tid=40.;
  if(hard==0&&tid==101.){ float v=length(vec2(vn(pi*.62+3.)-.5,vn(pi.zxy*.62+17.)-.5)); if(v<.065){ set(.02,.2,33.); } else spec+=.7*ln(v-.075,.012); }
  if(hard==0){ spec+=2.8*ln(dd,.08); if(dd<.12){ set(.6,.6,28.); spec+=1.2; } if(d<.3) spec+=1.1*ln(d,.03)*bz; }
}`;

/* The FAST windows & pelvis. Both flanks and the pelvis share one shader. y is cranial and z runs into the body.
   P: 0 slide 3 blood in chest 5 breathing 9 free fluid (0..1) 10 liver vessels 11 bladder scale (0 = as mapped) 12 female pelvis 13, 14 bladder centre, y and z */
GLSL.scene.ruq=GLSL.scene.luq=GLSL.scene.pelvis = `
uniform highp sampler2D aP; uniform highp sampler3D aF; // aF: the amount of free fluid at which each spot turns to fluid
void body(vec3 p,vec3 bd){
  if(P[11]>.05){
    // bladder lesson: size and place come from bladderShape() in scenes.js
    vec3 bc=vec3(0.,P[13],P[14]), br=vec3(3.4,3.1,2.5)*P[11];
    float bld=ell(p-bc,br);
    if(bld<0.){ hard=0; set(.004,.1,143.); mat=p; vel=vec3(0); spec=0.; return; }
    if(bld<.22){ hard=0; set(.32+.1*vn(p*4.),.5,148.); mat=p; spec=.95*ln(bld,.06)*pow(abs(bd.z),2.); return; }
    anatomy(p,bd); if(aKind==12||aKind==14){ set(.14+.1*vn(p*3.),.52,40.); spec=0.; }
  } else { anatomy(p,bd); }
  // Optional female pelvis anatomy: anteverted uterus behind the bladder + Pouch of Douglas free fluid
  if(P[12]>.5&&hard!=1&&aKind!=12&&aKind!=14){
    vec3 uc=P[11]>.05?vec3(0.,P[13]+1.6,P[14]+2.5*P[11]+.8):vec3(0.,-.2,8.8), uq=p-uc; // a fuller bladder pushes it up and back
    float ut=ell(vec3(uq.x,uq.y*.78-uq.z*.35,uq.z*.92+uq.y*.32),vec3(2.1,2.6,1.45));
    if(ut<0.){
      hard=0; float m=vn(p*3.5); set(.19+.09*m,.52,43.); mat=p; vel=vec3(0);
      float endo=ln(uq.z*.92+uq.y*.32,.11)*smoothstep(1.9,.4,abs(uq.y))*smoothstep(1.1,.2,abs(uq.x));
      spec=.75*ln(ut,.05)*pow(abs(bd.z),2.)+1.45*endo; return;
    }
    if(P[9]>.05){
      float pod=ell(p-vec3(0.,-1.5,10.5),vec3(2.4,1.9,1.25*min(P[9],1.2)));
      if(pod<0.){ hard=0; set(.004,.1,58.); mat=p; vel=vec3(0); spec=.85*ln(pod,.06); return; }
    }
  }
  if(P[9]<=0.||hard==1||aKind==12||aKind>13&&aKind<18) return; float e=P[9]-texture(aF,(p-aO)/aS).x*1.6; if(e<-.05) return;
  if(e>0.){ hard=0; set(.004,.1,58.); mat=p; vel=vec3(0); spec=.9*ln(e,.05); } else if(hard==0) spec+=.9*ln(e,.05); }
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=2.;vel=vec3(0);mat=p;hard=0;
  vec2 q=(p.xy-aO.xy)/aS.xy; vec2 M=texture(aP,q).xy; float z=p.z-M.x,plz=M.y,d=p.z-plz,bz=pow(abs(bd.z),2.);
  if(z<.16){ set(.25,.7,1.); spec=skinTex(z); return; }
  fat(p); vec3 pi=p; pi.y+=P[5]*1.5;
  if(d<0.){ body(p,bd); if(hard==0&&d>-.16) spec+=.5*ln(d+.09,.03); return; }
  float yd=texture(aP,vec2(q.x,(max(p.z,plz+1.)-aO.z)/aS.z)).z-P[5]*1.5-.35*smoothstep(.9,0.,d); vec3 m=p; m.y+=P[0]; mat=m; spec=0.;
  if(p.y>yd){
    float top=yd+4.5*P[3]-.12*d;
    if(P[3]>0.&&p.y<top+1.2){ float sh=vn(vec3(p.x*2.,m.y*2.2,3.)); vec3 t=vec3(p.x*.35,p.y-top-.3-.35*sin(p.x*.8),d-3.2+.12*sin(time*1.7)); float lb=ell(t,vec3(3.,2.1,1.25))+.18*(sh-.5);
      if(lb<0.){ set(.24+.09*vn(m*4.),.45,27.); spec=1.5*ln(lb,.04); return; }
      if(p.y<top){ if(d>7.){ anatomy(p,bd); if(hard>0||aKind==1||aKind==4||aKind==7){ mat=p; return; } } hard=0; set(.004,.1,26.); mat=p; vel=vec3(0,.3,0); spec=2.*ln(d,.03)*bz+1.4*ln(lb,.04); return; } }
    hard=2; tid=10.; return; }
  float dd=yd-p.y; if(d>9.||p.z>13.) pi=p; body(pi,bd); if(hard==0) mat=pi; if(aKind==0&&hard==0&&tid!=58.){ tid=40.; amp=amp*1.25+.05; }
  if(hard==0&&P[10]>.5&&tid==101.){ float v=length(vec2(vn(pi*.62+3.)-.5,vn(pi.zxy*.62+17.)-.5)); if(v<.065){ set(.02,.2,33.); } else spec+=.7*ln(v-.075,.012); }
  if(hard==0){ spec+=2.8*ln(dd,.08); if(dd<.12){ set(.6,.6,28.); spec+=1.2; } if(d<.3&&tid!=58.) spec+=1.1*ln(d,.03)*bz; }
}`;

/* Heart and upper abdomen. x is patient left, y cranial. */
GLSL.scene.heart = `
const vec3 HC=vec3(5.11,-1.74,8.19),W=vec3(-.5286,.5478,.6484),U=vec3(-.4503,.4666,-.7613),V=vec3(.7196,.6944,0.); // LV axis toward the base, front, left
const vec3 Mc=vec3(2.73,-.42,11.7),Mn=vec3(-.607,.379,.699),Tc=vec3(-.58,-.28,8.53),Tn=vec3(-.82,.267,.507),Ac=vec3(2.01,1.91,8.9),An=vec3(-.489,.864,-.118),Pc=vec3(2.62,2.91,6.64),Pn=vec3(.26,.965,.026),VL=vec3(-.564,.708,.424);
const vec3 SH=vec3(.5,-.5,-.45); // the scan data was taken lying flat; learners scan with the patient rolled a little to the left
#define cS P[0]     /* systolic contraction 0..1 of LV */
#define LR P[1]     /* current LV inner radius */
#define TH P[2]     /* current wall thickness */
#define BA P[3]     /* mitral annulus position on the long axis */
#define RVs P[4]    /* RV size scale now */
#define FLAT P[5]
#define EFF P[6]
#define MO P[7]     /* mitral opening */
#define AO P[8]
#define TO P[9]
#define BT P[10]    /* tricuspid annulus position */
#define IVCr P[11]
#define RESP P[12]
#define QIN P[13]
#define QOUT P[14]
#define LAs P[15]
#define RVdent P[16]
#define IVCz P[18]
/* Mapped chambers at rest, as distances in cm. hA: LV, RV, LA, RA. hB: aorta, pulmonary artery, outer surface, papillary muscles. */
uniform highp sampler3D hA,hB; uniform vec3 hO,hS;
float smax(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
float cone(vec3 g,vec3 a,float r,float k){ float t=dot(g,a); return length(g-a*t)-r-k*max(t,0.); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; float t=clamp(dot(q,e)/dot(e,e),0.,1.); return length(q-e*t); }
void blood(vec3 p,float id,vec3 v){ set(.006,.12,id); spec=0.; vel=v; mat=p+v*time*.03; }
void myo(vec3 p,float id){ float n=vn(p*vec3(5.)); n=.6*n+.4*vn(p*vec3(2.1)+4.); set(.045+.36*n*n+.05*n,.55,id); mat=p; }
/* two leaflets hinged on a ring: x across the ring, d down into the ventricle, y along the closing line */
float leaves(vec3 a,vec3 N,vec3 to,vec2 R,vec2 len,float ang,float ang2){ float d=-dot(a,N); vec3 e1=normalize(to-N*dot(to,N)),e2=cross(N,e1); float x=dot(a,e1),y=dot(a,e2),hw=sqrt(max(0.,1.-y*y/(R.y*R.y))); if(hw<.08) return 9.;
  vec2 m=vec2(x,d),h=vec2(R.x*hw,0.),g=vec2(-R.x*hw,0.),f=h+vec2(-cos(ang),sin(ang))*len.x*hw,md=mix(h,f,.5)+vec2(-.1,.16)*sin(ang); return min(min(seg(m,h,md),seg(m,md,f)),seg(m,g,g+vec2(cos(ang2),sin(ang2))*len.y*hw)); }
/* semilunar valve: a Y-shaped closed line, or cusps against the wall when open */
float cusps(vec3 a,vec3 N,vec3 e,float ar,float open){ float h=dot(a,N); vec3 b=a-N*h; float al=length(b); vec3 e2=cross(N,e); if(h<-.35||h>1.||al>ar) return 9.; if(open>.45) return h>0.?abs(al-ar*.84):9.; float an=atan(dot(b,e2),dot(b,e)),k=1.0472-abs(fract(an/2.0944)-.5)*2.0944; float v=abs(h+.3*(1.-al/ar)); return h>-.3&&h<.45?min(v,al*abs(sin(k))+.02):v; }
bool heart(vec3 p,vec3 bd,out float outer){
  vec3 p0=p-SH-vec3(0.,-RESP*.7,RESP*.15),q=p0-HC; float lw=dot(q,W),lu=dot(q,U),lv=dot(q,V); const vec2 rd=vec2(-.48,.877); float s=dot(vec2(lv,lu),rd),t=dot(vec2(lv,lu),vec2(rd.y,-rd.x));
  // the base moves toward the apex in systole; undo that to look up the resting shape
  float dn=mix(4.1-BA,4.-BT,smoothstep(0.,3.2,s)),b=4.1-dn; vec3 r=p0+W*dn*(lw<b?clamp((lw+3.2)/(b+3.2),0.,1.):1.-smoothstep(0.,5.,lw-b));
  vec3 c=(r-hO)/hS; outer=9.; if(any(lessThan(c,vec3(.01)))||any(greaterThan(c,vec3(.99)))) return false;
  vec4 A=(texture(hA,c)-.498)*6.375,B=(texture(hB,c)-.498)*6.375; float rw=dot(r-HC,W);
  float dL=(LR-2.25)*(1.-.75*smoothstep(1.2,4.,rw));
  float en=A.x-dL,cut=s-LR*mix(1.6,.3,FLAT)-3.*smoothstep(1.2,3.,rw); if(FLAT>.01&&rw<4.) en=smax(en,cut,.35); float ep=en-TH*(1.-.25*smoothstep(2.,4.2,rw)),rv=A.y+(1.-RVs)*2.1,la=A.z-(LAs-1.)*2.*smoothstep(.15,.9,A.w),ra=A.w-(RVs-1.)*.6*step(1.,RVs),ao=B.x,pt=B.y,pa=(abs(dL)>.05?(texture(hB,c-normalize(V*lv+U*lu)*dL/hS).w-.498)*6.375:B.w)+.12*cS;
  { vec2 e=vec2(s-5.,lw-.6); rv+=RVdent*1.5*exp(-dot(e,e)*.2); }
  rv-=FLAT*.9*smoothstep(-.2,1.2,s)*smoothstep(4.2,2.5,rw)*smoothstep(1.6,.5,A.y); rv=max(rv,-ep);
  // openings between chambers
  vec3 am=r-Mc,tq0=r-Tc,aa=r-Ac,ap=r-Pc; float nm=dot(am,Mn),nt=dot(tq0,Tn),na=dot(aa,An),np=dot(ap,Pn),mr=length(am-Mn*nm)/1.45-1.,tr=length(tq0-Tn*nt)/1.6-1.,ar=length(aa-An*na),pr=length(ap-Pn*np);
  if(mr<0.){ if(nm>=0.&&nm<1.2) la=min(la,mr); if(nm<0.&&nm>-1.6) en=min(en,mr); } if(tr<0.){ if(nt>=0.&&nt<1.) ra=min(ra,tr); if(nt<0.&&nt>-1.4) rv=min(rv,tr); }
  if(ar<1.05){ if(na>=-.1&&na<1.2) ao=min(ao,ar-1.05); if(na<0.&&na>-1.7) en=min(en,ar-1.05); } if(pr<1.1&&np<.3&&np>-1.2) rv=min(rv,pr-1.1);
  outer=min(min(B.z,ep),min(rv-.34,min(la,ra)-.2)); if(min(outer,min(ao,pt)-.2)>0.) return false;
  // valves first, they are thin
  float mv=leaves(am,Mn,Ac-Mc,vec2(1.35,1.7),vec2(1.95,1.05),radians(mix(20.,98.,MO)),radians(mix(20.,82.,min(MO*1.4,1.)))); if(mv<.085&&(en<.1||la<.2)){ set(.75,.6,21.); spec=1.5*ln(mv,.06); mat=p; return true; }
  float tv=leaves(tq0,Tn,HC-Tc,vec2(1.55,1.7),vec2(1.65,1.65),radians(mix(16.,80.,TO)),radians(mix(16.,85.,TO))); if(tv<.07&&(rv<.1||ra<.2)){ set(.65,.6,22.); spec=1.4*ln(tv,.05); mat=p; return true; }
  float av=cusps(aa,An,vec3(.858,.511,.056),1.2,AO); if(av<.06&&ao<.1){ set(.75,.6,23.); spec=1.5; mat=p; return true; }
  float pv=cusps(ap,Pn,vec3(.813,-.205,.545),1.3,AO); if(pv<.055&&min(pt,rv)<.1){ set(.6,.6,57.); spec=1.1; mat=p; return true; }
  if(ao<0.&&na>-.1){ blood(p,20.,normalize(mix(VL,An,smoothstep(.3,2.5,na)))*QOUT); return true; }
  if(ao<.17&&na>0.&&la>0.){ set(.4,.6,20.); spec=1.1*ln(ao-.02,.05)+.7*ln(ao-.15,.05); spec*=.3+.7*pow(abs(dot(normalize(aa-An*na+1e-4),bd)),2.); mat=p; return true; }
  if(pt<0.&&np>-.1){ blood(p,56.,(np<3.?Pn:vec3(-.7,.2,.7))*QOUT*.7); return true; }
  if(pt<.14&&np>.2&&la>0.&&ao>.17){ set(.38,.6,56.); spec=.8*ln(pt-.04,.05); mat=p; return true; }
  if(la<0.&&(nm>-.05||en>0.)){ blood(p,18.,-Mn*QIN*.4*smoothstep(2.5,0.,nm)); return true; }
  if(ra<0.&&(nt>-.05||rv>0.)){ blood(p,19.,-Tn*QIN*.3*smoothstep(2.5,0.,nt)); if(P[19]>.01){ float sw=vn(p*3.4+vec3(sin(time*4.+p.z),time*3.2,cos(time*3.5+p.x))); float b2=vn(p*7.5-vec3(0.,time*5.5,0.)); float mb=P[19]*smoothstep(.22,.74,sw*.65+b2*.55); amp+=mb*1.05; spec+=mb*.72; } return true; }
  vec3 nn=normalize(V*lv+U*lu+W*(lw-.5)*.25+1e-4);
  // Keep the inner ridges and papillary echoes attached to the contracting wall.
  vec3 rest=r-nn*dL;
  if(en<0.){ if(pa<0.&&rw<2.6){ myo(rest,36.); amp*=1.45; spec=.48*ln(pa,.07); return true; }
    if(en>-.28&&rw<2.5){
      float ridge=vn(vec3(dot(rest,V),dot(rest,U),rw*.42)*4.);
      float tb=en+.25*smoothstep(.32,.78,ridge);
      if(tb>0.){ myo(rest,14.); spec=.27*ln(tb,.055); return true; }
    }
    float lvot=smoothstep(1.7,.5,length(aa-VL*dot(aa,VL)))*smoothstep(-5.,-1.,na),inl=smoothstep(1.8,.4,length(am-Mn*nm))*smoothstep(-6.,-1.,nm); blood(p,15.,VL*QOUT*(lvot*.95+.05)-Mn*QIN*inl); return true; }
  if(ep<0.&&rw<4.4){ float k=en/TH; vec3 mp=rest-nn*(en-k*.9); myo(mp,s>LR*.55&&lw>-2.6?37.:14.); float incidence=abs(dot(nn,bd));
    amp*=.65+1.05*incidence; spec=(.68*ln(en,.065)+.7*ln(ep+.03,.05))*(.18+.82*incidence*incidence); return true; }
  if(rv<0.){ float tq=rv+.33*smoothstep(.29,.78,vn(r*3.4)); if(tq>0.||B.w<-.05){ myo(r,17.); spec=.28*ln(tq,.06); return true; } blood(p,16.,-Tn*QIN*.5*smoothstep(-4.,0.,nt)+Pn*QOUT*.6*smoothstep(-4.,0.,np)); if(P[20]>.01){ float sw=vn(p*3.6+vec3(cos(time*4.+p.y),time*3.6,sin(time*3.8+p.x))); float mb=P[20]*smoothstep(.34,.82,sw); amp+=mb*.68; spec+=mb*.42; } return true; }
  // thin walls, and fat in the grooves
  float thin=min(la,ra); bool w=rv<.34&&thin>.2; if(w){ myo(p,17.); amp*=1.1; } else set(thin<.2?.22+.1*vn(p*4.):.2+.2*vn(p*3.),.6,40.); mat=p; spec=.3*ln(thin-.04,.06)+.35*ln(rv-.02,.05); return true;
}
void scene(vec3 p,vec3 bd){ amp=0.;att=.5;spec=0.;tid=2.;vel=vec3(0);mat=p;hard=0;
  float z=texture(aD,(p-aO)/aS).w*6.-1.,bz=pow(abs(bd.z),2.);
  if(z<.16){ set(.25,.7,1.); spec=skinTex(z); return; }
  fat(p);
  if(z>2.){ // inferior vena cava, widening into the right atrium
    float y=p.y+RESP*.9; vec2 g=p.xz-vec2(-1.62+.4*smoothstep(-10.,-18.,y),9.5+.25*RESP); float d=max(ell2(g,vec2(IVCz,IVCr)),y+3.3); if(d<0.){ blood(p,25.,vec3(0,1,0)*14.); return; }
    float o; if(heart(p,bd,o)) return;
    float e=EFF*(1.+.35*clamp(-dot(p-(HC+SH),U)*.4,-1.,1.2)); if(EFF>0.&&o<e&&dot(p-(HC+SH),W)<6.){ set(.004,.1,24.); vel=vec3(0); mat=p; spec=1.5*ln(o,.05); return; }
    float pc=o-max(e,0.); if(pc<.16){ set(.3,.6,54.); spec=1.6*ln(pc-.07,.075)*(.48+.52*bz); mat=p; return; }
    // Left pleural effusion posterior to descending aorta (differentiates from anterior pericardial effusion in PLAX)
    if(P[21]>.05&&o>.2){ vec3 plq=p-vec3(3.1,-1.5,15.4); float pld=ell(plq,vec3(4.2,4.8,2.2*P[21])); if(pld<0.){ set(.004,.1,26.); vel=vec3(0); mat=p; spec=.9*ln(pld,.08); return; } }
    vec3 hh=p-vec3(-1.7,-6.9,9.)+vec3(0,RESP*.9,0),hd=normalize(vec3(-.45,-.8,-.45)); float ht=dot(hh,hd),hv=max(length(hh-hd*ht)-(.24+.28*IVCr-.03*ht),max(-ht,ht-5.)),dd=min(d,hv); if(dd<0.){ blood(p,33.,vec3(0,1,0)*14.); return; } if(dd<.09&&y<-4.){ set(.6,.6,d<hv?25.:33.); spec=1.5*(.3+.7*bz); return; }
  }
  // chest wall stays put; the organs below the diaphragm move with breathing
  vec3 ps=p; ps.y+=RESP*.9*smoothstep(0.,.5,z-mix(1.9,4.1,smoothstep(-10.,-7.5,p.y+abs(p.x+.5)*.35)))*smoothstep(12.,10.,p.z);
  float n1; { vec3 o=vec3(4.4,1.1,.4),a=normalize((HC+SH)+vec3(-.6,1.,0.)-o); n1=cone(p-o,a,1.7,.33); o=vec3(8.9,-6.7,2.4); n1=min(n1,cone(p-o,-normalize(vec3(.45,-.62,-.62)),2.7,.62)); o=vec3(.3,-9.,.3); n1=min(n1,cone(p-o,normalize((HC+SH)-o),2.,.6)); o=vec3(-1.4,-8.7,.3); n1=min(n1,cone(p-o,normalize(vec3(.6,7.,9.)),1.8,.5)); n1+=.5*RESP; }
  noGas=n1<0.; anatomy(ps,bd); noGas=false; mat=ps; if(hard==2) mat=p+vec3(0,RESP*1.2,0);
}`;

/* ---------- Pass 1: first hard reflector (bone or gas) on each line ---------- */
/* Wraps every scene: probe pressure moves deep layers toward the probe, and a gentle warp keeps layers from looking ruled. */
GLSL.warp = `
void sceneW(vec3 p,vec3 bd){ raw=p; float a=WARP; vec3 q=p; q.z+=press*SQC*(1.-exp(-p.z/SQL)); float zq=q.z-fatL.y; bool inF=fatL.x>0.&&zq>0.&&zq<fatL.z+fatL.x; if(fatL.x>0.&&zq>0.) q.z=inF?fatL.y+zq*fatL.z/(fatL.z+fatL.x):q.z-fatL.x; vec3 f=q/WLEN;
  vec3 w=vec3(sin(f.y*2.1+f.z*1.7+1.3)+.5*sin(f.z*4.3+f.x*2.2),sin(f.x*1.9+f.z*1.3+.4)+.5*sin(f.x*4.1-f.y*3.1),sin(f.x*2.3+f.y*1.4)+.55*sin(f.x*5.3+f.y*2.7+f.z*1.9+2.)+.3*sin(f.x*11.7+f.y*6.1+4.));
  q+=w*a*smoothstep(.05,.5*WLEN,p.z);
  // each beat an artery pushes its surroundings outward
  if(puls>.01) for(int i=0;i<nV;i++) if(vK[i].x>.5){ vec3 e=p-vA[i].xyz; float t=dot(e,vD[i].xyz); if(t<vA[i].w||t>vD[i].w) continue; e-=vD[i].xyz*t; e.z-=vB[i].y*t*t; float l=length(e); q-=e/max(l,.01)*puls*.13*vB[i].z*exp(-max(l-vB[i].z,0.)/(1.6*vB[i].z)); }
  // a moving needle drags the tissue along its shaft
  if(dot(jD,jD)>1e-6){ vec3 e=jB-jA,g=p-jA; g-=e*clamp(dot(g,e)/max(dot(e,e),1e-5),0.,1.); q-=jD*exp(-dot(g,g)/.09)*smoothstep(0.,.2,p.z); }
  scene(q,bd); if(inF&&hard==0&&tid!=1.&&(tid<60.||tid>=100.)){ vel=vec3(0); fat(p*vec3(1.,1.,.75)+7.); amp=min(amp*.8,.2); spec=min(spec,.12); mat=p; } }`;

GLSL.hit = `
layout(location=0) out vec4 o0;
void main(){ vec3 o,d; ray(gl_FragCoord.x/res.x,o,d); float sec=pGeo.x<.5?sqrt(1.+pGeo.w*pGeo.w):1.; float n=300.,st=depth/n,z=st*.5; float hz=-1.,kind=0.,id=0.; vec3 m=vec3(0); int bis=-1; float lo=0.,hi=0.;
  // march, then bisect, with a single call site so shader compilers stay quick
  for(int i=0;i<310;i++){ sceneW(o+d*(z*sec),d);
    if(bis<0){ if(hard>0){ hi=z; lo=max(z-st,0.); bis=0; hz=z; kind=float(hard); m=mat; id=tid; z=(lo+hi)*.5; } else { z+=st; if(z>depth) break; } }
    else { if(hard>0){ hi=z; hz=z; kind=float(hard); m=mat; id=tid; } else lo=z; z=(lo+hi)*.5; if(++bis>6) break; } }
  float B=0.;
#ifdef LUNG
  if(kind>1.5){ vec3 p=o+d*(hz*sec); bool ptx=P[2]>-90.&&p.y>P[2]; 
    if(!ptx&&P[1]>0.){ float s=dot(m,normalize(pLat+vec3(.01,.02,0)))/.42; float c=floor(s); for(float j=-1.;j<=1.;j++){ vec3 r=h3(vec3(c+j,floor(dot(m,pEl)*1.2),5.)),r2=h3(vec3(c+j,9.,2.)); float on=smoothstep(0.,.12,P[1]*(.8+.35*sin(time*.9+r2.x*6.3))-r.x); if(on>0.){ float x=(s-(c+j+.1+.8*r.y))*.42; B+=on*(.35+.9*r.z*r.z)*exp(-x*x/(.0011+.03*P[1]*r2.y*r2.y*r2.y)); } } }
    if(ptx) kind=3.; }
#endif
  o0=vec4(hz<0.?1e3:hz,kind,B,id); }`;

/* ---------- Pass 2: scatterers, attenuation and flow ---------- */
GLSL.shade = `
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform sampler2D tHit; uniform vec3 nA,nB; uniform float nOn; uniform vec3 wP[6]; uniform int nW; uniform float slice;
float sg(vec3 p,vec3 a,vec3 b,float r,float el){ vec3 e=b-a; float L=dot(e,e); if(L<1e-6) return 0.; float t=clamp(dot(p-a,e)/L,0.,1.); vec3 q=p-a-e*t; float z=dot(q,pEl); q-=pEl*z; return exp(-z*z/(el*el)-dot(q,q)/(r*r)); }
vec2 gauss(vec3 m,float c){ uvec3 h=pcg(uvec3(ivec3(floor(m/c))+40000)); vec2 u=(vec2(h.xy)+1.)/4294967297.; return sqrt(-2.*log(u.x))*vec2(cos(6.2832*u.y),sin(6.2832*u.y)); }
float metal(vec3 p,vec3 bd){ float v=0.; vec3 nd=normalize(nB-nA+1e-5); float an=dot(nd,bd); float br=.35+.65*(1.-an*an);
  if(nOn>.5){ v+=7.*br*sg(p,nA,nB,.035,slice); v+=6.*sg(p,nB-nd*.06,nB,.05,slice); for(float k=1.;k<4.;k++) v+=1.1*br*pow(.5,k)*sg(p-bd*.13*k,nA,nB,.03,slice*.8); }
  for(int i=0;i<nW-1;i++) v=max(v,5.*sg(p,wP[i],wP[i+1],.028,slice)+1.2*sg(p-bd*.1,wP[i],wP[i+1],.025,slice));
  return v; }
void main(){ vec3 o,d; float u=gl_FragCoord.x/res.x; ray(u,o,d); float sec=pGeo.x<.5?sqrt(1.+pGeo.w*pGeo.w):1.; float z=gl_FragCoord.y/res.y*depth; vec3 p=o+d*(z*sec);
  int L=int(gl_FragCoord.x); vec4 H=texelFetch(tHit,ivec2(L,0),0); float hz=H.x;
  float cell=max(depth/480.,.012); vec2 g; float A; float at; float id; float V=0.; float S=0.,Ss=0.;
  float bk=floor(z/hz); /* the beam has thickness: sample across the slice so edges are soft where they are slanted */
  uvec3 hj=pcg(uvec3(ivec3(gl_FragCoord.xy,7))); vec2 hu=(vec2(hj.xy)+1.)/4294967297.; float je=sqrt(-2.*log(hu.x))*cos(6.2832*hu.y);
  float thick=(pGeo.x<.5?.035+.012*abs(z-depth*.5):.05+.016*z)*THICK; vec3 pj=p+pEl*je*thick;
  sceneW(z<hz?pj:o+d*((z-bk*hz)*sec),d);
  if(z<hz){ g=gauss(mat,cell); float b1=vn(mat*.9),b2=vn(mat*2.7+11.),b3=vn(mat*7.+5.); A=amp*exp(1.1*(b1-.5)+.9*(b2-.5)+.7*(b3-.5)); at=att;
    float pt=.55*vn(mat*1.5+3.)+.45*vn(mat*4.6+8.); S=spec*(.1+2.1*smoothstep(.25,.85,pt));
    float cl=pGeo.x<.5?.02*exp(-z/(.3*depth)):.028*exp(-z/2.6)+.0035; A+=cl*(.5+vn(vec3(u*9.,z*1.3,time*.25))); Ss=S; id=tid; V=dot(vel,-d); }
  else { float dz=z-hz;
    // Only the reflecting surface is visible. Never paint a rib down its entire shadow.
    id=dz<max(depth/res.y*2.,.065)?H.w:0.; float hl=texelFetch(tHit,ivec2(max(L-2,0),0),0).x,hr=texelFetch(tHit,ivec2(min(L+2,int(res.x)-1),0),0).x;
    float sp=pGeo.x<.5?2.*pGeo.y/res.x:2.*pGeo.y/res.x*(pGeo.z+hz); float sl=clamp((hr-hl)/(4.*sp),-14.,14.); float ci=1./sqrt(1.+sl*sl);
    vec3 sm=o+d*(hz*sec); at=.5; 
    if(H.y<1.5){ g=gauss(p,cell); float bp=.3+1.*smoothstep(.22,.8,.5*vn(sm*2.3+2.)+.5*vn(sm*7.)); S=4.*bp*ci*ci*exp(-dz*dz/.0018); A=.9*exp(-dz/.05)+.012*exp(-dz*.6); 
      float n=dz/max(hz,.3); S+=.006*ln(fract(n+.5)-.5,.03/max(hz,.3))*step(.5,n)*step(n,1.5)*ci; }
    else {
      vec3 sld=vec3(0);
#ifdef LUNG
      sld.y=H.y<2.5?P[0]:0.; sm.y+=sld.y;
#endif
      float rough=vn(vec3(dot(sm,pLat)*7.,dot(sm,pEl)*3.,1.));
      float ci2=pow(ci,3.); float pp=.3+1.*smoothstep(.15,.8,.5*vn(vec3(dot(sm,pLat)*1.7,dot(sm,pEl)*1.7,4.))+.5*vn(vec3(dot(sm,pLat)*6.,dot(sm,pEl)*3.,8.)));
#ifdef LUNG
      S=(4.2+2.6*rough)*pp*(.25+.75*ci2)*exp(-dz*dz/.0028);
#else
      S=(2.2+2.4*rough)*pp*(.02+.98*ci2)*exp(-dz*dz/(pGeo.x<.5?.0028:.006));
#endif
      A=.7*exp(-dz/.12);
      float k=floor(z/hz),r=z-k*hz; float dec=pow(.42,k);
      float ak=floor(z/hz+.5),aw=.045+.03*(ak-1.); float al=ln(z-ak*hz+.05*(vn(sm*vec3(1.3)+ak)-.5),aw)*pow(.46,ak)*ci2*(.15+1.3*smoothstep(.3,.75,vn(vec3(dot(sm,pLat)*1.6,dot(sm,pEl)*2.,ak*3.)))); 
      float rv=hard>0?0.:amp*.12*dec+spec*.035*dec; 
      vec3 q=p+sld; g=gauss(vec3(dot(q,pLat),dot(q,pEl),z)+vec3(floor(dot(sm,pLat)*30.)*.0,sld.y*1.7,sld.y*2.3),cell);
      float dirty=.095*exp(-dz*.16)*(.35+1.3*vn(vec3(dot(sm,pLat)*4.,z*1.2,sld.y*3.)));
      float B=min(H.z,1.6); float BK=1.;
#ifdef LUNG
      if(H.y<2.5) BK=1.-.85*smoothstep(.1,.5,P[1]);
#endif
      float ring=.35+.55*vn(vec3(dot(sm,pLat)*26.,z*.35,2.))+.3*vn(vec3(dot(sm,pLat)*9.,z*5.,2.));
#ifdef MIRROR
      // the diaphragm acts as a mirror: beyond it the lines show the liver or spleen a second time
      if(H.w==10.&&hz>3.5&&dz>.05){ vec3 la=normalize(pLat-d*dot(pLat,d)),n=normalize(d-la*sl*.8),h=o+d*hz,r=p-h; vec3 mp=p-2.*n*dot(r,n); sceneW(mp,normalize(d-2.*n*dot(d,n))); if(hard==0&&mp.z>.5){ float f=.62*exp(-dz*.1); g=gauss(mat,cell); A=max(A,amp*f); S=max(S,spec*f*.3); dirty*=.3; } else dirty*=.6; }
#endif
      A=max(A,dirty+rv+B*.62*ring*exp(-dz*.012)); S+=.97*(.45+.75*pp)*al*(1.-min(B,1.)*.95)*BK*step(.5,k+step(.5*hz,r)); 
#ifndef LUNG
      S*=step(dz,.2)+.3; 
#endif
    } }
  float M=metal(p,d); if(M>.6){ id=34.; V=0.; at+=1.5; } S+=M; if(M>.6) A=max(A,.5);
  o0=vec4(g*A+vec2(S,0.),at,Ss); // Classify anatomy independently of Doppler direction and of scene-specific IDs.
  float kind=0.;
  if(id>=60.&&id<60.+float(nV)) kind=vK[int(id)-60].x>.5?7.:8.;
#ifdef ANATOMY
  if(id>=100.) kind=aK[int(id)-100].w;
#endif
  o1=vec4(V,id,z>=hz?H.w:0.,kind); }`;

/* ---------- Pass 3: attenuation along the line ---------- */
GLSL.atten = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D t0; uniform float depth,freq; uniform vec2 res; uniform vec4 pGeo; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy),mx=ivec2(res)-1; vec4 s=texelFetch(t0,c,0);
  if(s.w>.02){ float dz0=depth/res.y,z0=(float(c.y)+.5)*dz0; float dx0=pGeo.x<.5?2.*pGeo.y/res.x:2.*pGeo.y/res.x*(pGeo.z+z0); float k0=max(1.,floor(dx0/dz0+.5)); float gx=0.,gz=0.;
    for(int i=-2;i<=2;i++) for(int j=-3;j<=3;j++){ ivec2 e=c+ivec2(i,int(float(j)*k0*.7)); float R=texelFetch(t0,clamp(e+ivec2(1,0),ivec2(0),mx),0).w,Lf=texelFetch(t0,clamp(e-ivec2(1,0),ivec2(0),mx),0).w,U=texelFetch(t0,clamp(e+ivec2(0,int(k0)),ivec2(0),mx),0).w,Dn=texelFetch(t0,clamp(e-ivec2(0,int(k0)),ivec2(0),mx),0).w;
      float a=(R-Lf)/dx0,b=(U-Dn)/(k0*dz0); gx+=a*a; gz+=b*b; }
    float cc=gz/(gx+gz+1e-6); s.x-=s.w*(1.-mix(.1,1.,cc*cc)); } float st=6.; float a=0.; for(int j=0;j<128;j++){ int y=int(float(j)*st); if(y>=c.y) break; a+=texelFetch(t0,ivec2(c.x,y),0).z-.5; }
  float dz=st*depth/res.y; float T=exp(-a*dz*freq*.05); T=clamp(T,.02,3.6); o=vec4(s.xy*T,T,0.); }`;

/* ---------- Pass 4 and 5: point spread function ---------- */
GLSL.axial = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D t0; uniform float sig; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy),m=textureSize(t0,0)-1; vec2 s=vec2(0); float w=0.; for(int i=-5;i<=5;i++){ float g=exp(-float(i*i)/(2.*sig*sig)); s+=g*texelFetch(t0,clamp(c+ivec2(0,i),ivec2(0),m),0).xy; w+=g*g; } o=vec4(s/sqrt(w),0.,1.); }`;
GLSL.lateral = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D t0,tp; uniform vec2 res,contact; uniform vec4 pGeo; uniform float depth,focus,freq,gain,seed,lat,pers,dr; uniform float tgc[6]; out vec4 o;
uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy),m=textureSize(t0,0)-1; float z=gl_FragCoord.y/res.y*depth; float away=abs(z-focus)/max(focus,1.);
  float sg=clamp(lat*(.83+.36*away*away+.16*z/depth),.7,4.5);
  // Compound the two half apertures without fetching each sample twice.
  vec2 sl=vec2(0),sr=vec2(0); float wh=0.;
  for(int i=1;i<=8;i++){ float g=exp(-float(i*i)/(2.*sg*sg));
    sl+=g*texelFetch(t0,clamp(c-ivec2(i,0),ivec2(0),m),0).xy;
    sr+=g*texelFetch(t0,clamp(c+ivec2(i,0),ivec2(0),m),0).xy; wh+=g*g; }
  vec2 s=(sl+sr+texelFetch(t0,c,0).xy)*inversesqrt(1.+2.*wh);
  uvec3 h=pcg(uvec3(c,int(seed))); vec2 u=vec2(h.xy)/4294967295.; float nf=.0012*exp(min(z*freq*.05,3.6)); s+=nf*sqrt(-2.*log(max(u.x,1e-6)))*vec2(cos(6.283*u.y),sin(6.283*u.y));
  float e=.72*length(s)+.14*(length(sl)+length(sr))*inversesqrt(wh); /* spatial compounding */ float k=gl_FragCoord.y/res.y*5.; int a=int(k); float t=mix(tgc[min(a,5)],tgc[min(a+1,5)],fract(k));
  float ux=gl_FragCoord.x/res.x;
  float gapL=contact.x>.001?smoothstep(contact.x,contact.x*.32,ux):0.;
  float gapR=contact.y>.001?smoothstep(1.-contact.y,1.-contact.y*.32,ux):0.;
  float gap=max(gapL,gapR);
  e=e*(1.-gap*.96)+.25*(1.-gap*.88)*exp(-z/(.035*max(1.,depth/6.)))+gap*.04*exp(-z/.12)*u.x;
  // Compress the envelope after beam filtering. Roll off the far field and sector edges.
  float off=abs(2.*ux-1.);
  float loss=4.5*smoothstep(.55,1.,z/depth)+smoothstep(.62,1.,off)*mix(1.5,5.,pGeo.x)+gap*24.;
  float db=20.*log(e+1e-5)/2.302585+gain+t-loss;
  float v=clamp(1.+(db-15.)/dr,0.,1.);
  float pv=texelFetch(tp,c,0).x; o=vec4(mix(v,pv,pers),0.,0.,1.); }`;

/* ---------- Pass 6: M-mode strip ---------- */
GLSL.mcol = `#version 300 es
precision highp float; uniform sampler2D t0; uniform float line,h; out vec4 o; void main(){ o=vec4(texture(t0,vec2(line,gl_FragCoord.y/h)).x,0.,0.,1.); }`;

/* ---------- Pass 7: scan conversion ---------- */
GLSL.show = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D t0,t1,tm; uniform vec4 vp; uniform vec4 pGeo; uniform float depth,ppc,color,power,cmap,vmax,dopBase,tint,mode,sweep,flip; uniform vec4 box; uniform vec2 res; out vec4 o;
vec3 pal(float i,float kind){
  if(kind==7.||i==7.||i==20.||i==38.||i==59.) return vec3(1.,.28,.24);
  if(kind==8.||i==25.||i==33.) return vec3(.22,.58,1.);
  if(i==15.||i==18.) return vec3(1.,.38,.32);
  if(i==16.||i==19.) return vec3(.28,.68,1.);
  if(i==24.||i==26.||i==30.||i==58.||kind==12.) return vec3(.20,.94,.88);
  if(kind==4.||i==5.||i==34.||i==41.||i==49.) return vec3(1.,.94,.76);
  if(i==6.||i==8.||i==36.||i==39.||i==55.||i==28.||i==10.||(i>=21.&&i<=23.)) return vec3(1.,.80,.26);
  if(i==43.||(kind>=15.&&kind<=17.)) return vec3(.82,.54,1.);
  if(kind==13.) return vec3(.86,.48,.26);
  if(kind==1.) return vec3(.84,.46,.38);
  return vec3(.38,.82,.72);
}
float tone(float v){ v=clamp(v,0.,1.); float g=pow(v,1.82); return mix(g,g*g*(3.-2.*g),.22); }
vec3 chroma(float g){
  if(cmap>1.5) return vec3(pow(g,.92)*1.05,g*.96,pow(g,1.14)*.80);
  if(cmap>.5) return vec3(g);
  return vec3(g*.95,g*.99,min(1.,g*1.04+.012*smoothstep(.15,.7,g)));
}
void main(){ vec2 f=gl_FragCoord.xy-vp.xy; 
  if(mode>.5){ vec2 q=vec2(f.x/vp.z,1.-f.y/vp.w); float g=tone(texture(tm,q).x); float gap=q.x-sweep; if(gap>0.&&gap<.015) g=0.; o=vec4(chroma(g),1.); return; }
  float x=(f.x-vp.z*.5)/ppc,y=(vp.w-f.y)/ppc-.0; vec2 uv;
  if(pGeo.x<.5){ uv=vec2((x-y*pGeo.w)/pGeo.y*.5+.5,y/depth); }
  else { float sg=pGeo.z*cos(pGeo.y); vec2 q=vec2(x,y+sg); float r=length(q),a=atan(q.x,q.y); uv=vec2(a/pGeo.y*.5+.5,(r-pGeo.z)/depth); }
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){ o=vec4(0.,0.,0.,1.); return; }
  float e=min(min(uv.x,1.-uv.x)*res.x*.5,1.);
  float g=tone(texture(t0,uv).x)*e; vec3 c=chroma(g);
  ivec2 ti=min(ivec2(uv*res),ivec2(res)-1); 
  if(color>.5&&uv.x>box.x&&uv.x<box.z&&uv.y>box.y&&uv.y<box.w){ vec2 px=1.35/res; float v=0.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ v+=texture(t1,uv+vec2(i,j)*px).x; } v/=9.; 
    vec4 ct=texelFetch(t1,ti,0); float cid=ct.y,ck=ct.w;
    bool patent=cid!=39.&&(ck==7.||ck==8.||cid==15.||cid==16.||cid==18.||cid==19.||cid==20.||cid==25.||cid==33.||cid==56.);
    float thr=power>.5?vmax*.035:vmax*.065;
    float pMag=abs(v);
    if(power>.5&&patent&&g<.46){ float flowBase=ck==7.?vmax*.56:vmax*.36; vec2 sc=floor(uv*vec2(88.,130.)); float spk=fract(sin(dot(sc,vec2(127.1,311.7)))*43758.5453); float edgeFade=smoothstep(.46,.08,g); pMag=max(pMag,flowBase*edgeFade*(.76+.24*spk)); }
    float wF=smoothstep(thr,thr*1.65,pMag)*smoothstep(.68,.48,g);
    if(wF>.01){ vec3 cc;
      if(power>.5){ float p=clamp(pMag/(vmax*.72),0.,1.); cc=mix(mix(vec3(.42,.05,0.),vec3(.98,.38,.03),smoothstep(0.,.55,p)),vec3(1.,.92,.42),smoothstep(.45,1.,p)); }
      else { float topV=vmax*(1.-dopBase),botV=-vmax*(1.+dopBase),vw=mod(v-botV,2.*vmax)+botV;
        cc=vw>=0.?mix(vec3(.48,0.,0.),vec3(1.,.84,.22),clamp(vw/max(topV,1.),0.,1.)):mix(vec3(0.,.06,.54),vec3(.28,.90,1.),clamp(-vw/max(-botV,1.),0.,1.)); }
      c=mix(c,cc,wF*.94); } }
  if(tint>.5){
    vec4 tissue=texelFetch(t1,ti,0); float id=tissue.y;
    if(id>2.&&id!=40.&&id!=32.){
      // Fade isolated slice samples without moving the contour or changing the quiz buffer.
      vec2 stepUV=1./res;
      vec4 nearIds=vec4(texture(t1,uv+vec2(stepUV.x,0.)).y,texture(t1,uv-vec2(stepUV.x,0.)).y,
                        texture(t1,uv+vec2(0.,stepUV.y)).y,texture(t1,uv-vec2(0.,stepUV.y)).y);
      float coverage=dot(vec4(equal(nearIds,vec4(id))),vec4(.25));
      float edge=coverage>.1&&coverage<.9?1.:0.;
      vec3 colT=pal(id,tissue.w);
      c=mix(c,colT*(.68+.62*g),(tissue.w==1.?.22:.50)*coverage);
      c=mix(c,colT*1.25,.28*edge);
    }
  }
  o=vec4(c,1.); }`;
