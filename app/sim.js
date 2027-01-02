/* Sim: owns machine settings, probe pose, patient and needle, and turns them into one engine frame per tick. */
class Sim{
  constructor(canvas){ window.__sim=this; this.eng=new Engine(canvas); this.ph=new Phys(); this.t=0; this.last=0; this.slow=0; this.frames=0;
    this.m={gain:0,tgc:[0,0,0,0,0,0],freqs:{linear:10,curved:3.5,phased:3},dr:58,focusFrac:.5,cmap:0,frozen:false,color:false,power:false,mode:'b',mline:.5,gateD:.5,tint:false,vmax:60,dopBase:0,steer:0,probe:null,dual:null};
    this.sniff=0; this.legs=false; this.head=false; this.headTurn=false; this.female=false; this.hrOverride=0; this.spec=[]; this.beat=[]; this.vti=null; this.sweep=0; this.sweepLen=4; }
  load(k){ const s=SCENES[k]; this.key=k; this.sc=s; this.patient(this.pt); this.pose={...s.pose}; this.press=.0; this.depth=s.depth; this.freq=this.m.freqs[s.probe]; this.needle=null; this.wire=null; this.m.frozen=false; this.m.color=false; this.m.power=false; this.m.mode='b'; this.m.gain=0; this.m.dr=58; this.m.focusFrac=.5; this.m.tgc=[0,0,0,0,0,0]; this.m.dopBase=0; this.m.steer=0; this.m.probe=null; this.m.dual=null; this.legs=false; this.head=false; this.headTurn=false; this.ph.val=0; this.ph.flush=0; this.eng.fresh=true; this.eng.clearM(); this.trauma??=TRAUMA.neg; this.aorta??=AORTAS.normal; this.heart=patientHeart(this.heartOf(k),this.injured?this.trauma.hr:null); this.lung=LUNGS[this.trauma.lung||'normal']; this.vti=null; this.spec=[]; this.tent=null; this.m.vmax=k==='heart'?90:k==='radial'||k==='piv'?30:60; this.box=k==='heart'?[.25,.2,.8,.75]:[.2,.15,.8,.8]; this.pers=.35; }
  heartOf(){ return this.trauma.heart||'normal'; }
  /* choose the patient for a needle lesson; null is the average build */
  patient(p,target=this.ptTarget){ this.pt=p; this.ptTarget=target; body.fat=p?.fat||0; const s=SCENES[this.key]; this.sc=p?{...s,vessels:adapt(s.vessels,p,target)}:s; }
  get probeType(){ return this.m.probe||this.sc.probe; }
  get geo(){ const s=this.sc,pt=this.probeType;
    if(pt==='linear') return [0,s.probe==='linear'?s.half:2.0,0,Math.tan((this.m.steer||0)*RAD)];
    if(pt==='curved') return [1,s.probe==='curved'?s.half:.56,s.probe==='curved'?s.rad:5,0];
    return [1,s.probe==='phased'?s.half:.72,s.probe==='phased'?s.rad:1.1,0]; }
  layout(){
    const c=this.eng.cv,[sector,h,r,w]=this.geo,split=this.m.mode!=='b',dual=!!this.m.dual&&!split,H=split?Math.round(c.height*.58):c.height;
    const x0=dual?Math.floor(c.width/2):0,W=c.width-x0;
    const scale=this.displayScale||0,head=Math.min(34*scale,H*.22),foot=Math.min((split?8:26)*scale,H*.12);
    const dep=this.depth+r*(1-Math.cos(h)),wid=sector?2*(r+this.depth)*Math.sin(h):2*h+this.depth*Math.abs(w);
    const margin=Math.min(W*.09,sector?16*scale:34*scale);
    this.ppc=Math.min((H-head-foot)/dep,(W-2*margin)/wid);
    const hh=Math.round(this.ppc*dep);
    this.top=Math.round((H+head-foot-hh)/2);
    this.vp=[x0,c.height-this.top-hh,W,hh];
    this.vm=[0,0,c.width,Math.round(c.height*.38)];
  }
  toUV(px,py){ const[t,h,r,w]=this.geo,x=(px-(this.vp[0]+this.vp[2]/2))/this.ppc,y=(py-this.top)/this.ppc; if(!t) return[(x-y*w)/h*.5+.5,y/this.depth]; const g=r*Math.cos(h),R=Math.hypot(x,y+g); return[Math.atan2(x,y+g)/h*.5+.5,(R-r)/this.depth]; }
  toPx(u,d){ const[t,h,r,w]=this.geo; let x,y; if(!t){x=(u*2-1)*h+d*w;y=d}else{const a=(u*2-1)*h;x=Math.sin(a)*(r+d);y=Math.cos(a)*(r+d)-r*Math.cos(h)} return[this.vp[0]+this.vp[2]/2+x*this.ppc,this.top+y*this.ppc]; }
  /* world point -> in-plane px and signed distance off the plane */
  project(p){ const b=this.basis,q=V3.sub(p,b.o),x=V3.dot(q,b.l),z=V3.dot(q,b.a),el=V3.dot(q,b.e),[t,h,r,w]=this.geo; let u,d; if(!t){u=(x-z*w)/h*.5+.5;d=z}else{const R=Math.hypot(x,z+r);u=Math.atan2(x,z+r)/h*.5+.5;d=R-r} return{u,d,el,px:this.toPx(u,d),in:u>=0&&u<=1&&d>=0&&d<=this.depth}; }
  world(u,d){ const b=this.basis,[t,h,r,w]=this.geo; if(!t) return V3.add(V3.add(b.o,b.l,(u*2-1)*h+d*w),b.a,d); const a=(u*2-1)*h; return V3.add(V3.add(b.o,b.l,Math.sin(a)*(r+d)),b.a,Math.cos(a)*(r+d)-r); }
  tick(dt){ const m=this.m,s=this.sc; if(!m.frozen){ this.t+=dt; const h=this.key==='heart'?this.heart:{hr:72}; this.ph.step(dt,this.key==='heart'?h.hr:72,this.key==='lung'||FLANK[this.key]?16:14,0,this.legs); this.sweep=(this.sweep+dt/this.sweepLen)%1; }
    this.basis=basisOf(this.pose,s.skin); this.vs=this.ph.vessels(this.key==='aorta'?{...s,vessels:aortaTubes(this.aorta)}:s,this.press,this.head,this.key,{headTurn:this.headTurn});
    const P=this.key==='heart'?this.ph.heart(this.heart):this.key==='lung'?this.ph.lung(this.lung):this.key==='aorta'?this.ph.aorta(this.aorta):FLANK[this.key]?this.ph.fast(this.trauma,this.key,{bladder:this.key==='pelvis'&&this.bladder?bladderShape(this.bladder.ml):null,female:this.key==='pelvis'&&this.female}):new Float32Array(32); this.P=P; if(this.preFrame) this.preFrame(dt);
    this.layout(); const pt=this.probeType,lin=pt==='linear',n=this.needle;
    const airK=pt!=='phased'?clamp(1-this.press/.12,0,1):0, rLift=clamp((Math.abs(this.pose.rock)-28)/17,0,1)*airK, tLift=clamp((Math.abs(this.pose.tilt)-42)/18,0,1)*airK;
    const contact=[this.pose.rock>28?rLift*.36:tLift*.14,this.pose.rock<-28?rLift*.36:tLift*.14];
    { const l=n?n.len:0,k=lin&&s.half<1.5?.4:1; this.tug=clamp((this.tug||0)*Math.exp(-dt/.16)+(l-(this.len0??l))*.45,-.09*k,.09*k); this.len0=l; }
    this.eng.frame({scene:this.key,basis:this.basis,geo:this.geo,depth:this.depth,time:this.t,press:this.press,freq:this.freq,P,vessels:this.vs,tent:this.tent&&[...this.tent.p,this.tent.a],tentDir:this.tent&&this.tent.d,tug:n&&Math.abs(this.tug)>.001?V3.mul(n.dir,this.tug):null,puls:this.ph.pulse(),fatL:fatLayer(this.key),
      needle:n&&n.len>.02?{a:n.entry,b:V3.add(n.entry,n.dir,n.len)}:null,wire:this.wireNow(),slice:lin?.075:.2,focus:this.depth*(m.focusFrac??.5),gain:m.gain,lat:(lin?1.36:pt==='phased'?1.9:1.55)*this.eng.W/224,ax:clamp((lin?1.12:1.52)*Math.sqrt((lin?10:3.2)/this.freq)*this.eng.H/512,.78,2.4),pers:this.pers,dr:m.dr,tgc:m.tgc,contact,frozen:m.frozen,
      mode:m.mode==='m'?'m':'b',mline:m.mline,sweep:this.sweep,ppc:this.ppc,vp:this.vp,vm:this.vm,color:m.color,power:m.power,cmap:m.cmap||0,vmax:m.vmax,dopBase:m.dopBase||0,tint:m.tint,box:this.box});
    if(this.wire&&this.wireT<1) this.wireT=Math.min(1,this.wireT+dt/1.5); this.frames++; }
  /* the wire as far as it has been pushed */
  wireNow(){ const w=this.wire; if(!w||!(this.wireT<1)) return w; const P=[0,1,2,3,4,5].map(i=>[...w.slice(i*3,i*3+3)]),L=P.slice(1).map((p,i)=>Math.hypot(...V3.sub(p,P[i]))),all=L.slice(1).reduce((a,b)=>a+b),e=1-(1-this.wireT)**2; let left=L[0]+all*e; const o=[...P[0]]; let last=P[0]; for(let i=0;i<5;i++){ const f=Math.min(1,left/(L[i]||1)); if(left>0) last=V3.add(P[i],V3.sub(P[i+1],P[i]),f); left-=L[i]; if(left<0) left=0; o.push(...last); } return new Float32Array(o); }
}
