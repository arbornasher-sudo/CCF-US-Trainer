{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(){try{return JSON.parse(localStorage.getItem('ust1'))||{}}catch{return{}}},set(v){try{localStorage.setItem('ust1',JSON.stringify(v))}catch{}}};
const saved=Object.assign({done:{},viewed:{},far:{},farSkips:{},streak:{},log:[],hotkeys:true},store.get());
const record=o=>{saved.log.push({d:Date.now(),id:mod.id,test:exam?1:0,...o});if(saved.log.length>600)saved.log.shift();store.set(saved)};
let sim,mod,step=0,hold=0,drag=null,hover=null,hoverName='',hoverT=0,kase=null,ready=false,report=null,ivl=[],last=0,resized=false,answered=null,exam=false,examAsk=0,begun=0,skips=0,quiz=null,guide=false,cutaway=false,anon=false,snap=false,copySnap=false,postCheck=null,dntt=null,refOn=false,tour=null,pressLocked=false,spaceHeld=false,srGuideLast=0,srGuideTxt='',srTipState='',seenWins=new Set(),calFocusEnd=0;
const cine=[],CINE_MAX=32; let cineIdx=-1,cinePlay=false,cineLast=0;
const ov=$('ov'),map=$('map'),gl=$('gl');
/* more: said by screen readers only */
const toast=(t,bad,more)=>{const e=$('toast');e.setAttribute('role',bad?'alert':'status');e.setAttribute('aria-live',bad?'assertive':'polite');e.textContent=t;if(more){const s=document.createElement('span');s.className='sr-only';s.textContent=' '+more;e.append(s)}e.className=bad?'on bad':'on';window.ANIM?.toast?.(e,bad);clearTimeout(toast.t);toast.t=setTimeout(()=>{e.classList.remove('on');toast.t=setTimeout(()=>{e.className='';e.textContent=''},250)},bad?5200:2800)};
/* the phone tabs. Only on phones are the panels tab panels: on wider screens all of them show, as named sections */
const phone=matchMedia('(max-width:640px)'),mtabs=[...document.querySelectorAll('#mobTabs [data-mtab]')];
const setMTab=tab=>{ document.body.dataset.mtab=tab; mtabs.forEach(b=>{ b.setAttribute('aria-selected',b.dataset.mtab===tab); b.tabIndex=b.dataset.mtab===tab?0:-1; }); };
const setPanels=()=>mtabs.forEach(b=>{ const e=$(b.getAttribute('aria-controls')); if(phone.matches){ e.setAttribute('role','tabpanel'); e.setAttribute('aria-labelledby',b.id); } else { e.removeAttribute('role'); e.removeAttribute('aria-labelledby'); } });
phone.addEventListener('change',setPanels); setPanels(); setMTab('probe');
$('mobTabs').onkeydown=e=>{ const n=mtabs.length,i=mtabs.indexOf(document.activeElement),k={ArrowRight:(i+1)%n,ArrowLeft:(i+n-1)%n,Home:0,End:n-1}[e.key]; if(i<0||k==null) return; e.preventDefault(); setMTab(mtabs[k].dataset.mtab); mtabs[k].focus(); };
/* Keyboard focus. When a redraw removes, hides or disables the control in use, focus goes to the first usable one of these selectors, never to the top of the page.
   Focus that is somewhere else is left alone, and nothing scrolls. */
const usable=e=>!!e&&!e.disabled&&e.getClientRects().length>0;
function focusFirst(list){ for(const q of [...list,'#lessonBody h2','#nowbar']){ const e=[...document.querySelectorAll(q)].find(usable); if(e){ e.focus({preventScroll:true}); return; } } }
/* A browser may already have dropped the focus of a control that was just hidden, so the last one is remembered until the pointer is used. */
let lastFocus=null; document.addEventListener('focusin',e=>{lastFocus=e.target}); document.addEventListener('pointerdown',()=>{lastFocus=null},true);
function refocus(...list){ const a=document.activeElement; if(lastFocus&&!usable(lastFocus)&&(a===document.body||a===lastFocus)) focusFirst(list); }
function redraw(el,html,...list){ const a=document.activeElement,had=a!==el&&el.contains(a),d=had&&Object.entries(a.dataset)[0],q=!had?null:a.id?'#'+CSS.escape(a.id):d?`[data-${d[0].replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${CSS.escape(d[1])}"]`:null;
  el.innerHTML=html; if(!had) return; const e=q&&el.querySelector(q); if(usable(e)) e.focus({preventScroll:true}); else focusFirst(list); }
/* on wide screens the tuning panel opens over the 3D view, in the top layer so that no column can clip it. Browsers without popover show it over the image. */
const setTune=open=>{ const p=$('tuning'),b=$('tuneBtn'); if(!p||!b) return; p.removeAttribute('popover'); p.removeAttribute('style'); p.hidden=!open; b.setAttribute('aria-expanded',!!open);
  if(open&&innerWidth>1180&&p.showPopover){ const r=$('probe').getBoundingClientRect(); p.setAttribute('popover','manual'); p.showPopover(); Object.assign(p.style,{left:r.left+8+'px',top:r.top+8+'px',width:Math.min(398,r.width-16)+'px',maxHeight:r.height-16+'px'}); } };
addEventListener('resize',()=>{ if(!$('tuning').hidden) setTune(true); });
const cm=(x,d=1)=>x.toFixed(d)+' cm';
/* Web Audio synthesizer for PW Doppler flow sound (muted until toggled by user) */
const dopAudio=(()=>{ let ctx=null,gain=null,bp=null,lp=null,on=false;
  function start(){ if(!ctx){ const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false; ctx=new AC(); const len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0); for(let i=0;i<len;i++) d[i]=Math.random()*2-1; const src=ctx.createBufferSource(); src.buffer=buf; src.loop=true; bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=320; bp.Q.value=2.8; lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=1800; gain=ctx.createGain(); gain.gain.value=0; src.connect(bp); bp.connect(lp); lp.connect(gain); gain.connect(ctx.destination); src.start(); } if(ctx.state==='suspended') ctx.resume(); on=true; return true; }
  function set(v,active){ if(!ctx||!gain) return; const t=ctx.currentTime; if(!on||!active||Math.abs(v)<1){ gain.gain.setTargetAtTime(0,t,.04); return; } const spd=Math.abs(v),freq=clamp(150+spd*14,150,1650),g=clamp(spd/55,.04,1)*.22; bp.frequency.setTargetAtTime(freq,t,.03); bp.Q.setTargetAtTime(v>=0?3.2:2.1,t,.04); gain.gain.setTargetAtTime(g,t,.03); }
  function toggle(){ on=!on; if(on&&!start()) on=false; if(!on) set(0,false); return on; }
  function mute(){ if(on){ on=false; set(0,false); } }
  return {toggle,set,mute,get on(){return on}};
})();
function clearCine(){ cine.length=0; cineIdx=-1; cinePlay=false; $('cinebar').hidden=true; }
function captureCine(){ if(sim.m.frozen||sim.m.mode!=='b'||sim.m.dual||!gl.width||gl.width<10) return; const w=Math.min(gl.width,640),h=Math.max(2,Math.round(w*gl.height/gl.width));
  const c=cine.length<CINE_MAX?document.createElement('canvas'):cine.shift(); if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  c.getContext('2d').drawImage(gl,0,0,w,h); cine.push(c); cineIdx=cine.length-1; }
function syncCine(){ const bar=$('cinebar'),show=sim.m.frozen&&!quiz&&sim.m.mode==='b'&&!sim.m.dual&&cine.length>1; bar.hidden=!show; if(!show){ cinePlay=false; return; }
  const pos=$('cinePos'); pos.max=cine.length-1; pos.value=cineIdx; $('cineO').textContent=`${cineIdx+1}/${cine.length}`;
  const pb=$('cinePlay'); pb.setAttribute('aria-pressed',cinePlay); pb.textContent=cinePlay?'Pause':'Play'; }

/* ---------- questions the lessons ask about the current state ---------- */
Object.assign(Sim.prototype,{
 targetV(){ const n=mod.targets?.[this.key]||mod.target; return this.vs?.find(v=>n?v.name===n:v.target); },
 crossing(v){ let best=null; for(let t=Math.max(v.t[0],-8);t<=Math.min(v.t[1],8);t+=.05){ const q=this.project(vesselPoint(v,t)),e=Math.abs(q.el); if(!best||e<Math.abs(best.el)) best={...q,t}; } return best; },
 centred(long){ const v=this.targetV(); if(!v) return false; const along=Math.abs(V3.dot(v.d,this.basis.l)); if(long){ if(along<.84) return false; let a=1,b=0; for(let t=-6;t<=6;t+=.1){ const q=this.project(vesselPoint(v,t)); if(q.in&&Math.abs(q.el)<v.rx*.75){a=Math.min(a,q.u);b=Math.max(b,q.u)} } return b-a>.6; } const q=this.crossing(v); return along<.55&&q.in&&Math.abs(q.el)<.1&&q.u>.34&&q.u<.66; },
 inView(){ const v=this.targetV(); if(!v) return false; if(mod.plane==='in') return this.centred(true); const q=this.crossing(v); return Math.abs(q.el)<.2&&q.in; },
 flowInTarget(){ const v=this.targetV(); return this.centred(true)&&Math.abs(V3.dot(v.d,this.basis.a))>.16||this.centred()&&Math.abs(V3.dot(v.d,this.basis.a))>.2; },
 match(k){ const b=this.basis,T=basisOf(VIEWS[k].pose,this.sc.skin),an=(p,q)=>Math.acos(clamp(V3.dot(p,q),-1,1))/RAD; return Math.exp(-((an(b.a,T.a)/22)**2+(an(b.l,T.l)/30)**2+(V3.len(V3.sub(b.o,T.o))/4)**2)); },
 calCm(){ const c=this.cal; return c?Math.hypot(c[2]-c[0],c[3]-c[1])/this.ppc:0; },
 calNear(v,tol){ return !!(this.cal&&v&&!drag&&this.m.mode==='b'&&Math.abs(this.calCm()-v)<tol); },
 /* how much of the picture shows each named structure, read a few times a second */
 sees(re,min=60){ const t=performance.now(); if(!this.seen||t-this.seen.t>350||this.seen.k!==this.key){ const o=this.eng.ids(),W=this.eng.W,H=this.eng.H,c={}; for(let y=2;y<H;y+=4)for(let x=2;x<W;x+=4){ const n=nameOf(Math.round(o[(y*W+x)*4+1])); if(n) c[n]=(c[n]||0)+1; } this.seen={t,k:this.key,c,n:W*H/16}; } let s=0; for(const k in this.seen.c) if(re.test(k)) s+=this.seen.c[k]; return s/this.seen.n*7168>min; },
 lineOnLung(){ return [1.6,2.2,2.8,3.4,4,5].some(d=>this.eng.probe(this.m.mline,d/this.depth).reflector===10); }
});

/* ---------- needle and wire ---------- */
const nset={ang:45,stand:1.5,off:0,aim:0};
const newStats=()=>({t:performance.now(),redir:0,peak:0,art:0,post:0,lung:0,nerve:0,bone:0,adv:0,vis:0,path:[],minAngAfterFlash:90,flashed:false});
function logTip(p,vis){ const S=sim.stats,P=S.path; if(!P) return; const last=P[P.length-1]; if(!last||Math.hypot(p[0]-last.p[0],p[1]-last.p[1],p[2]-last.p[2])>.08){ P.push({p:[...p],vis:!!vis}); if(P.length>140) P.shift(); } }
function needleCrossing(){ const n=sim.needle,b=sim.basis; if(!n||!b||n.len<.05) return null; const e0=V3.dot(V3.sub(n.entry,b.o),b.e),de=V3.dot(n.dir,b.e),tCross=Math.abs(de)>1e-4?-e0/de:-1; const inSeg=tCross>=0&&tCross<=n.len,past=inSeg?n.len-tCross:0,q=sim.project(n.tip); return {inSeg,past,tCross,tipInBeam:tipSeen(q)&&(!inSeg||past<=.16),shaftIn:inSeg&&sim.project(V3.add(n.entry,n.dir,tCross)).in}; }
/* what to say and highlight for the needle now: the one source for the needle panel, the phone buttons and the label on the image */
function needleGuide(){ const n=sim.needle,len=n?n.len:0,tip=tipState({plane:mod.plane,crossing:needleCrossing(),seen:!!n&&len>=.05&&tipSeen(sim.project(n.tip))}),fault=sim.wire?null:worstFault((n?.faults||[]).filter(f=>!f.quiet));
  return {tip,fault,action:primaryAction({exam,step,wire:!!sim.wire,confirmed:sim.confirmed,fault,inTarget:!!sim.tipIn?.target,inVessel:!!sim.tipIn,len,press:sim.press,tip:tip.state,ahead:!!n&&len>=.05&&tip.state==='seen'&&targetAhead(n)})}; }
/* does the needle's line meet the target vessel before the pleura, bone, a nerve or another artery? */
function targetAhead(n){ const T=sim.targetV(); if(!T) return false; for(let l=n.len;l<=mod.max;l+=.04){ const p=V3.add(n.entry,n.dir,l),z=squash(sim.key,sim.press,p[2]); if(vesselDist(T,p)<0) return true; if(sim.sc.solid?.([p[0],p[1],z])||(mod.nerves||[]).some(e=>nerveDist(e,[p[0],p[1],z])<0)||sim.vs.some(v=>v.art&&v.name!==T.name&&vesselDist(v,p)<0)) return false; } return false; }
function debriefSvg(){ const S=sim.stats,T=sim.targetV(); if(!S?.path?.length||!T) return '';
  const long=mod.plane==='in',side=V3.norm(V3.cross(T.d,[0,0,1])),o=T.a;
  const to2=p=>{ const q=V3.sub(p,o); return [long?V3.dot(q,T.d):V3.dot(q,side),p[2]]; };
  const pts=S.path.map(k=>({...k,xy:to2(k.p)}));
  const xs=[0,...pts.map(k=>k.xy[0]),...sim.vs.map(v=>to2(v.a)[0])];
  const zs=[0,T.a[2]+T.rz*2,...pts.map(k=>k.xy[1])];
  const xMin=Math.min(...xs)-1.1,xMax=Math.max(...xs)+1.1,zMax=Math.max(sim.depth*.85,...zs)+.45,W=280,H=136;
  const X=x=>14+(x-xMin)/(xMax-xMin||1)*(W-28),Y=z=>16+clamp(z/zMax,0,1)*(H-26),sx=(W-28)/(xMax-xMin||1),sy=(H-26)/zMax;
  let shapes=`<line x1="8" y1="${Y(0)}" x2="${W-8}" y2="${Y(0)}" stroke="#6e9ab0" stroke-width="1.4" stroke-dasharray="4 3"/>`;
  shapes+=`<text x="12" y="12" fill="#87a9ba" font-size="9.5" font-family="Barlow,sans-serif">Skin surface (${long?'long-axis':'cross-section'} debrief)</text>`;
  for(const v of sim.vs){ const[cx,cz]=to2(v.a); const col=v.art?'#ef4444':'#3b82f6',fill=v.art?'rgba(239,68,68,0.22)':'rgba(59,130,246,0.22)';
    if(long){ shapes+=`<rect x="12" y="${Y(cz-v.rz).toFixed(1)}" width="${W-24}" height="${Math.max(4,v.rz*2*sy).toFixed(1)}" rx="3" fill="${fill}" stroke="${col}" stroke-width="${v.name===T.name?1.8:1}"/>`; }
    else { shapes+=`<ellipse cx="${X(cx).toFixed(1)}" cy="${Y(cz).toFixed(1)}" rx="${Math.max(3,v.rx*sx).toFixed(1)}" ry="${Math.max(3,v.rz*sy).toFixed(1)}" fill="${fill}" stroke="${col}" stroke-width="${v.name===T.name?1.8:1}"/>`; } }
  for(const e of mod.nerves||[]){ const[cx,cz]=to2(e.d?vesselPoint(e,(o[1]-e.a[1])/e.d[1]):[e[0],o[1],e[1]]); shapes+=`<circle cx="${X(cx).toFixed(1)}" cy="${Y(cz).toFixed(1)}" r="${Math.max(2.5,(e.d?e.rx:e[2])*sx).toFixed(1)}" fill="rgba(255,210,77,0.28)" stroke="#ffd24d" stroke-width="1"/>`; }
  for(let i=1;i<pts.length;i++){ const a=pts[i-1],b=pts[i]; shapes+=`<line x1="${X(a.xy[0]).toFixed(1)}" y1="${Y(a.xy[1]).toFixed(1)}" x2="${X(b.xy[0]).toFixed(1)}" y2="${Y(b.xy[1]).toFixed(1)}" stroke="${b.vis?'#6ee7b7':'#ff8447'}" stroke-width="2.2" ${b.vis?'':'stroke-dasharray="3 2.5"'} stroke-linecap="round"/>`; }
  const end=pts[pts.length-1]; shapes+=`<circle cx="${X(end.xy[0]).toFixed(1)}" cy="${Y(end.xy[1]).toFixed(1)}" r="3.4" fill="#fff" stroke="#0b1318" stroke-width="1.2"/>`;
  return `<div class="debrief"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Needle tip trajectory debrief">${shapes}</svg><div class="debrief-leg"><span><i class="lg-vis"></i>Tip in beam</span><span><i class="lg-off"></i>Tip off beam</span></div></div>`; }
function placeNeedle(){ // before the skin is broken the needle rides with the probe
  const b=sim.basis,half=sim.sc.half,a=nset.ang*RAD,s=nset.aim*RAD; let base,fwd;
  if(mod.plane==='in'){ base=V3.add(V3.add(b.o,b.l0,-(half+nset.stand)),b.e0,nset.off); fwd=V3.add(V3.mul(b.l0,Math.cos(s)),b.e0,Math.sin(s)); }
  else { base=V3.add(V3.add(b.o,b.e0,-nset.stand),b.l0,nset.off); fwd=V3.add(V3.mul(b.e0,Math.cos(s)),b.l0,Math.sin(s)); }
  const n=sim.needle; if(!n||n.len<.05) sim.needle={entry:[base[0],base[1],0],len:n?n.len:0,fwd,in:{},ev:{}}; 
  const N=sim.needle; if(N.len>=.05&&mod.plane) { const f0=N.fwd0||(N.fwd0=N.fwd),aim0=N.aim0??(N.aim0=nset.aim),r=(nset.aim-aim0)*RAD*(mod.plane==='in'?1:-1); N.fwd=[f0[0]*Math.cos(r)-f0[1]*Math.sin(r),f0[0]*Math.sin(r)+f0[1]*Math.cos(r),0]; } else { N.fwd0=null; N.aim0=undefined; }
  N.dir=V3.norm([N.fwd[0]*Math.cos(a),N.fwd[1]*Math.cos(a),Math.sin(a)]); N.tip=V3.add(N.entry,N.dir,N.len);
}
const tipSeen=q=>Math.abs(q.el)<.2&&q.in;
/* a mistake: say it once, and keep it on screen until it is corrected. key is the event to forget then, so the same mistake is reported again */
function slip(n,kind,name,key){ const f=newFault(kind,n.len,name); f.key=key; (n.faults||(n.faults=[])).push(f); toast(f.text,1); }
/* The vessel can also come back to a still needle, when the probe is let up or the vein swells. A back wall mistake is then only quiet: it shows again if the vessel leaves the tip behind, and it is over when the needle next moves */
function settle(n){ if(!n.faults?.length) return; const T=sim.targetV(),o={len:n.len,inTarget:!!sim.tipIn?.target}; n.faults=n.faults.filter(f=>{ if(f.kind==='post'&&n.len>=.05){ if(o.inTarget) f.quiet=true; else if(f.quiet&&vesselDist(T,n.tip)>.03) f.quiet=false; return true; } const done=faultDone(f,o); if(done&&f.key) delete n.ev[f.key]; return !done; }); }
/* the needle moves on from inside the vessel: the next back wall puncture is a new one */
function moveOn(n){ if(!n.faults?.some(f=>f.quiet)) return; n.faults=n.faults.filter(f=>!f.quiet); n.in[sim.targetV().i]='in'; }
/* pulling back from a to b: which vessels the tip is in again, and which it has left by the way it came */
function backOut(n,a,b){ for(let l=a;l>b;){ l=Math.max(b,l-.04); const p=V3.add(n.entry,n.dir,l); for(const v of sim.vs){ const st=n.in[v.i]; if(!st) continue; const D=vesselDist(v,p); if(D<0){ n.in[v.i]='in'; if(st==='through'&&v.name===sim.targetV().name&&n.faults) n.faults=n.faults.filter(f=>f.kind!=='post'); } else if(st==='in'&&D>.03) n.in[v.i]=''; } } }
/* distance from p to the edge of a nerve: a tube from NERVES in scenes.js, or [x, depth, radius] */
const nerveDist=(e,p)=>e.d?vesselDist(e,p):Math.hypot(p[0]-e[0],p[2]-e[1])-e[2];
/* what the tip meets at p; true when bone or cartilage stops it. side: the needle is being swung, not pushed */
function touch(n,p,side){ const S=sim.stats,nz=squash(sim.key,sim.press,p[2]),sol=sim.sc.solid&&sim.sc.solid([p[0],p[1],nz]),q=sim.project(p);
  if(sol==='lung'){ if(!n.ev.lung){n.ev.lung=1;S.lung++;slip(n,'lung')} }
  else if(sol){ if(!n.ev.bone){n.ev.bone=1;S.bone++;slip(n,'hard',sol==='trachea'?'the windpipe':sol==='bone'?'bone':'the '+sol,'bone')} return true; }
  (mod.nerves||[]).forEach((e,i)=>{ if(nerveDist(e,[p[0],p[1],nz])<0&&!n.ev['n'+i]){ n.ev['n'+i]=1; S.nerve++; slip(n,'nerve','','n'+i); } });
  for(const v of sim.vs){ const D=vesselDist(v,p),lim=Math.min(v.art?.1:.13,v.rz*.45),st=n.in[v.i],T=sim.targetV();
    if(!st&&D<-lim*.85){ n.in[v.i]='in'; if(v.name!==T.name&&v.art){ S.art++; slip(n,'art',v.name.toLowerCase()) } }
    if(n.in[v.i]==='in'&&D<0&&tipSeen(q)&&v.name===T.name) S.entry=true;
    if(st==='in'&&D>.03){ if(side){ n.in[v.i]=''; if(v.name===T.name) toast('The tip has slipped out of the vessel.',1); } else { n.in[v.i]='through'; if(v.name===T.name){S.post++;slip(n,'post')} } } }
  return false; }
/* change the angle to the skin and the aim; once the needle is in, the tip sweeps through the tissue on the way */
function aimNeedle(ang,aim){ const n=sim.needle; if(!n||sim.wire) return; moveOn(n); const A0=nset.ang,B0=nset.aim,A=clamp(ang,10,80),B=clamp(aim,-25,25),set=t=>{ nset.ang=A0+(A-A0)*t; nset.aim=B0+(B-B0)*t; placeNeedle(); };
  if(n.len<.05){ set(1); refresh(); return; }
  const S=sim.stats,inT=sim.tipIn?.target,way=n.len*Math.hypot(A-A0,B-B0)*RAD,k=Math.max(1,Math.ceil(way/.02)); let i=1,p0=n.tip; for(;i<=k;i++){ set(i/k); if(touch(n,n.tip,true)){ set((i-1)/k); break; } }
  n.sw=(n.sw||0)+Math.hypot(...V3.sub(n.tip,p0)); if(n.sw>.3&&!n.swept&&!inT){ n.swept=true; S.redir++; toast('The tip is cutting sideways through tissue. Withdraw to just under the skin before you change direction.',1); }
  refresh(); }
/* point the needle along a scene direction */
function pointNeedle(a){ const n=sim.needle,h=Math.hypot(a[0],a[1]),w=mod.plane==='in'?1:-1,f=Math.atan2(n.fwd[1],n.fwd[0])-w*nset.aim*RAD; let s=wrapA((Math.atan2(a[1],a[0])-f)/RAD),ang=Math.atan2(a[2],h)/RAD; if(Math.abs(s)>90){ ang=80; s=nset.aim; } else if(h<.12) s=nset.aim; aimNeedle(ang,w*s); }
/* put the entry point at a spot on the skin; it stays on the needle's side of the probe */
function enterAt(x,y){ const b=sim.basis,d=[x-b.o[0],y-b.o[1],0],L=V3.dot(d,b.l0),E=V3.dot(d,b.e0),inn=mod.plane==='in'; nset.stand=clamp(inn?-L-sim.sc.half:-E,+$('stand').min,+$('stand').max); nset.off=clamp(inn?E:L,-sim.sc.half,sim.sc.half); placeNeedle(); refresh(); }
function moveNeedle(to){ const n=sim.needle,S=sim.stats; if(!n||sim.wire) return; to=clamp(to,0,mod.max); const d=to-n.len; if(d) moveOn(n);
  if(d<0){ if(S.peak-to>.3) n.back=true; backOut(n,n.len,to); n.len=to; settle(n); if(to<.05){n.in={};n.ev={}} placeNeedle(); refresh(); return; }
  if(n.back&&d>0){ S.redir++; n.back=false; S.peak=n.len; }
  n.sw=0; n.swept=false;
  for(let l=n.len;l<to;){ l=Math.min(to,l+.012); const p=V3.add(n.entry,n.dir,l); if(touch(n,p)){ n.len=l-.02; break; } n.len=l; const q=sim.project(p),seen=tipSeen(q); S.adv+=.012; if(seen) S.vis+=.012; logTip(p,seen); }
  S.peak=Math.max(S.peak,n.len); placeNeedle(); refresh(); }
function needleState(){ sim.tent=null; sim.tipIn=null; const n=sim.needle; if(!n||n.len<.05) return; const p=n.tip; let best=0;
  for(const v of sim.vs){ const D=vesselDist(v,p); if(D<0){ if(n.in[v.i]) sim.tipIn=v; else if(-D>best){ best=-D; sim.tent={p,a:Math.min(-D+.02,.16),d:n.dir}; } } }
  if(sim.tipIn){ const T=sim.targetV(); sim.tipIn={...sim.tipIn,target:sim.tipIn.name===T.name}; if(sim.tipIn.target&&sim.stats){ sim.stats.flashed=true; sim.stats.minAngAfterFlash=Math.min(sim.stats.minAngAfterFlash,nset.ang); } }
  settle(n); }
function threadWire(){ const v=sim.tipIn,n=sim.needle; if(!v){ toast('No blood return. Get the tip into the vessel first.',1); return; } const s=v.art?-1:1,k=sim.key==='radial'?.4:1,t0=V3.dot(V3.sub(n.tip,v.a),v.d);
  if(v.target&&tipSeen(sim.project(n.tip))) sim.stats.entry=true;
  sim.wire=new Float32Array([n.entry,n.tip,...[.8,2.4,4.5,8].map(d=>vesselPoint(v,t0+s*d*k))].flat()); sim.wireT=calm.matches?1:0; sim.wireV=v; toast('Wire advanced without resistance.'); refresh(); }
function wireSeen(){ if(!sim.wire) return false; const P=[]; for(let i=1;i<6;i++) P.push([...sim.wire.slice(i*3,i*3+3)]); for(let i=0;i<4;i++) for(let f=i?0:.4;f<=1;f+=.1){ const q=sim.project(V3.add(V3.mul(P[i],1-f),P[i+1],f)); if(q.in&&Math.abs(q.el)<.09) return true; } return false; }
function confirmWire(){ if(!wireSeen()){ toast('The wire inside the vessel is not in this image. Slide the probe along the vessel to find it.',1); return; }
  if(!sim.wireV.target){ sim.stats.wrong=1; toast(`Look again. This wire is in the ${sim.wireV.name.toLowerCase()}. Do not dilate. Remove it and hold pressure.`,1); sim.wire=null; moveNeedle(0); return; }
  sim.confirmed=true; const S=sim.stats,vis=S.adv?S.vis/S.adv:0,clean=!S.redir&&!S.art&&!S.post&&!S.lung&&!S.nerve&&!S.bone&&!S.wrong&&S.entry&&!sim.pt?.clot; saved.streak[mod.id]=clean?(saved.streak[mod.id]||0)+1:0; store.set(saved);
  const secs=Math.round((performance.now()-S.t)/1000); record({pt:sim.pt?.key||'average',clean:clean?1:0,s:secs,redir:S.redir,art:S.art,post:S.post,lung:S.lung,nerve:S.nerve,vis:Math.round(vis*100)});
  report={clean,note:sim.pt&&sim.pt.note,svg:debriefSvg(),postChecks:['ij','subclavian','subclavianshort'].includes(mod.id),hadLung:!!S.lung,rows:[['Time',secs+' s'],...(sim.pt?.clot?[['Clot in the vein noticed','No',1]]:[]),['Needle redirections',S.redir,S.redir],['Tip seen inside the vessel before the wire',S.entry?'Yes':'No',!S.entry],['Tip in view during the whole advance',Math.round(vis*100)+'%'],...(mod.id==='radial'?[['Flattened to ≤20° after flash',S.minAngAfterFlash<=22?'Yes':'No (flatten before threading)',0]]:[]),['Wrong artery punctures',S.art,S.art],['Back wall punctures',S.post,S.post],...(sim.sc.solid&&(sim.key==='ij'||sim.key==='subclav')?[['Pleura punctures',S.lung,S.lung]]:[]),...(mod.nerves?[['Nerve contacts',S.nerve,S.nerve]]:[])]}; lesson(); refresh(); }
function resetNeedle(){ sim.needle=null; sim.wire=null; sim.confirmed=false; sim.stats=newStats(); dntt=null; if(mod.kind==='line'){ Object.assign(nset,{ang:mod.angle,stand:mod.stand,off:0,aim:0}); placeNeedle(); } }

/* ---------- module loading ---------- */
function load(id,at=0){ mod=MODULES.find(m=>m.id===id)||MODULES[0]; step=at; skips=at?saved.farSkips[mod.id]||0:0; askExam(false); hover=null; hold=0; report=null; kase=null; answered=null; ready=false; postCheck=null; dntt=null; refOn=false; pressLocked=false; seenWins=new Set([mod.scene]); setTune(false); $('refCard').hidden=true; dopAudio.mute(); clearCine(); $('wait').hidden=false;
  P3.reset(...(mod.kind==='line'&&mod.scene!=='subclav'?[mod.scene==='ij'?-34:34,44]:[undefined,undefined,mod.scene])); sim.trauma=TRAUMA.neg; sim.injured=mod.kind==='fast'; sim.aorta=AORTAS.normal; sim.bladder=mod.kind==='bladder'?BLADDERS.mod:null; sim.bCalc={w:0,d:0,l:0}; sim.ivcCalc=[]; sim.cals=[]; sim.dvt=mod.kind==='dvt'?DVTS.normal:null; sim.shock=mod.kind==='rush'?SHOCKS.hypo:null; sim.pt=null; sim.ptTarget=mod.target; anon=false; quiz=null; quizBox(); begun=performance.now(); sim.load(mod.scene); if(mod.kind==='rush'){ const sh=SHOCKS.hypo; sim.heart=patientHeart(sh.heart,sh.hr); sim.lung=LUNGS[sh.lung]; sim.trauma=TRAUMA[sh.trauma]; } sim.ecgHist=[]; G=null; sim.cal=null; sim.measure=false; if(mod.px) sim.pose.x=mod.px; if(mod.pose) Object.assign(sim.pose,mod.pose); if(mod.kind==='basics') { sim.m.gain=-15; sim.depth=8; }
  if(mod.start){ sim.pose={...VIEWS[mod.start].pose}; sim.pose.x+=1; sim.pose.rot-=25; sim.depth=VIEWS[mod.start].depth; } else if(mod.id==='heart'||mod.kind==='rush'){ sim.pose.rot-=35; sim.pose.y-=.8; sim.pose.x+=.6; }
  begin(); sim.basis=basisOf(sim.pose,sim.sc.skin); resetNeedle();
  if(!saved.toured&&mod.id==='basics'&&!exam) startTour(); else { tour=null; syncTour(); }
  $('depth').max=sim.sc.maxD; $('depth').min=sim.key==='radial'||sim.key==='piv'?1:2; $('len').max=mod.max||7; $('stand').max=sim.key==='radial'||sim.key==='piv'?1.8:4; $('off').min=-(sim.sc.half);$('off').max=sim.sc.half; $('standL').textContent='Probe gap';
  $('needle').hidden=$('nfine').hidden=mod.kind!=='line'; $('stage').classList.remove('ready'); patients(); lesson(); refresh(); nav(); if(location.hash.slice(1).split('?')[0]!==mod.id) history.replaceState(null,'','#'+mod.id); $('lesson').scrollTop=0; window.ANIM?.lessonEnter?.(); }
/* a lesson whose usual start is already on target opens a little off it, so that step 1 has to be done */
/* put the probe near the pose q, but never where the first step is already done. shift gives a random offset */
function startOff(q,shift){ sim.vs=sim.ph.vessels(sim.sc,sim.press,sim.head,sim.key,{headTurn:sim.headTurn}); for(let i=0;i<40;i++){ const d=shift(); Object.assign(sim.pose,q,{x:q.x+d.x,y:q.y+d.y,rot:q.rot+d.rot}); sim.basis=basisOf(sim.pose,sim.sc.skin); if(!mod.steps[0].ok(sim)) return; } begin(); }
function begin(){ for(const k in mod.begin) sim.pose[k]+=mod.begin[k]; }
const at=()=>MODULES.indexOf(mod);
function nav(){ $('pickG').textContent=mod.group; $('pickT').textContent=mod.title; $('prevL').disabled=at()<1; $('nextL').disabled=at()>=MODULES.length-1; document.title=`${mod.title} — Bedside ultrasound trainer`; }
function picker(){ const g=[...new Set(MODULES.map(m=>m.group))],D=$('info'),n=MODULES.filter(m=>saved.done[m.id]).length;
  const cols=[['Start here','Heart','Lung'],['Central line','Arterial line','Vascular access'],['Trauma and shock','Abdomen and pelvis']].map(c=>c.filter(x=>g.includes(x)));
  const extra=g.filter(x=>!cols.flat().includes(x)); if(extra.length) cols[2].push(...extra);
  const recMod=MODULES.find(m=>!saved.done[m.id]&&m!==mod)||null;
  D.className='pickd'; D.setAttribute('aria-labelledby','infoTitle');
  D.innerHTML=`<div class="top"><h2 id="infoTitle" tabindex="-1">Choose a lesson</h2><p>${n?`${n} of ${MODULES.length} finished`:'Start with probe basics if ultrasound is new to you.'}</p><button id="shut">Close</button></div><div class="groups">${cols.map(q=>`<div>${q.map(x=>`<section><h3>${x}</h3>${MODULES.filter(m=>m.group===x).map(m=>{ const N=m.steps.length,far=Math.min(saved.far[m.id]||0,N-1),f=saved.done[m.id]?1:far/N; return `<button data-go="${m.id}" aria-current="${m===mod?'step':'false'}"><i class="ring${f===1?' full':''}" style="--f:${Math.round(f*100)}%"></i><span>${m.title}${m===recMod?'<span class="rec-tag">Next</span>':''}<small>${f===1?'Finished':saved.viewed[m.id]?'Viewed, some steps skipped':f?`Reached step ${far+1} of ${N}`:`${N} steps`}${m.kind==='line'&&saved.streak[m.id]?`, ${saved.streak[m.id]} clean in a row`:''}</small></span></button>`; }).join('')}</section>`).join('')}</div>`).join('')}</div>`;
  D.showModal(); D.scrollTop=0; $('shut').onclick=()=>D.close(); (D.querySelector('button[aria-current="step"]')||$('infoTitle'))?.focus({preventScroll:true}); window.ANIM?.pickerOpen?.(D); }
/* ---------- patients for the needle lessons ---------- */
const kinds=()=>Object.keys(PATIENTS).filter(k=>{const p=PATIENTS[k];return p.on.split(' ').includes(mod.scene)&&!(p.vein_only&&isArt())&&!(p.art_only&&!isArt())});
const isArt=()=>/arter/i.test(mod.group);
const build=k=>{const p=PATIENTS[k];return k==='average'?null:{...p,key:k,fat:p.fat?.[mod.scene]||0}};
function seat(p){ if(quiz) endQuiz(); sim.pt=p; sim.ptTarget=mod.target; report=null; step=0; skips=0; answered=null; sim.load(mod.scene); G=null; if(mod.pose) Object.assign(sim.pose,mod.pose); if(mod.px) sim.pose.x=mod.px; if(!anon) begin(); const f=p?.fat||0,k=mod.scene==='radial'?.5:1,r=()=>Math.random()*2-1; sim.depth=Math.min(sim.sc.maxD,Math.ceil((sim.sc.depth+f)*2)/2); if(anon) startOff({...sim.pose},()=>({x:r()*.8*k,y:r()*.6*k,rot:r()*20})); sim.basis=basisOf(sim.pose,sim.sc.skin); sim.cal=null; resetNeedle(); patients(); lesson(); refresh(); }
function newPatient(){ const ks=kinds(),k=ks[Math.floor(Math.random()*ks.length)],r=()=>Math.random()*2-1,small=mod.scene==='radial',p={...PATIENTS[k],key:k}; anon=true; p.fat=(p.fat?.[mod.scene]||0)+Math.random()*(small?.06:.35); p.vein=(p.vein||1)*(1+.13*r()); p.art=(p.art||1)*(1+.06*r()); p.shift=r()*(small?.08:.25); seat(p); toast('A new patient. Scan before you choose a path.'); }
function reject(){ const S=sim.stats; if(sim.pt?.clot){ const s=Math.round((performance.now()-S.t)/1000); record({pt:'clot',clean:1,s}); report={clean:true,title:'Right call',note:sim.pt.note,rows:[['Time',s+' s'],['Clot in the vein noticed','Yes']]}; anon=false; patients(); lesson(); $('lesson').scrollTop=0; } else { S.reject=(S.reject||0)+1; toast(sim.press<.5?'Press down first. Does the vein flatten?':'Look again. This vein is free of clot'+(mod.scene==='subclav'?'. The clavicle and ribs keep it from closing fully.':' and flattens under pressure.'),1); } }

/* ---------- probe guide & reference view ---------- */
/* a fuller bladder sits higher, so the bladder lesson aims for the middle of this patient's bladder */
/* the DVT lesson has two sites: is this step done at the other one? */
const elsewhere=()=>{ const on=mod.steps[step]?.on; return !!on&&on!==sim.key; };
const fpose=v=>mod.kind==='bladder'&&sim.bladder?bladderView(v===FVIEWS.pell?'pell':'pelt',sim.bladder.ml):v.pose;
function goal(){ const p=sim.pose; if(elsewhere()) return null; if(mod.kind==='line'||mod.kind==='dvt'){ const v=sim.targetV(); if(!v) return null; const long=mod.plane==='in',a=Math.atan2(v.d[1],v.d[0])/RAD,turned=Math.abs(sim.sc.pose.rot)>90?180:0,wrap=q=>((q+90)%180+180)%180-90+turned,near=wrap(long?a:a-90),rot=near>180?near-360:near; let t; if(Math.abs(v.d[0])>Math.abs(v.d[1])) t=((mod.pose?.x??0)-v.a[0])/v.d[0]; else t=((mod.steps[step]?.y??sim.sc.pose.y)-v.a[1])/v.d[1]; const q=vesselPoint(v,t); return {x:q[0],y:q[1],rot,tilt:0,rock:0}; }
  if(mod.kind==='aorta'){ const v=AVIEWS[mod.steps[step]?.view||'trans']; return v?v.pose:null; }
  if(mod.kind==='fast'||mod.kind==='bladder'){ const f=FVIEWS[mod.steps[step]?.view||(mod.kind==='bladder'?'pelt':null)]; return f&&f.on===sim.key?fpose(f):null; }
  const w=mod.steps[step]?.view||(mod.kind==='fluid'?'ivc':null); return w&&VIEWS[w]&&sim.key==='heart'?VIEWS[w].pose:null; }
function refTarget(){ const st=mod.steps[step];
  if(sim.key==='heart'&&(mod.kind==='views'||mod.kind==='fluid'||mod.kind==='rush')){ const k=st?.view&&(VIEWS[st.view]?st.view:null)||(mod.kind==='fluid'?'ivc':'plax'); return {name:VIEWS[k].name,pose:VIEWS[k].pose,depth:VIEWS[k].depth,press:0}; }
  if((mod.kind==='fast'||mod.kind==='bladder')&&FVIEWS[st?.view||'pelt']){ const k=st?.view&&FVIEWS[st.view]?st.view:mod.kind==='bladder'?'pelt':Object.keys(FVIEWS).find(x=>FVIEWS[x].on===sim.key); const v=k&&FVIEWS[k]; if(v&&v.on===sim.key) return {name:v.short,pose:fpose(v),depth:v.depth,press:0}; }
  if(mod.kind==='aorta'){ const k=st?.view==='long'?'long':'trans',v=AVIEWS[k]; return {name:v.short,pose:v.pose,depth:v.depth,press:.65}; }
  if(sim.key==='lung') return {name:'Upper anterior chest',pose:{x:2.4,y:8.6,rot:-90,tilt:0,rock:0},depth:10,press:0};
  if(mod.kind==='line'||mod.kind==='dvt'){ const g=goal(); if(g) return {name:mod.plane==='in'?'Target vessel (long axis)':'Target vessel (short axis)',pose:g,depth:sim.sc.depth,press:0}; }
  return null; }
function renderRef(){ const t=refTarget(),card=$('refCard'); if(!refOn||!t||exam||(kase&&!kase.pick)||!ready){ card.hidden=true; return; }
  card.hidden=false; $('refTitle').textContent='Reference: '+t.name; $('refTip').textContent='Ideal plane on current patient';
  const bk={pose:{...sim.pose},press:sim.press,depth:sim.depth,frozen:sim.m.frozen,dual:sim.m.dual,mode:sim.m.mode,tint:sim.m.tint,color:sim.m.color,t:sim.t,frames:sim.frames};
  Object.assign(sim.pose,t.pose); sim.press=t.press; sim.depth=t.depth; sim.m.frozen=false; sim.m.dual=null; sim.m.mode='b'; sim.m.tint=false; sim.m.color=false; sim.eng.fresh=true;
  sim.tick(.016);
  const rc=$('refCv'),rx=rc.getContext('2d'); rx.fillStyle='#000'; rx.fillRect(0,0,rc.width,rc.height);
  const[lPx]=sim.toPx(0,0),[rPx]=sim.toPx(1,0),[lB]=sim.toPx(0,sim.depth),[rB]=sim.toPx(1,sim.depth);
  const x0=Math.max(0,Math.floor(Math.min(lPx,lB))),x1=Math.min(gl.width,Math.ceil(Math.max(rPx,rB))),y0=Math.max(0,sim.top),y1=Math.min(gl.height,sim.top+sim.vp[3]),sw=Math.max(2,x1-x0),sh=Math.max(2,y1-y0);
  const sc=Math.min(rc.width/sw,rc.height/sh),rw=sw*sc,rh=sh*sc; rx.drawImage(gl,x0,y0,sw,sh,(rc.width-rw)/2,(rc.height-rh)/2,rw,rh);
  Object.assign(sim.pose,bk.pose); sim.press=bk.press; sim.depth=bk.depth; sim.m.frozen=bk.frozen; sim.m.dual=bk.dual; sim.m.mode=bk.mode; sim.m.tint=bk.tint; sim.m.color=bk.color; sim.t=bk.t; sim.frames=bk.frames; sim.eng.fresh=true;
  sim.tick(0); }
/* ---------- interactive first-run grip tour ---------- */
function startTour(){ tour={x0:sim.pose.x,y0:sim.pose.y,r0:sim.pose.rot,t0:sim.pose.tilt,slide:false,tilt:false,press:false}; syncTour(); }
function syncTour(){ const e=$('tourBar'); if(!tour||exam){ e.hidden=true; return; } e.hidden=false; const all=tour.slide&&tour.tilt&&tour.press;
  e.innerHTML=`<div class="tour-h"><strong>${all?'Probe grip tour complete!':'30-second probe grip tour'}</strong><button id="tourDismiss" class="quiet mini-link">${all?'Done':'Dismiss'}</button></div><div class="tour-steps"><span class="${tour.slide?'done':''}">1. Slide middle</span><span class="${tour.tilt?'done':''}">2. Tilt or rotate</span><span class="${tour.press?'done':''}">3. Press down</span></div>`; }
function updateTour(){ if(!tour) return; let ch=false;
  if(!tour.slide&&Math.hypot(sim.pose.x-tour.x0,sim.pose.y-tour.y0)>.35){ tour.slide=true; ch=true; }
  if(!tour.tilt&&(Math.abs(sim.pose.rot-tour.r0)>8||Math.abs(sim.pose.tilt-tour.t0)>6)){ tour.tilt=true; ch=true; }
  if(!tour.press&&sim.press>.45){ tour.press=true; ch=true; }
  if(ch){ if(tour.slide&&tour.tilt&&tour.press){ saved.toured=1; store.set(saved); toast('Tour done. You have tried every probe grip.'); } syncTour(); } }
function guideText(g){ if(!g&&elsewhere()) return `This step is done at another site. Choose ${mod.steps[step].on==='knee'?'Behind the knee':'Groin'} under the patient list.`; if(!g) return 'No guide for this step. Follow the step text.'; const p=sim.pose,d=Math.hypot(g.x-p.x,g.y-p.y),r=((g.rot-p.rot+180)%360+360)%360-180,t=g.tilt-p.tilt,k=g.rock-p.rock,o=[]; const small=sim.key==='radial'; if(d>(small?.08:sim.key==='heart'?.5:.2)) o.push(`slide ${d.toFixed(1)} cm along the arrow`); if(Math.abs(r)>8) o.push(`turn ${Math.round(Math.abs(r))}° ${r>0?'anticlockwise':'clockwise'}`); if(Math.abs(t)>6) o.push(`set tilt to ${Math.round(g.tilt)}°`); if(Math.abs(k)>6) o.push(`set rock to ${Math.round(g.rock)}°`); if(!o.length) return 'You are on the spot.'; const s=o.join(', '); return s[0].toUpperCase()+s.slice(1)+'.'; }
function drawGuide(){ const e=$('guideT'); e.hidden=!guide||exam; if(e.hidden) return; const g=goal(),t=guideText(g),now=performance.now(); if(e.textContent!==t) e.textContent=t; if(t!==srGuideTxt&&now-srGuideLast>1500){ srGuideTxt=t; srGuideLast=now; const sr=$('srGuide'); if(sr) sr.textContent=t; } if(!g||!MAP.three) return; const c=map.getContext('2d'),d=devicePixelRatio||1,h=sim.sc.probe==='linear'?sim.sc.half:1.1,w=sim.key==='radial'?.25:.5,C=Math.cos(g.rot*RAD),S=Math.sin(g.rot*RAD),P=(u,v)=>P3.spot(g.x+u*C-v*S,g.y+u*S+v*C);
  c.save(); c.setTransform(1,0,0,1,0,0); c.lineJoin='round'; for(const[l,s]of[[6,'#06301acc'],[3,'#8fe3b4']]){ c.lineWidth=l*d; c.strokeStyle=s; c.beginPath(); for(const q of[[-h,-w],[0,-w],[h,-w],[h,w],[0,w],[-h,w]]) c.lineTo(...P(...q)); c.closePath(); c.stroke(); const a=P3.spot(sim.pose.x,sim.pose.y),b=P3.spot(g.x,g.y),L=Math.hypot(b[0]-a[0],b[1]-a[1]); if(L>16*d){ const x=(b[0]-a[0])/L,y=(b[1]-a[1])/L,n=9*d; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.moveTo(b[0]-x*n-y*n,b[1]-y*n+x*n); c.lineTo(...b); c.lineTo(b[0]-x*n+y*n,b[1]-y*n-x*n); c.stroke(); } } c.restore(); }

/* ---------- name this structure ---------- */
const PLAIN=new Set([0,1,2,3,4,5,32,34,40,45,100]);
function visible(F=6){ const o=sim.eng.ids(),W=sim.eng.W,H=sim.eng.H,w=Math.floor(W/F),h=Math.floor(H/F),g=[],by={}; for(let y=0;y<h;y++)for(let x=0;x<w;x++){ const id=Math.round(o[((y*F+F/2)*W+x*F+F/2)*4+1]); g.push(PLAIN.has(id)?'':nameOf(id)); }
  const R=(x,y)=>{const n=g[y*w+x];let r=0;while(r<54/F&&[[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,-r],[r,-r],[-r,r]].every(([a,b])=>x+a>=0&&x+a<w&&y+b>=0&&y+b<h&&g[(y+b)*w+x+a]===n))r++;return r};
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){ const n=g[y*w+x]; if(!n) continue; const r=R(x,y),q=by[n]||(by[n]={r:0,c:0}); q.c++; if(r>q.r){q.r=r;q.u=(x*F+F/2+.5)/W;q.v=(y*F+F/2+.5)/H} } return Object.entries(by).filter(([,q])=>q.c>=5&&(q.r>=2||F===2&&q.c>=10)).map(([name,q])=>({name,...q})); }
const mix2=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function ask(){ const v=visible(),fresh=v.filter(q=>q.name!==quiz?.name),q=mix2(fresh.length?fresh:v)[0],n=quiz?.n||0,ok=quiz?.ok||0; if(!q){ quiz=null; quizBox(); refresh(); toast('Nothing to name here. Move the probe to a clearer view first.',1); return; }
  sim.m.frozen=true; const others=mix2(v.filter(k=>k.name!==q.name).map(k=>k.name)),pool=mix2(POOL[sim.key]||[]).filter(k=>k!==q.name&&!others.includes(k)); quiz={...q,n,ok,find:n%2===1&&v.length>1,opts:mix2([q.name,...others.concat(pool).slice(0,3)]),pick:null}; sim.m.tint=false; sim.measure=false; quizBox(); refresh(); }
function mark(name){ quiz.pick=name||'fat or connective tissue'; quiz.n++; const y=quiz.pick===quiz.name; if(y) quiz.ok++; record({quiz:quiz.name,ok:y?1:0}); quizBox(); }
function quizBox(){ const e=$('quizBox'); e.hidden=!quiz; $('quiz').setAttribute('aria-pressed',!!quiz); if(!quiz){ refocus('#quiz'); return; } const q=quiz,p=q.pick,y=p===q.name; redraw(e,`<h2 tabindex="-1">${q.find?'Click on: '+esc(q.name):'What is in the circle?'}</h2>${q.find?'':`<div class="opts">${q.opts.map(o=>`<button data-name="${esc(o)}" ${p?'disabled':''} class="${p&&o===q.name?'right':p===o?'wrong':''}">${esc(o)}</button>`).join('')}</div>`}${p?`<p class="why" id="whyQ" role="status" aria-live="polite">${y?'Correct.':q.find?`That is ${esc(p[0].toLowerCase()+p.slice(1))}. The circle shows the right place.`:`This is ${esc(q.name[0].toLowerCase()+q.name.slice(1))}.`} ${q.ok} of ${q.n} right.</p>`:''}<div class="row" style="margin-top:10px">${p?'<button id="nextq" class="hot" aria-describedby="whyQ">Next structure</button>':''}<button id="endq">Stop</button></div>`,'#nextq','[data-name]','#quizBox h2'); if(innerWidth<=640&&!q.find) setMTab('lesson'); $('lesson').scrollTop=0; refocus('[data-name]','#quizBox h2'); }
function endQuiz(){ quiz=null; sim.m.frozen=false; quizBox(); refresh(); }

/* ---------- progress ---------- */
let files=null; window.claude?.use?.('downloads').then(d=>{files=d}).catch(()=>{});
const day=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const keep=async(filename,data)=>{ try{ if(files){ await files.save({filename,data}); } else { const u=URL.createObjectURL(data),a=document.createElement('a'); a.href=u; a.download=filename; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),1000); } toast('Saved '+filename); }catch(e){ toast('The file was not saved.',1); } };
function csv(){ const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},T=Object.fromEntries(MODULES.map(m=>[m.id,m.title])),H=['Name','Date','Lesson','Type','Patient or structure','Result','Seconds','Redirections','Wrong artery','Back wall','Pleura','Nerve','Tip in view %','Test mode','Skipped steps']; return [H,...saved.log.map(r=>[saved.name||'',new Date(r.d).toLocaleString(),T[r.id]||r.id,r.quiz?'Naming':r.kase?'Mystery patient':r.done||r.viewed?'Lesson':'Line placement',r.quiz||r.kase||PATIENTS[r.pt]?.name||'',r.quiz||r.kase?(r.ok?'Correct':'Wrong'):r.done?'Finished':r.viewed?'Viewed':r.pt==='clot'&&r.clean?'Vein refused, correct':r.clean?'Clean':'Points to improve',r.s,r.redir,r.art,r.post,r.lung,r.nerve,r.vis,r.test?'Yes':'No',r.skips])].map(r=>r.map(q).join(',')).join('\n'); }
function shareUrl(opts={}){ const u=new URL(location.href.split('#')[0]),p=new URLSearchParams();
  if(opts.caseKey||kase) p.set('case',opts.caseKey||kase.k);
  if(opts.ptKey||(mod.kind==='line'&&sim.pt?.key)) p.set('pt',opts.ptKey||sim.pt.key);
  if(opts.exam??exam) p.set('exam','1');
  const q=p.toString(); return u.origin+u.pathname+'#'+mod.id+(q?'?'+q:''); }
function progress(){ const D=$('info'); D.className='progd'; D.setAttribute('aria-labelledby','infoTitle'); const L=saved.log,rows=MODULES.map(m=>{ const a=L.filter(r=>r.id===m.id),p=a.filter(r=>r.clean!=null),k=a.filter(r=>r.kase),q=a.filter(r=>r.quiz),c=(x,f)=>x.length?`${x.filter(f).length} of ${x.length}`:'–'; return {id:m.id,cells:[m.title,saved.done[m.id]?'Yes':saved.viewed[m.id]?'Viewed':'No',m.kind==='line'?c(p,r=>r.clean):'–',m.kind==='line'?saved.streak[m.id]||0:'–',c(k,r=>r.ok),c(q,r=>r.ok)]}; });
  const doneN=MODULES.filter(m=>saved.done[m.id]).length, lines=L.filter(r=>r.clean!=null), cleanPct=lines.length?Math.round(lines.filter(r=>r.clean).length/lines.length*100)+'%':'–';
  const mys=L.filter(r=>r.kase), mysPct=mys.length?Math.round(mys.filter(r=>r.ok).length/mys.length*100)+'%':'–';
  const nam=L.filter(r=>r.quiz), namPct=nam.length?Math.round(nam.filter(r=>r.ok).length/nam.length*100)+'%':'–';
  const focusTip=nextAdvice({modules:MODULES,done:saved.done,lines});
  D.innerHTML=`<h2 id="infoTitle" tabindex="-1">Your progress</h2><p>Kept locally in this browser. Click any lesson row to open it. Training aid only — not validated for clinical credentialing.</p>
    <div class="kpi-grid"><div><b>${doneN}/${MODULES.length}</b><span>Lessons finished</span></div><div><b>${cleanPct}</b><span>Clean line passes</span></div><div><b>${mysPct}</b><span>Mystery cases right</span></div><div><b>${namPct}</b><span>Anatomy named right</span></div></div>
    <p class="focus-tip">${focusTip}</p>
    <label>Learner name for record <input id="who" maxlength="60" autocomplete="off" value="${esc(saved.name||'')}"></label>
    <div style="overflow-x:auto"><table><tr>${['Lesson','Finished','Clean lines','Streak','Mystery right','Named right'].map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr data-go="${r.id}">${r.cells.map((c,i)=>i?`<td>${c}</td>`:`<td><button class="row-go" data-go="${r.id}">${c}</button></td>`).join('')}</tr>`).join('')}</table></div>
    <div class="row"><button id="copyp" class="hot">Copy CSV</button><button id="savep">Save CSV</button><button id="printp">Print / PDF summary</button><button id="sharep">Copy educator link</button><button id="wipe">Clear record</button><button id="shut">Close</button></div>`;
  if(!D.open) D.showModal(); D.scrollTop=0; $('infoTitle')?.focus({preventScroll:true}); $('who').oninput=e=>{saved.name=e.target.value;store.set(saved)}; $('shut').onclick=()=>D.close(); $('copyp').onclick=()=>navigator.clipboard.writeText(csv()).then(()=>$('copyp').textContent='Copied',()=>$('copyp').textContent='Copy blocked'); $('savep').onclick=()=>keep(`ultrasound-record-${day()}.csv`,new Blob([csv()],{type:'text/csv'}));
  D.querySelectorAll('tr[data-go]').forEach(tr=>tr.onclick=e=>{ if(e.target.closest('button')) return; D.close();load(tr.dataset.go); });
  $('printp').onclick=()=>window.print();
  $('sharep').onclick=()=>navigator.clipboard.writeText(shareUrl({exam:true})).then(()=>$('sharep').textContent='Link copied (Test mode)',()=>$('sharep').textContent='Copy blocked');
  $('wipe').onclick=e=>{ if(e.target.dataset.sure){ saved.log=[];saved.done={};saved.viewed={};saved.far={};saved.farSkips={};saved.streak={};store.set(saved);nav();progress(); } else { e.target.dataset.sure=1; e.target.textContent='Press again to clear everything'; } }; }
const setOf=()=>mod.kind==='fast'?TRAUMA:mod.kind==='rush'?SHOCKS:mod.kind==='aorta'?AORTAS:mod.kind==='bladder'?BLADDERS:mod.kind==='dvt'?DVTS:sim.key==='heart'?HEARTS:sim.key==='lung'?LUNGS:null;
function patients(){ const S=setOf(),e=$('patients'); e.hidden=!S&&mod.kind!=='line'; $('caseBox').hidden=true; if(e.hidden) return; if(mod.kind==='line'){ const cur=sim.pt?.key||'average',ven=!isArt(),tiltLbl=mod.scene==='femoral'?'Head-up':'Head-down';
    redraw(e,`<label class="patl">Patient <select id="body">${anon?'<option value="">New patient, not described</option>':''}${kinds().map(k=>`<option value="${k}" ${!anon&&k===cur?'selected':''}>${PATIENTS[k].name}</option>`).join('')}</select></label><button id="newpt" class="hot">New patient</button>`+(ven&&mod.scene!=='piv'?`<span class="seg man-seg" role="group" aria-label="Bedside maneuvers"><button id="headTilt" aria-pressed="${sim.head}">${tiltLbl}</button><button id="valsalva">Valsalva</button>`+(mod.scene==='ij'?`<button id="headTurn" aria-pressed="${sim.headTurn}">Head left</button>`:'')+`</span>`:''),'#patients select'); return; }
  const fast=mod.kind==='fast',rush=mod.kind==='rush',dvt=mod.kind==='dvt',blad=mod.kind==='bladder',ao=mod.kind==='aorta';
  const cur=fast?sim.trauma:rush?sim.shock:ao?sim.aorta:blad?sim.bladder:dvt?sim.dvt:sim.key==='heart'?sim.heart:sim.lung;
  const winMap=fast?WINDOWS:rush?RWINDOWS:null;
  const bVol=sim.bCalc&&sim.bCalc.w&&sim.bCalc.d&&sim.bCalc.l?Math.round(.52*sim.bCalc.w*sim.bCalc.d*sim.bCalc.l):null;
  redraw(e,(winMap?`<span class="seg wins" role="group" aria-label="Scanning window">${Object.entries(winMap).map(([k,v])=>`<button data-win="${k}" class="${k===sim.key?'on':''}${seenWins.has(k)?' seen':''}" aria-pressed="${k===sim.key}">${v}</button>`).join('')}</span>`:'')
    +`<label class="patl">Patient <select id="pat">${kase?'<option>Mystery patient</option>':''}${Object.entries(S).map(([k,v])=>`<option value="${k}" ${!kase&&v===cur?'selected':''}>${v.name}</option>`).join('')}</select></label>`
    +(CASES[mod.id]?`<button id="mystery" class="hot">${kase?'Another mystery patient':'Mystery patient'}</button>`:'')
    +(sim.key==='heart'&&!fast?`<span class="seg man-seg" role="group" aria-label="Bedside maneuvers"><button id="sniff">Sniff</button>`+(!rush?`<button id="legs" aria-pressed="${sim.legs}">Raise legs</button><button id="salineHeart">Saline</button>`:'')+`</span>`:'')
    +(mod.kind==='views'||mod.kind==='fluid'||fast||(rush&&sim.key==='heart')||ao?`<label class="study">View <select id="jump"><option value="">Jump…</option>${Object.entries(fast?FVIEWS:ao?AVIEWS:VIEWS).map(([k,v])=>`<option value="${k}">${v.short}</option>`).join('')}</select></label>`:'')
    +(sim.key==='pelvis'&&(fast||blad)?`<button id="femalePelvis" aria-pressed="${sim.female}">Female pelvis</button>`:'')
    +(blad?`<span class="bcalc"><button data-blog="w">Log W${sim.bCalc?.w?' ('+sim.bCalc.w.toFixed(1)+')':''}</button><button data-blog="d">Log D${sim.bCalc?.d?' ('+sim.bCalc.d.toFixed(1)+')':''}</button><button data-blog="l">Log L${sim.bCalc?.l?' ('+sim.bCalc.l.toFixed(1)+')':''}</button>${bVol!=null?`<strong class="bvol">≈ ${bVol} mL</strong>`:''}</span>`:'')
    +(dvt?`<span class="seg man-seg"><button data-dvt="0">Groin (CFV)</button><button data-dvt="-2.2">Below the split (FV)</button><button data-dvt="knee">Behind the knee (PV)</button></span>`:'')
    +(mod.kind==='lung'||(rush&&sim.key==='lung')?`<span class="seg man-seg"><button data-zone="8.6">Upper front</button><button data-zone="0.2">Lung base</button></span>`:''),'#patients select');
  caseBox(); }
/* another part of the body in the same exam: the patient, the lesson step and the picture settings stay */
function moveTo(k,v){ sim.m.frozen=false; sim.cal=null; sim.cals=[]; seenWins.add(k); refOn=false; $('refCard').hidden=true; clearCine(); const m=sim.m,keep={tint:m.tint,color:m.color}; if(k!==sim.key){ sim.load(k); Object.assign(sim.m,keep); if(mod.kind==='dvt') dvtVeins(); if(mod.kind==='rush'&&sim.shock){ sim.heart=patientHeart(sim.shock.heart,sim.shock.hr); sim.lung=LUNGS[sim.shock.lung]; sim.trauma=TRAUMA[sim.shock.trauma]; } G=null; sim.cal=null; P3.reset(undefined,undefined,k); $('depth').max=sim.sc.maxD; ready=false; $('wait').hidden=false; $('stage').classList.remove('ready'); if(k==='heart'&&!v){ sim.pose={...(mod.kind==='rush'?VIEWS.plax.pose:VIEWS.sub.pose)}; sim.pose.rot-=20; sim.depth=mod.kind==='rush'?VIEWS.plax.depth:VIEWS.sub.depth; } if(v){ sim.pose={...v.pose}; } sim.basis=basisOf(sim.pose,sim.sc.skin); resetNeedle(); patients(); } else if(v) glide(v.pose,900); if(v) sim.depth=v.depth; sim.eng.fresh=true; refresh(); }
/* fill the vein that this DVT patient has clot in, if it is at the site now on screen */
function dvtVeins(){ const s=SCENES[sim.key]; sim.sc={...s,vessels:s.vessels.map(v=>v.name===sim.dvt.clotAt?{...v,clot:true,comp:.12,v:2}:v)}; }
function setPatient(k){ if(quiz) endQuiz(); sim.m.frozen=false; sim.eng.fresh=true; sim.beatA=null; sim.vtis=[]; sim.ivcCalc=[]; sim.cals=[]; const S=setOf();
  if(mod.kind==='fast'){ sim.trauma=S[k]; sim.heart=patientHeart(S[k].heart||'normal',S[k].hr); sim.lung=LUNGS[S[k].lung||'normal']; sim.vti=null; sim.spec=[]; }
  else if(mod.kind==='rush'){ const sh=S[k]; sim.shock=sh; sim.heart=patientHeart(sh.heart,sh.hr); sim.lung=LUNGS[sh.lung]; sim.trauma=TRAUMA[sh.trauma]; sim.vti=null; sim.spec=[]; }
  else if(mod.kind==='aorta'){ sim.aorta=S[k]; }
  else if(mod.kind==='bladder'){ sim.bladder=S[k]; sim.bCalc={w:0,d:0,l:0}; }
  else if(mod.kind==='dvt'){ sim.dvt=S[k]; dvtVeins(); }
  else if(sim.key==='heart'){sim.heart=S[k];sim.vti=null;sim.spec=[]}
  else sim.lung=S[k];
  sim.cal=null; sim.legs=false; sim.ph.plr=0; sim.eng.clearM(); if(refOn) renderRef(); }
function mystery(forceKey){ const c=CASES[mod.id]; if(!c) return; const ks=Object.keys(c.opts).filter(k=>k!==kase?.k),k=forceKey&&c.opts[forceKey]?forceKey:ks[Math.floor(Math.random()*ks.length)],o=Object.keys(c.opts).sort(()=>Math.random()-.5); setPatient(k); kase={k,o,pick:null}; sim.m.tint=false; cutaway=false; refOn=false; $('refCard').hidden=true; patients(); refresh(); if(innerWidth<=640) setMTab('lesson'); $('lesson').scrollTop=0; refocus('#caseBox h2'); }
function caseBox(){ const e=$('caseBox'); e.hidden=!kase; if(!kase) return; const c=CASES[mod.id],p=kase.pick,vig=c.set[kase.k]?.vignette; redraw(e,`<div class="case-head"><h2 tabindex="-1">${c.q}</h2><button id="shareCase" class="quiet mini-link">Copy case link</button></div>${vig?`<p class="vignette">${esc(vig)}</p>`:''}<p>Scan first, then choose. Look at every view you need.</p><div class="opts">${kase.o.map(k=>`<button data-case="${k}" ${p?'disabled':''} class="${p&&k===kase.k?'right':p===k?'wrong':''}">${esc(c.opts[k])}</button>`).join('')}</div>${p?`<p class="why" tabindex="-1" role="status" aria-live="polite">${p===kase.k?'Correct. ':'Not this one. '}${esc(c.set[kase.k].name)}: ${esc(c.why[kase.k])}</p>`:''}`,'#caseBox .why','#caseBox h2'); }
function lesson(){ const s=mod.steps,all=step>=s.length; const N=s.length,mv=lesson.mv; lesson.mv=false; const viewed=lessonResult({skips})==='viewed',cnt=all?viewed?'Viewed':'Finished':`Step ${step+1} / ${N}`; let h=`<div class="lesson-head"><h2 tabindex="-1">${mod.title}</h2><span class="step-count">${cnt}</span></div><div class="prog" role="img" aria-label="${Math.min(step,N)} of ${N} steps done">${s.map((q,i)=>`<i class="${i<step?'done':i===step?'now':''}${mv&&i===step-1?' fresh':''}"></i>`).join('')}</div>${step?`<details class="leadd"><summary>About this lesson</summary><p>${mod.lead}</p></details>`:`<p class="lead">${mod.lead}</p>`}`; $('nowbar').innerHTML=all?`<small>Lesson</small><b>Lesson ${viewed?'viewed':'finished'}</b>`:`<small>Step ${step+1} of ${N}</small><b>${s[step].q?'Check question':s[step].t}</b>`;
  if(postCheck){ const isSal=postCheck.kind==='saline'; h+=`<div class="post-card"><h3>${isSal?'Post-placement check: saline flush':'Post-placement check: lung sliding'}</h3><ul>${isSal?'<li>Watch for bright agitated microbubbles swirling into the right atrium within 2 seconds.</li><li>Rapid flush confirms central venous tip position near the cavoatrial junction.</li>':'<li>Scan the upper anterior chest between two ribs to inspect the bright pleural line.</li><li>Look for shimmering lung sliding (or comet-tail B-lines) to rule out pneumothorax.</li>'}</ul><div class="row" style="margin-top:8px">${isSal?'<button id="flushBtn2" class="hot">Flush 10 mL saline</button>':''}<button id="postBack2" class="${isSal?'':'hot'}">Return to line debrief</button></div></div>`; }
  if(report&&!postCheck) h+=`<div class="report"><b>${report.title||(report.clean?'Clean first pass':'Line placed, with points to improve')}</b>${report.svg||''}<dl>${report.rows.map(r=>`<dt>${r[0]}</dt><dd class="${r[2]?'bad':''}">${r[1]}</dd>`).join('')}</dl>${report.note?`<p>${esc(report.note)}</p>`:''}${report.title?'':`<p>Clean passes in a row: ${saved.streak[mod.id]||0}. Aim for five, the number the Society of Hospital Medicine suggests in simulation.</p>`}${report.postChecks?`<div class="row post-checks"><button id="chkSaline">Check saline flush (RA)</button><button id="chkLung">Check lung sliding</button></div>`:''}<div class="row"><button id="newpt2" class="hot">New patient</button><button id="again">Same patient, new position</button></div></div>`;
  if(mod.kind==='views'&&!exam&&!postCheck) h+=`<div>View match <output id="vm"></output><div class="meter"><i id="vmi"></i></div></div>`;
  const canRef=!!refTarget()&&!exam&&!(kase&&!kase.pick)&&!quiz&&!postCheck;
  const showDnttChip=mod.plane==='out'&&!exam&&!sim.wire&&!postCheck&&step>=2&&step<=4;
  h+=`<ol class="steps">${s.map((q,i)=>{ const c=(i<step?'done':i===step?'now':'')+(mv&&i===step-1?' fresh':mv&&i===step?' enter':''); if(!q.q){ const chips=i===step&&!exam?(canRef||showDnttChip?`<div class="step-chips study">${canRef?`<button data-step-act="ref" class="ghost">${refOn?'Hide reference':'Compare reference'}</button>`:''}${showDnttChip?`<button data-step-act="dntt" class="ghost">${dntt?'End tip-track drill':'Start tip-track drill'}</button>`:''}</div>`:''):''; return `<li class="${c}">${q.t}${i===step?`<small>${q.tip}</small>${chips}`:''}</li>`; } return `<li class="${c}">${i<=step?q.q:'Check question'}${i===step?`<div class="opts">${q.opts.map((o,j)=>`<button data-ans="${j}" ${answered!=null?'disabled':''} class="${answered!==j?'':j===q.a?'right':'wrong'}">${o}</button>`).join('')}</div>${answered==null?'':answered===q.a?`<p class="why" id="whyT" role="status" aria-live="polite">${q.why}</p><button id="next" class="hot" aria-describedby="whyT">Continue</button>`:'<p class="why" id="whyT" role="status" aria-live="polite">Not this one.</p><button id="retry" class="hot" aria-describedby="whyT">Try again</button>'}`:''}</li>`; }).join('')}</ol>`;
  if(all&&!postCheck) h+=`<div class="report"><b>Lesson ${viewed?'viewed':'finished'}</b><p>${viewed?`You skipped ${skips} step${skips>1?'s':''}. ${saved.done[mod.id]?'You have finished this lesson before.':`Do ${skips>1?'them':'it'} to finish the lesson.`}`:CASES[mod.id]?'Now try a mystery patient.':'Repeat it, or choose another lesson.'}</p>${CASES[mod.id]?'<button id="mystery2" class="hot">Mystery patient</button> ':''}<button id="restart">Start again</button></div>`;
  else if(!postCheck){ const far=saved.far[mod.id]||0,go=step===0&&!exam&&mod.kind!=='line'&&far>0&&far<N; // needle lessons start again: the needle and wire are not saved
    h+=`<div class="row">${go?`<button id="resume">Continue from step ${far+1}</button>`:''}<button id="skip" class="quiet">Skip this step</button></div>`; }
  if(!exam) h+=`<h3>What to know</h3><ul>${mod.know.map(x=>`<li>${x}</li>`).join('')}</ul><h3>What goes wrong</h3><ul>${mod.pit.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  redraw($('lessonBody'),h,'#next','#retry','#lessonBody [data-ans]');
  if(mv){ window.ANIM?.stepDone?.(); const nowEl=$('lessonBody').querySelector('.steps li.now'); nowEl?.scrollIntoView({block:'nearest',behavior:calm.matches?'auto':'smooth'}); }
  if(report&&!postCheck) window.ANIM?.report?.(); }
/* quiet: the step was skipped */
function advance(quiet){ const s=mod.steps[step],id=mod.id; step++; if(quiet) skips++; hold=0; answered=null; lesson.mv=!quiet;
  const far=saved.far[id]||0; if(step>=far){ saved.farSkips[id]=step>far?skips:Math.min(skips,saved.farSkips[id]||0); saved.far[id]=step; }
  const nx=mod.steps[step]; if(quiet||s&&!s.q) toast(quiet?'Step skipped.':'Step done.',0,nx?'Next: '+(nx.q||nx.t):'');
  if(step>=mod.steps.length){ const secs=Math.round((performance.now()-begun)/1000);
    if(lessonResult({skips})==='viewed'){ saved.viewed[id]=1; record({viewed:1,skips,s:secs}); } else { saved.done[id]=1; if(mod.kind!=='line') record({done:1,s:secs}); } nav(); }
  store.set(saved); sim.cal=null; lesson(); }

/* ---------- controls ---------- */
const out=(id,v,t)=>{const i=$(id);if(document.activeElement!==i||+i.value!==v)i.value=v;i.setAttribute('aria-valuetext',t);$(id+'O').textContent=t};
function syncMobDock(){ const d=$('mobDock'); if(!d||!sim?.sc) return; let html='';
  if(mod.kind==='line'&&!postCheck){
    const v=sim.tipIn,cls=sim.wire?'ok':v?(v.art?'art':'ven'):sim.tent?'tent':'',a=needleGuide().action,h=k=>a===k?'hot':'';
    const act=sim.wire?`<button data-md="confirm" class="${h('confirm')}" ${sim.confirmed?'disabled':''}>Confirm</button>`:`<button data-md="wire" class="${h('wire')}">Wire</button>`;
    html=(a==='out'?'<button data-md="out" class="hot">Withdraw</button>':`<button data-md="back" class="${h('back')}" ${sim.wire?'disabled':''}>−2 mm</button>`)+`<span class="md-dot ${cls}" aria-hidden="true"></span><button data-md="fwd" class="${h('fwd')}" ${sim.wire?'disabled':''}>+2 mm</button>${act}`;
  } else {
    const fr=sim.m.frozen;
    html=`<button data-md="g-" ${fr?'disabled':''} aria-label="Less gain">Gain −</button><span class="md-val">${(sim.m.gain>0?'+':'')+sim.m.gain} dB</span><button data-md="g+" ${fr?'disabled':''} aria-label="More gain">+</button><button data-md="d-" ${fr?'disabled':''} aria-label="Less depth">Depth −</button><span class="md-val">${cm(sim.depth)}</span><button data-md="d+" ${fr?'disabled':''} aria-label="More depth">+</button>`;
  }
  if(d._html!==html){ d._html=html; redraw(d,html,'#mobDock .hot','#mobDock button'); }
}
/* gown, camera buttons and the small outline of the patient; none of them apply to the practice block */
function syncCam(){ const body=P3.canBare(sim.key); document.querySelectorAll('[data-cam]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cam===P3.cam)); $('gown').hidden=document.querySelector('[data-cam=whole]').hidden=!body; $('gown').setAttribute('aria-pressed',P3.gown); locator(); }
function locator(){ const e=$('loc'),t=MAP.three&&!P3.whole?P3.locate(e,sim):null; if(e.hidden!==!t) e.hidden=!t; $('mapbox').classList.toggle('has-loc',!!t); $('mapbox').classList.toggle('whole',!!P3.whole); const l=t&&`Where the probe is: ${t[0].toLowerCase()+t.slice(1)}. Head at the top, the patient's right on the ${P3.prone(sim.key)?'right, because the patient lies face down':'left'}.`; if(l&&e.getAttribute('aria-label')!==l) e.setAttribute('aria-label',l); }
function refresh(){ if(!sim.sc) return; const p=sim.pose,m=sim.m,pt=sim.probeType,lin=pt==='linear',pressTxt=sim.press<.1?'Light':sim.press<.6?'Moderate':'Firm'; out('gain',m.gain,(m.gain>0?'+':'')+m.gain+' dB'); out('depth',sim.depth,cm(sim.depth)); out('freq',sim.freq,sim.freq+' MHz'); out('focus',m.focusFrac,cm(sim.depth*m.focusFrac)); out('dr',m.dr,m.dr+' dB'); out('vmax',m.vmax,m.vmax+' cm/s'); out('dopBase',Math.round((m.dopBase||0)*100),(m.dopBase>0?'+':'')+Math.round((m.dopBase||0)*100)+'%'); out('rot',Math.round(p.rot),Math.round(p.rot)+'°'); out('tilt',Math.round(p.tilt),Math.round(p.tilt)+'°'); out('rock',Math.round(p.rock),Math.round(p.rock)+'°'); out('press',sim.press,pressTxt);
  const fs=$('fineSum'); if(fs) fs.textContent=`Rot ${Math.round(p.rot)}° · Tilt ${Math.round(p.tilt)}° · ${pressTxt}`;
  document.querySelectorAll('.tgc').forEach(el=>{ const i=+el.dataset.band; if(document.activeElement!==el) el.value=m.tgc[i]; el.setAttribute('aria-valuetext',(m.tgc[i]>0?'+':'')+m.tgc[i]+' dB'); el.disabled=m.frozen; });
  for(const[i,v]of[['freeze',m.frozen],['color',m.color],['measure',sim.measure],['tint',m.tint],['cutaway',cutaway],['dual',!!m.dual],['dopSound',dopAudio.on]])$(i).setAttribute('aria-pressed',!!v);
  $('cutLeg').hidden=!cutaway; $('cutMus').hidden=!MUSCLES[sim.key]; $('cutLung').hidden=!hasLung(sim.key); $('examBadge').hidden=!exam;
  syncCam(); document.querySelectorAll('.dop-only').forEach(el=>el.hidden=!(m.color||m.mode==='pw'));
  document.querySelectorAll('.steer-only').forEach(el=>el.hidden=!lin);
  document.querySelectorAll('[data-mode]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.mode===m.mode); b.disabled=!!quiz});
  document.querySelectorAll('[data-dop]').forEach(b=>{b.setAttribute('aria-pressed',(+b.dataset.dop===1)===!!m.power)});
  document.querySelectorAll('[data-cmap]').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.cmap===(m.cmap||0))});
  document.querySelectorAll('[data-steer]').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.steer===(m.steer||0)); b.disabled=!lin||m.frozen;});
  document.querySelectorAll('[data-probe]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.probe===pt); b.classList.toggle('rec',b.dataset.probe===sim.sc.probe); b.disabled=m.frozen||!!postCheck;});
  for(const id of ['gain','depth','freq','focus','dr','vmax','dopBase','autogain','tgcFlat']) $(id).disabled=m.frozen;
  $('freeze').disabled=!!quiz||!ready;
  $('save').disabled=$('copyImg').disabled=!ready;
  $('dual').disabled=!ready||!!quiz||m.mode!=='b';
  $('dopSound').hidden=m.mode!=='pw';
  $('postBack').hidden=!postCheck;
  $('flushBtn').hidden=!(postCheck?.kind==='saline');
  $('clearCal').hidden=!(sim.cal||(sim.cals?.length));
  if(m.mode!=='pw') dopAudio.mute();
  if(!m.frozen||!m.tint||sim.measure||m.mode!=='b'){
    labelFrame.frame=null;
    ov.setAttribute('aria-label',m.frozen?'Frozen ultrasound image':'Live ultrasound image');
  }
  const locked=exam||!!(kase&&!kase.pick);
  $('quiz').disabled=!ready||!!(kase&&!kase.pick);
  $('tint').disabled=locked||!!quiz;
  $('cutaway').disabled=locked||!!quiz;
  const canRef=!!refTarget()&&!locked&&!quiz&&!postCheck;
  $('refPeek').hidden=!canRef; $('refPeek').setAttribute('aria-pressed',refOn&&canRef);
  if(!canRef&&refOn){ refOn=false; $('refCard').hidden=true; }
  if(locked&&cutaway){ cutaway=false; $('cutaway').setAttribute('aria-pressed',false); $('cutLeg').hidden=true; }
  $('exam').setAttribute('aria-pressed',exam); $('guide').setAttribute('aria-pressed',guide); $('guide').hidden=!['line','views','fluid','fast','dvt','bladder','aorta','rush'].includes(mod.kind)||!!postCheck;
  if($('legs')) $('legs').setAttribute('aria-pressed',sim.legs);
  if($('headTilt')) $('headTilt').setAttribute('aria-pressed',sim.head);
  if($('headTurn')) $('headTurn').setAttribute('aria-pressed',sim.headTurn);
  if($('femalePelvis')) $('femalePelvis').setAttribute('aria-pressed',sim.female);
  syncCine();
  if(mod.kind==='line'&&!postCheck){ const n=sim.needle,inn=n&&n.len>=.05; out('ang',nset.ang,Math.round(nset.ang)+'°'); out('stand',nset.stand,cm(nset.stand,2)); out('off',nset.off,cm(nset.off,2)); out('aim',nset.aim,Math.round(nset.aim)+'°'); out('len',n?n.len:0,cm(n?n.len:0)); $('stand').disabled=$('off').disabled=inn; $('entryHint').hidden=!inn; for(const i of['ang','aim','len','back1','fwd1','out'])$(i).disabled=!!sim.wire; 
   $('predict').textContent=mod.plane==='in'?`At this angle the tip is ${cm(Math.sin(nset.ang*RAD)*3)} deep after 3 cm of needle.`:`With the probe upright, the needle meets the beam about ${cm(nset.stand*Math.tan(nset.ang*RAD))} deep.`; $('predict').hidden=!!sim.wire; $('wire').hidden=!!sim.wire; $('confirm').hidden=!sim.wire||sim.confirmed; $('reject').hidden=isArt()||!!sim.wire||!!report;
   $('dnttBtn').hidden=mod.plane!=='out'||exam||!!sim.wire; $('dnttBtn').setAttribute('aria-pressed',!!dntt); syncDntt(); }
  syncMobDock(); }
const calm=matchMedia('(prefers-reduced-motion: reduce)'); let G=null;
/* move the probe to a pose as a hand would, so the picture sweeps there instead of jumping */
function glide(to,ms=650){ const p=sim.pose,t={...(G?G.to:p),...to}; if(calm.matches){ Object.assign(p,t); G=null; refresh(); return; } G={from:{...p},to:t,dr:((t.rot-p.rot+180)%360+360)%360-180,t0:performance.now(),ms}; }
function gliding(now){ if(!G) return; const x=Math.min(1,Math.max(0,(now-G.t0)/G.ms)),e=x<.5?4*x**3:1-(-2*x+2)**3/2,p=sim.pose; for(const k of['x','y','tilt','rock']) p[k]=G.from[k]+(G.to[k]-G.from[k])*e; p.rot=G.from.rot+G.dr*e; if(x>=1){ p.rot=((G.to.rot+180)%360+360)%360-180; G=null; } refresh(); }
const setPose=(k,v)=>{ G=null; const r=sim.sc.range,p=sim.pose; if(k==='x')v=clamp(v,r[0],r[1]); if(k==='y')v=clamp(v,r[2],r[3]); if(k==='rot'){v=((v+180)%360+360)%360-180} if(k==='tilt')v=clamp(v,-60,60); if(k==='rock')v=clamp(v,-45,45); p[k]=v; if(!sim.m.frozen)sim.cal=null; };
for(const k of['rot','tilt','rock']) $(k).oninput=e=>{setPose(k,+e.target.value);refresh()};
$('press').oninput=e=>{sim.press=+e.target.value;refresh()}; $('gain').oninput=e=>{sim.m.gain=+e.target.value;refresh()}; $('depth').oninput=e=>{sim.depth=+e.target.value;sim.cal=null;sim.eng.clearM();sim.eng.fresh=true;refresh()}; $('freq').oninput=e=>{sim.freq=+e.target.value;refresh()};
$('focus').oninput=e=>{sim.m.focusFrac=+e.target.value;refresh()}; $('dr').oninput=e=>{sim.m.dr=+e.target.value;refresh()};
$('vmax').oninput=e=>{sim.m.vmax=+e.target.value;refresh()}; $('dopBase').oninput=e=>{sim.m.dopBase=+e.target.value/100;refresh()};
document.querySelectorAll('.tgc').forEach(el=>el.oninput=e=>{sim.m.tgc[+e.target.dataset.band]=+e.target.value;refresh()});
$('tgcFlat').onclick=()=>{sim.m.tgc=[0,0,0,0,0,0];refresh();toast('TGC flattened.')};
document.querySelectorAll('[data-dop]').forEach(b=>b.onclick=()=>{sim.m.power=+b.dataset.dop===1;if(!sim.m.color)sim.m.color=true;refresh()});
document.querySelectorAll('[data-cmap]').forEach(b=>b.onclick=()=>{sim.m.cmap=+b.dataset.cmap;refresh()});
document.querySelectorAll('[data-steer]').forEach(b=>b.onclick=()=>{sim.m.steer=+b.dataset.steer;sim.cal=null;refresh();toast(sim.m.steer?`Beam steered ${sim.m.steer>0?'+':''}${sim.m.steer}°`:'Beam steering off.')});
document.querySelectorAll('[data-probe]').forEach(b=>b.onclick=()=>{ const pt=b.dataset.probe; sim.m.probe=pt===sim.sc.probe?null:pt; if(pt!=='linear') sim.m.steer=0; sim.freq=sim.m.freqs[pt]; sim.cal=null; sim.cals=[]; sim.eng.fresh=true; sim.eng.clearM(); refresh(); const msg={linear:'Linear probe (high frequency, flat footprint).',curved:'Curved probe (wide deep field).',phased:'Phased array (small footprint between ribs).'}[pt]; toast(pt!==sim.sc.probe?`${msg} Note: ${sim.sc.probe} is recommended here.`:msg); });
document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>{ P3.preset(b.dataset.cam); refresh(); });
/* the gown changes only what the 3D view draws: never the probe, the needle or the scan */
P3.gown=saved.gown!==false; $('gown').onclick=()=>{ saved.gown=P3.gown=!P3.gown; store.set(saved); refresh(); toast(P3.gown?'Gown on.':exam?'Gown off. Landmark names stay hidden in Test mode.':'Gown off. Dots mark the landmarks at this site.'); };
$('tuneBtn').onclick=()=>setTune($('tuning').hidden);
$('tuneClose').onclick=()=>{ setTune(false); $('tuneBtn').focus(); };
$('focusRail').onclick=()=>{ const on=document.body.classList.toggle('focus-scan'); $('focusRail').setAttribute('aria-pressed',on); };
$('gripHelp').onclick=()=>{ MAP.helpLabels=!MAP.helpLabels; $('gripHelp').setAttribute('aria-pressed',!!MAP.helpLabels); };
$('clearCal').onclick=()=>{ sim.cal=null; sim.cals=[]; sim.ivcCalc=[]; refresh(); };
document.querySelectorAll('#mobTabs [data-mtab]').forEach(b=>b.onclick=()=>setMTab(b.dataset.mtab));
$('mobDock').addEventListener('click',e=>{ const act=e.target.closest('[data-md]')?.dataset.md; if(!act) return;
  if(act==='g-') step1('gain',-2); else if(act==='g+') step1('gain',2); else if(act==='d-') step1('depth',-1); else if(act==='d+') step1('depth',1);
  else if(act==='back') $('back1').click(); else if(act==='out') $('out').click(); else if(act==='fwd') $('fwd1').click(); else if(act==='wire') $('wire').click(); else if(act==='confirm') $('confirm').click(); });
$('dual').onclick=()=>{ if(!ready||quiz||sim.m.mode!=='b') return; if(sim.m.dual){ sim.m.dual=null; sim.cal=null; refresh(); toast('Dual screen off.'); return; } const[lPx]=sim.toPx(0,0),[rPx]=sim.toPx(1,0),[lB]=sim.toPx(0,sim.depth),[rB]=sim.toPx(1,sim.depth),x0=Math.max(0,Math.floor(Math.min(lPx,lB)-2)),x1=Math.min(gl.width,Math.ceil(Math.max(rPx,rB)+2)),y0=Math.max(0,sim.top),y1=Math.min(gl.height,sim.top+sim.vp[3]),sw=Math.max(2,x1-x0),sh=Math.max(2,y1-y0),c=document.createElement('canvas'); c.width=sw; c.height=sh; c.getContext('2d').drawImage(gl,x0,y0,sw,sh,0,0,sw,sh); sim.m.dual={cv:c,depth:sim.depth,probe:sim.probeType,press:sim.press,rot:sim.pose.rot}; sim.m.frozen=false; sim.cal=null; clearCine(); refresh(); toast('Dual screen on. Left frame frozen; right side is live.'); };
$('copyImg').onclick=()=>{ copySnap=true; };
$('refPeek').onclick=()=>{ refOn=!refOn; if(refOn) renderRef(); else $('refCard').hidden=true; refresh(); };
$('refClose').onclick=()=>{ refOn=false; $('refCard').hidden=true; refresh(); };
$('dopSound').onclick=()=>{ const on=dopAudio.toggle(); refresh(); toast(on?'Doppler audio on.':'Doppler audio muted.'); };
$('flushBtn').onclick=()=>{ sim.ph.flush=.01; toast('10 mL agitated saline injected. Watch the right atrium.'); };
$('postBack').onclick=()=>{ if(!postCheck) return; const pc=postCheck; postCheck=null; load(pc.fromMod,mod.steps.length-1); skips=pc.skips; report=pc.fromReport; lesson(); refresh(); refocus(); };
$('dnttBtn').onclick=()=>{ if(dntt){ dntt=null; toast('Tip-track drill ended.'); } else { dntt={stage:0,cycles:0,total:3,lastLen:sim.needle?.len||0}; toast('Tip-track drill started. Walk the probe and tip in turn.'); } refresh(); };
function syncDntt(){ const box=$('dnttBox'); if(!dntt||exam||mod.plane!=='out'||sim.wire){ box.hidden=true; return; } box.hidden=false; const done=dntt.cycles>=dntt.total;
  const txt=done?'Drill complete: 3 clean walk-the-tip cycles. Now advance into the target.':dntt.stage===0?'Break the skin and bring the needle tip into the beam.':dntt.stage===1?`Cycle ${dntt.cycles+1} of ${dntt.total}: slide the probe away from entry until the bright dot vanishes.`:`Cycle ${dntt.cycles+1} of ${dntt.total}: keep the probe still and advance 2–4 mm until the tip dot reappears.`;
  box.innerHTML=`<strong>Tip-track drill (${Math.min(dntt.cycles,dntt.total)}/${dntt.total})</strong><span>${txt}</span>`; }
function updateDntt(){ if(!dntt||dntt.cycles>=dntt.total||!sim.needle||sim.wire) return; const cr=needleCrossing(); if(!cr){ if(dntt.stage!==0){ dntt.stage=0; syncDntt(); } return; }
  if(dntt.stage===0&&cr.tipInBeam){ dntt.stage=1; syncDntt(); }
  else if(dntt.stage===1&&!cr.inSeg){ dntt.stage=2; dntt.lastLen=sim.needle.len; syncDntt(); }
  else if(dntt.stage===2&&cr.tipInBeam&&sim.needle.len>=dntt.lastLen+.12){ dntt.cycles++; dntt.stage=dntt.cycles>=dntt.total?3:1; toast(dntt.cycles>=dntt.total?'Tip-track drill complete!':`Cycle ${dntt.cycles} of ${dntt.total} done.`); syncDntt(); } }
function startPostCheck(kind){ const pc={fromMod:mod.id,fromReport:report,skips,kind,hadLung:!!report?.hadLung}; postCheck=pc; sim.m.dual=null; sim.m.frozen=false; clearCine(); $('needle').hidden=$('nfine').hidden=true;
  if(kind==='saline'){ sim.load('heart'); sim.pose={...VIEWS.sub.pose}; sim.depth=20; sim.ph.flush=.01; P3.reset(undefined,undefined,'heart'); toast('Agitated saline flush: watch bright bubbles swirl in the right atrium.'); }
  else { sim.load('lung'); sim.pose={x:2.4,y:8.6,rot:-90,tilt:0,rock:0}; sim.depth=10; sim.lung=pc.hadLung?LUNGS.ptx:LUNGS.normal; P3.reset(undefined,undefined,'lung'); toast(pc.hadLung?'Warning: pleura was punctured. Check for absent lung sliding!':'Check the pleural line on the upper chest for normal lung sliding.'); }
  sim.basis=basisOf(sim.pose,sim.sc.skin); sim.ecgHist=[]; ready=false; $('wait').hidden=false; $('stage').classList.remove('ready'); $('patients').hidden=true; lesson(); refresh(); }
$('autogain').onclick=()=>{ if(sim.m.frozen||!ready) return; const w=64,h=64,c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.drawImage(gl,0,0,w,h); const d=x.getImageData(0,0,w,h).data; const bands=Array.from({length:6},()=>[]); let sum=0,cnt=0;
  for(let y=8;y<h-6;y++)for(let i=8;i<w-8;i++){ const k=(y*w+i)*4,l=(d[k]+d[k+1]+d[k+2])/765; if(l<.02) continue; const b=clamp(Math.floor((y-8)/(h-14)*6),0,5); bands[b].push(l); sum+=l; cnt++; }
  if(!cnt) return; const mean=sum/cnt,delta=clamp(Math.round((.34-mean)*34),-16,16); sim.m.gain=clamp(sim.m.gain+delta,-18,16);
  sim.m.tgc=bands.map(a=>{ if(a.length<4) return 0; const m=a.reduce((u,v)=>u+v,0)/a.length; return clamp(Math.round((mean-m)*22),-8,8); });
  refresh(); toast('Auto-gain applied.'); };
$('cinePos').oninput=e=>{cinePlay=false;cineIdx=clamp(+e.target.value,0,Math.max(0,cine.length-1));syncCine()};
$('cinePrev').onclick=()=>{cinePlay=false;cineIdx=clamp(cineIdx-1,0,Math.max(0,cine.length-1));syncCine()};
$('cineNext').onclick=()=>{cinePlay=false;cineIdx=clamp(cineIdx+1,0,Math.max(0,cine.length-1));syncCine()};
$('cinePlay').onclick=()=>{cinePlay=!cinePlay;cineLast=performance.now();syncCine()};
for(const k of['stand','off']) $(k).oninput=e=>{nset[k]=+e.target.value;placeNeedle();refresh()}; $('ang').oninput=e=>aimNeedle(+e.target.value,nset.aim); $('aim').oninput=e=>aimNeedle(nset.ang,+e.target.value);
$('len').oninput=e=>moveNeedle(+e.target.value); $('fwd1').onclick=()=>moveNeedle((sim.needle?.len||0)+.2); $('back1').onclick=()=>moveNeedle((sim.needle?.len||0)-.2); $('out').onclick=()=>moveNeedle(0); $('wire').onclick=()=>{ threadWire(); refocus('#confirm'); }; $('confirm').onclick=()=>{ confirmWire(); refocus(); };
$('freeze').onclick=()=>{sim.m.frozen=!sim.m.frozen;hover=null;cinePlay=false;if(sim.m.frozen){captureCine();cineIdx=cine.length-1;}else{sim.cal=null;}refresh()}; $('color').onclick=()=>{sim.m.color=!sim.m.color;refresh()}; $('tint').onclick=()=>{sim.m.tint=!sim.m.tint;hover=null;refresh();if(sim.m.tint&&!sim.m.frozen)toast('Tap to identify tissue. Freeze in B-mode for labels.')}; $('cutaway').onclick=()=>{cutaway=!cutaway;refresh();toast(cutaway?'3D cutaway on. See vessels, nerves, nearby muscles and the live scan slice.':'3D cutaway off.')}; $('measure').onclick=()=>{sim.measure=!sim.measure;if(!sim.measure){sim.cal=null;sim.cals=[];}else toast('Drag on the image to measure. Drag again to keep up to 3 calipers.');refresh()};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{sim.m.mode=b.dataset.mode;sim.m.frozen=false;sim.m.dual=null;sim.cal=null;sim.cals=[];sim.spec=[];sim.ecgHist=[];sim.vti=null;sim.beatA=null;sim.vtis=[];sim.eng.clearM();clearCine();if(sim.m.mode!=='b')toast(sim.m.mode==='m'?'Drag the dotted line on the image.':'Drag the gate into the blood flow.');refresh()});
$('guide').onclick=()=>{guide=!guide;refresh()}; $('quiz').onclick=()=>quiz?endQuiz():sim.m.mode==='b'?(sim.m.dual=null,ask()):toast('Switch to B-mode first.'); $('save').onclick=()=>{snap=true}; $('prog').onclick=progress; $('reject').onclick=reject;
/* changing Test mode restarts the lesson, so ask first when there is work to lose */
function askExam(on){ clearTimeout(examAsk); examAsk=on?setTimeout(()=>askExam(false),4500):0; const e=$('exam'),t=!on?'Test mode':exam?'Leave and restart?':'Restart in Test mode?'; e.querySelector('span').textContent=t; e.setAttribute('aria-label',t); }
$('exam').onclick=()=>{ if(!examAsk&&(step>0||sim.needle?.len>=.05)){ askExam(true); toast(exam?'Press again to leave Test mode and restart this lesson.':'Press again to restart this lesson in Test mode.'); return; } exam=!exam; document.body.classList.toggle('exam',exam); if(exam){sim.m.tint=false;cutaway=false;guide=false} load(mod.id); toast(exam?'Test mode. Hints, labels and the guide are off.':'Test mode off.'); };
$('reset').onclick=()=>{sim.press=0;pressLocked=false;glide({...sim.sc.pose,...mod.pose,...(mod.px?{x:mod.px}:{})})}; $('flip').onclick=()=>glide({rot:(G?G.to.rot:sim.pose.rot)+90},450); $('upright').onclick=()=>upright();
$('pick').onclick=picker; $('prevL').onclick=()=>load(MODULES[at()-1].id); $('nextL').onclick=()=>load(MODULES[at()+1].id); $('info').onclick=e=>{if(e.target===$('info'))$('info').close()}; $('nowbar').onclick=()=>{ if(innerWidth<=640){ setMTab('lesson'); } else if(document.body.classList.contains('focus-scan')){ document.body.classList.remove('focus-scan'); $('focusRail').setAttribute('aria-pressed',false); } else { $('lesson').scrollIntoView({behavior:calm.matches?'auto':'smooth'}); } }; $('fine').open=saved.fine===true; $('fine').ontoggle=()=>{saved.fine=$('fine').open;store.set(saved)}; addEventListener('hashchange',()=>{const h=location.hash.slice(1).split('?')[0];if(h&&h!==mod.id&&MODULES.some(m=>m.id===h))load(h)});
const HOW=`<h2 id="infoTitle" tabindex="-1">How to use the trainer</h2><h3>Reading the image</h3><p>Choose Anatomy to see structures in colour, or Cutaway under the 3D patient to see vessels, nerves, organs and the live ultrasound slice inside the body. At the neck, below the collarbone, in the groin and behind the knee it also shows the nearby muscles, see-through so that the vessels stay in view. Around the chest it shows the lungs in the same way. Use Colour for directional flow or open Tuning for Power Doppler, steering and vertical TGC. Tap or point to name a structure. Freeze in B-mode to scrub the cine loop or view anatomical callouts.</p><h3>Finding your place on the patient</h3><p>The small outline shows where the probe is. The patient lies face up, so their right is on your left. Choose Gown to take the gown and drape off: dots then mark the landmarks at this site, and on the neck and chest the edges of the main muscles show faintly. Choose Whole body to see the whole patient, and choose it again to go back to the probe. The names of the landmarks are hidden in Test mode.</p><h3>Holding the probe</h3><p>Drag the tail to fan and rock. Drag the middle to slide. Drag the round arrow, or scroll over the probe, to turn. Drag the double arrow toward the skin to press. Right-click, double-click or press and hold the probe for quick controls, including Hold pressure for Dual comparisons. Drag the background to look around, or tap ? on the 3D view for inline handle labels.</p><h3>Holding the needle</h3><p>Drag the end of the syringe to aim the needle. Drag the middle of the syringe along the needle, or scroll over it, to advance or withdraw. Before the needle is in, drag its shaft to move the entry point. Right-click, double-click or press and hold the syringe for quick controls.</p>`;
const KEYS_HTML=`<h2 id="infoTitle" tabindex="-1">Keyboard &amp; two-handed workflow</h2><p>Tip: use your <b>left hand</b> on the keyboard to slide and fan the probe, and your <b>right hand</b> on the mouse to aim and advance the syringe — just like bedside scanning.</p><label class="key-opt"><input id="hkToggle" type="checkbox" ${saved.hotkeys!==false?'checked':''}> Enable single-key scanner shortcuts (F, C, V, M, X, R, G, B)</label><div class="keygrid"><div><h3>Probe (left hand)</h3><dl class="kdl"><dt>Arrows</dt><dd>Slide probe on skin</dd><dt>Q / E</dt><dd>Rotate probe</dd><dt>W / S</dt><dd>Tilt (fan) beam</dd><dt>A / D</dt><dd>Rock (heel-toe)</dd><dt>Space (hold)</dt><dd>Press down</dd><dt>Shift + key</dt><dd>5× larger step</dd></dl></div><div><h3>Needle &amp; scanner</h3><dl class="kdl"><dt>I / K</dt><dd>Steeper / flatter angle</dd><dt>J / L</dt><dd>Aim left / right</dd><dt>O / U</dt><dd>Advance / withdraw</dd><dt>F · C · V</dt><dd>Freeze · Colour · Dual</dd><dt>M · X · R</dt><dd>Measure · Cutaway · Reset</dd><dt>G · B</dt><dd>Gown · Whole body</dd><dt>Image focus</dt><dd>Arrows nudge calipers/gate; Enter switches end</dd><dt>?</dt><dd>Open this guide</dd></dl></div></div><button id="shut">Close</button>`;
function showKeys(){ const D=$('info'); D.className='keysd'; D.setAttribute('aria-labelledby','infoTitle'); D.innerHTML=KEYS_HTML.replace('${saved.hotkeys!==false?\'checked\':\'\'}',''); D.querySelector('#hkToggle').checked=saved.hotkeys!==false; D.querySelector('#hkToggle').onchange=e=>{ saved.hotkeys=e.target.checked; store.set(saved); }; D.showModal(); D.scrollTop=0; $('infoTitle')?.focus({preventScroll:true}); $('shut').onclick=()=>D.close(); }
$('keysBtn').onclick=showKeys;
$('about').onclick=()=>{ const D=$('info'); D.className=''; D.setAttribute('aria-labelledby','infoTitle'); D.innerHTML=HOW+`<div class="row"><button id="runTour" class="hot">Start 30-second probe grip tour</button><button id="shareAbout">Copy lesson share link</button></div><h2>Sources and points to check</h2><p>A clinician should check these points before new staff use this tool.</p><dl>${REVIEW.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl><h3>Sources used</h3><ul>${SOURCES.map(s=>`<li><a href="${s[1]}">${s[0]}</a></li>`).join('')}</ul><button id="shut">Close</button>`; D.showModal(); D.scrollTop=0; $('infoTitle')?.focus({preventScroll:true}); $('shut').onclick=()=>D.close(); };
document.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const d=b.dataset; if(d.go){ $('info').close(); load(d.go); } else if(d.ans!=null){answered=+d.ans;lesson()} else if(b.id==='retry'){answered=null;lesson()} else if(b.id==='resume') load(mod.id,saved.far[mod.id]); else if(b.id==='next') advance(); else if(b.id==='skip') advance(true); else if(b.id==='restart') load(mod.id); else if(b.id==='mystery'||b.id==='mystery2') mystery(); else if(b.id==='newpt'||b.id==='newpt2') newPatient(); else if(d.name!=null&&quiz) mark(d.name); else if(b.id==='nextq') ask(); else if(b.id==='endq') endQuiz(); else if(d.case){kase.pick=d.case;record({kase:CASES[mod.id].opts[kase.k],ok:d.case===kase.k?1:0});caseBox();refresh()}
  else if(b.id==='sniff'){sim.ph.sn=1;toast('The patient sniffs.')} else if(b.id==='legs'){sim.legs=!sim.legs;toast(sim.legs?'Legs raised. Watch for about 6 seconds.':'Legs down.');refresh()} else if(b.id==='salineHeart'){sim.ph.flush=.01;toast('Agitated saline injected. Watch the right atrium.')}
  else if(b.id==='headTilt'){sim.head=!sim.head;toast(sim.head?(mod.scene==='femoral'?'Bed tilted head-up: femoral vein widens.':'Bed tilted 10° head-down: vein fills.'):'Bed flat.');refresh()}
  else if(b.id==='valsalva'){sim.ph.val=1;toast('Patient bears down (Valsalva): vein distends briefly.')}
  else if(b.id==='headTurn'){sim.headTurn=!sim.headTurn;toast(sim.headTurn?'Head turned far left: notice the vein sliding over the carotid.':'Head neutral.');refresh()}
  else if(b.id==='femalePelvis'){sim.female=!sim.female;toast(sim.female?'Female pelvis. The uterus lies behind and above the bladder. Free fluid collects behind it.':'Male pelvis.');refresh()}
  else if(d.blog){ const v=sim.calCm(); if(!v){ toast('Use Measure to drag across the bladder first.',1); } else { sim.bCalc[d.blog]=v; patients(); toast(`Logged ${d.blog.toUpperCase()} = ${v.toFixed(1)} cm.`); } }
  else if(d.dvt==='knee'){ if(quiz) endQuiz(); if(sim.key==='knee') glide({...sim.sc.pose},700); else moveTo('knee',{pose:{...SCENES.knee.pose,x:1.4,y:2.2},depth:SCENES.knee.depth}); }
  else if(d.dvt!=null){ const to={...SCENES.femoral.pose,x:.7,y:+d.dvt,rot:0}; if(sim.key==='femoral') glide(to,700); else { if(quiz) endQuiz(); moveTo('femoral',{pose:to,depth:SCENES.femoral.depth}); } }
  else if(b.id==='runTour'){ $('info').close(); startTour(); toast('Grip tour started on the 3D probe panel.'); }
  else if(b.id==='tourDismiss'){ tour=null; saved.toured=1; store.set(saved); syncTour(); refocus('#map'); }
  else if(b.id==='shareCase'||b.id==='shareAbout'){ navigator.clipboard.writeText(shareUrl()).then(()=>toast('Share link copied to clipboard.'),()=>toast('Copy was blocked.',1)); }
  else if(b.id==='chkSaline'){startPostCheck('saline')} else if(b.id==='chkLung'){startPostCheck('lung')}
  else if(b.id==='flushBtn2'){$('flushBtn').click()} else if(b.id==='postBack2'){$('postBack').click()}
  else if(d.stepAct==='ref'){$('refPeek').click();lesson()} else if(d.stepAct==='dntt'){$('dnttBtn').click();lesson()}
  else if(d.win){ if(quiz) endQuiz(); if(d.win!==sim.key) moveTo(d.win); } else if(d.zone){if(quiz) endQuiz();sim.m.frozen=false;sim.cal=null;glide({...sim.sc.pose,x:+d.zone>5?2.4:-3,y:+d.zone},900);sim.depth=+d.zone<3?15:10;sim.eng.clearM();sim.eng.fresh=true;refresh()}
  else if(b.id==='again'){ report=null; step=0; skips=0; G=null; const r=()=>Math.random()*2-1,q={...sim.sc.pose,...mod.pose}; sim.load(mod.scene); const k=mod.scene==='radial'?.5:1; startOff(q,()=>({x:r()*.9*k,y:r()*.8*k,rot:r()*20})); sim.basis=basisOf(sim.pose,sim.sc.skin); sim.cal=null; resetNeedle(); lesson(); refresh(); } });
document.addEventListener('change',e=>{ if(e.target.id==='body'&&e.target.value){ anon=false; seat(build(e.target.value)); const n=e.target.value!=='average'&&!sim.pt?.clot&&sim.pt?.note; if(n&&!exam) toast(n); } if(e.target.id==='pat'){ if(setOf()[e.target.value]){kase=null;setPatient(e.target.value);patients();refresh()} } if(e.target.id==='jump'&&e.target.value&&mod.kind==='fast'){ const v=FVIEWS[e.target.value]; e.target.value=''; if(quiz) endQuiz(); moveTo(v.on,v); } else if(e.target.id==='jump'&&e.target.value&&mod.kind==='aorta'){ const v=AVIEWS[e.target.value]; e.target.value=''; if(quiz) endQuiz(); sim.m.frozen=false; glide(v.pose,800); sim.depth=v.depth; sim.cal=null; refresh(); } else if(e.target.id==='jump'&&e.target.value){if(quiz) endQuiz();sim.m.frozen=false;const v=VIEWS[e.target.value];glide(v.pose,900);sim.depth=v.depth;sim.eng.fresh=true;sim.cal=null;e.target.value='';refresh()} });
const keys={ArrowLeft:['x',-.1],ArrowRight:['x',.1],ArrowUp:['y',.1],ArrowDown:['y',-.1],q:['rot',2],e:['rot',-2],w:['tilt',1],s:['tilt',-1],a:['rock',-1],d:['rock',1]};
/* which sign of the aim is to the operator's right */
const right=()=>mod.plane==='in'?-1:1;
const nkeys={i:f=>aimNeedle(nset.ang+f,nset.aim),k:f=>aimNeedle(nset.ang-f,nset.aim),j:f=>aimNeedle(nset.ang,nset.aim-f*right()),l:f=>aimNeedle(nset.ang,nset.aim+f*right()),o:f=>moveNeedle(sim.needle.len+.05*f),u:f=>moveNeedle(sim.needle.len-.05*f)};
for(const c of[map,ov]){ c.addEventListener('keydown',e=>{ if(e.ctrlKey||e.metaKey||e.altKey) return;
  if(c===ov&&sim.measure&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.key)){ e.preventDefault(); const st=(e.shiftKey?24:6)*(ov.width/Math.max(1,ov.clientWidth)); if(!sim.cal) sim.cal=[ov.width*.4,ov.height*.45,ov.width*.6,ov.height*.45]; if(e.key==='Enter'){ calFocusEnd=1-calFocusEnd; toast(calFocusEnd?'Adjusting caliper end B.':'Adjusting caliper end A.'); return; } const ix=calFocusEnd?2:0; if(e.key==='ArrowLeft') sim.cal[ix]=clamp(sim.cal[ix]-st,0,ov.width); if(e.key==='ArrowRight') sim.cal[ix]=clamp(sim.cal[ix]+st,0,ov.width); if(e.key==='ArrowUp') sim.cal[ix+1]=clamp(sim.cal[ix+1]-st,0,ov.height); if(e.key==='ArrowDown') sim.cal[ix+1]=clamp(sim.cal[ix+1]+st,0,ov.height); return; }
  if(c===ov&&sim.m.mode!=='b'&&e.shiftKey&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){ e.preventDefault(); if(e.key==='ArrowLeft') sim.m.mline=clamp(sim.m.mline-.03,.02,.98); if(e.key==='ArrowRight') sim.m.mline=clamp(sim.m.mline+.03,.02,.98); if(e.key==='ArrowUp') sim.m.gateD=clamp(sim.m.gateD-.03,.05,.98); if(e.key==='ArrowDown') sim.m.gateD=clamp(sim.m.gateD+.03,.05,.98); return; }
  if(e.key===' '){spaceHeld=true;sim.press=.8;refresh();e.preventDefault();return} const nk=mod.kind==='line'&&sim.needle&&!sim.wire&&nkeys[e.key.toLowerCase()]; if(nk){ e.preventDefault(); nk(e.shiftKey?5:1); return; } const k=keys[e.key.length===1?e.key.toLowerCase():e.key]; if(!k) return; e.preventDefault(); const f=(e.shiftKey?5:1)*(k[0].length===1?(sim.key==='heart'?3:sim.key==='radial'?.4:1):1); setPose(k[0],sim.pose[k[0]]+k[1]*f); refresh(); });
 c.addEventListener('keyup',e=>{if(e.key===' '){spaceHeld=false;if(!pressLocked){sim.press=0;refresh()}}});
 c.addEventListener('blur',()=>{if(spaceHeld){spaceHeld=false;if(!pressLocked){sim.press=0;refresh()}}}); }
document.addEventListener('keydown',e=>{ if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey) return; if(e.key==='Escape'&&!$('tuning').hidden){ setTune(false); $('tuneBtn').focus(); return; } const tag=document.activeElement?.tagName; if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA') return; if(e.key==='?'){ e.preventDefault(); $('info').open?$('info').close():showKeys(); return; } if($('info').open||saved.hotkeys===false) return;
  const lk=e.key.toLowerCase(); if(lk==='f'&&!$('freeze').disabled){ e.preventDefault(); $('freeze').click(); } else if(lk==='c'){ e.preventDefault(); $('color').click(); } else if(lk==='v'&&!$('dual').disabled){ e.preventDefault(); $('dual').click(); } else if(lk==='m'){ e.preventDefault(); $('measure').click(); } else if(lk==='x'&&!$('cutaway').disabled){ e.preventDefault(); $('cutaway').click(); } else if(lk==='r'){ e.preventDefault(); $('reset').click(); } else if(lk==='g'&&!$('gown').hidden){ e.preventDefault(); $('gown').click(); } else if(lk==='b'&&P3.canBare(sim.key)){ e.preventDefault(); document.querySelector('[data-cam=whole]').click(); } });
document.addEventListener('visibilitychange',()=>{ if(document.hidden) dopAudio.set(0,false); });
/* The 3D probe is held like a real one: tail to fan and rock, middle to slide, ring to turn, side grip to press. The background turns the view. */
MAP.landmarks=()=>!exam; MAP.corner=()=>[$('loc').hidden?0:78,$('loc').hidden?0:134,58]; MAP.grips=true; MAP.hint=()=>!saved.held&&!calm.matches; MAP.calm=calm; const px=e=>{const r=map.getBoundingClientRect();return[(e.clientX-r.left)*map.width/r.width,(e.clientY-r.top)*map.height/r.height]},mp=e=>MAP.toWorld(...px(e)),dpr=()=>map.width/map.clientWidth,wrapA=a=>((a+180)%360+360)%360-180;
const SAY={tail:'Drag to fan and rock',body:'Drag to slide',turn:'Drag to turn',press:'Drag toward the skin to press',needle:'Drag along the needle to advance or withdraw',naim:'Drag to aim the needle',nslide:'Drag to move the entry point',view:'Drag to look around'},ptrs=new Map(); let lp=0;
const partAt=(e,q=px(e))=>MAP.three?P3.hit(...q,(e.pointerType==='touch'?12:3)*dpr())||'view':'body',tip=(k,v)=>{ const e=$('grip'),t=k?(v||SAY[k]):''; if(e.textContent!==t) e.textContent=t; };
/* set tilt and rock so the beam runs along a; the turn about the skin stays as it is */
const lay=a=>{ const b=sim.basis,n=V3.dot(a,b.n); setPose('rock',Math.asin(clamp(V3.dot(a,b.l0),-1,1))/RAD); setPose('tilt',Math.atan2(V3.dot(a,b.e0),Math.max(n,.02))/RAD); };
const onNeedle=k=>k==='needle'||k==='naim'||k==='nslide',aimSay=()=>`Angle ${Math.round(nset.ang)}°, aim ${Math.abs(Math.round(nset.aim))}°${Math.round(nset.aim)?nset.aim*right()>0?' right':' left':''}`,entrySay=()=>`Probe gap ${cm(nset.stand,2)}, side ${cm(nset.off,2)}`;
const angles=()=>`Tilt ${Math.round(sim.pose.tilt)}°, rock ${Math.round(sim.pose.rock)}°`;
map.onpointerdown=e=>{ if(!sim.basis) return; G=null; if(!saved.held){ saved.held=1; store.set(saved); } closeMenu(); map.setPointerCapture(e.pointerId); const q=px(e),w=mp(e),p=sim.pose; ptrs.set(e.pointerId,q); clearTimeout(lp);
  if(ptrs.size===2&&MAP.three){ if(drag?.k==='press') sim.press=drag.p0; const[a,b]=[...ptrs.values()]; P3.hold(true); drag={k:'two',a:Math.atan2(b[1]-a[1],b[0]-a[0]),rot:p.rot}; MAP.on='turn'; return; }
  if(ptrs.size>2) return; let k=partAt(e,q); if(k==='tail'&&(e.shiftKey||e.button===2)) k='twist'; if(e.button===2&&k!=='twist') return;
  P3.hold(true); drag={k:k==='body'?'move':k,q,dx:p.x-w[0],dy:p.y-w[1],rot:p.rot,p0:sim.press,id:e.pointerId}; if(k==='tail') drag.o=[MAP.tail[0]-q[0],MAP.tail[1]-q[1]]; if(k==='naim'){ const n=P3.grip.n; drag.o=n.aim?[n.aim[0]-q[0],n.aim[1]-q[1]]:[0,0]; } if(k==='nslide') drag.e=[sim.needle.entry[0]-w[0],sim.needle.entry[1]-w[1]]; if(k==='needle') drag.n={...P3.grip.n,len:sim.needle.len}; if(k==='turn') drag.a=around(q); if(k==='body'&&MAP.three) { const f=P3.foot(sim); drag.f=[f[0]-q[0],f[1]-q[1]]; } MAP.on=k==='twist'?'turn':k; map.style.cursor='grabbing';
  if(e.pointerType==='touch'&&k!=='view') { const D=drag,open=()=>{ if(drag===D&&!D.far){ end(e); openMenu(e.clientX,e.clientY,onNeedle(k)); } }; lp=setTimeout(()=>{lp=setTimeout(()=>{lp=setTimeout(open,40)},40)},560); } };
map.onpointermove=e=>{ const q=px(e); if(!drag||!drag.k){ if(e.pointerType!=='touch'&&MAP.three){ const k=partAt(e,q); MAP.on=k; map.style.cursor=k==='view'?'move':'grab'; tip(k); } return; } if(!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId,q); const k=drag.k,D=dpr();
  if(k==='two'){ if(ptrs.size<2) return; const[a,b]=[...ptrs.values()]; setPose('rot',drag.rot-(Math.atan2(b[1]-a[1],b[0]-a[0])-drag.a)/RAD); tip('turn',`Turn ${Math.round(sim.pose.rot)}°`); refresh(); return; }
  if(!drag.far){ if(Math.hypot(q[0]-drag.q[0],q[1]-drag.q[1])<3*D) return; drag.far=true; clearTimeout(lp); } drag.to=q;
  if(!ready) pull(1); };
/* the held part eases onto the pointer once per drawn frame, which hides hand tremor and whole-pixel steps */
function pull(f){ if(!drag?.k||!drag.far||drag.k==='two') return; const k=drag.k,D=dpr(),a=drag.at||drag.q,t=drag.to,near=Math.hypot(t[0]-a[0],t[1]-a[1])<.3; if(near&&a[0]===t[0]&&a[1]===t[1]&&!['move','tail','naim'].includes(k)) return; const q=drag.at=near||f>=1?t:[a[0]+(t[0]-a[0])*f,a[1]+(t[1]-a[1])*f];
  if(k==='view'){ const l=drag.l||drag.q; P3.orbit(-(q[0]-l[0])/D*.45,(q[1]-l[1])/D*.35); drag.l=q; syncCam(); return; }
  if(k==='tail'){ lay(P3.lean(sim,q[0]+drag.o[0],q[1]+drag.o[1]).map(v=>-v)); tip(k,angles()); }
  else if(k==='twist'){ setPose('rot',drag.rot+(q[0]-drag.q[0])/D*.6); tip('turn',`Turn ${Math.round(sim.pose.rot)}°`); }
  else if(k==='turn'){ setPose('rot',drag.rot+wrapA(around(q)-drag.a)); tip(k,`Turn ${Math.round(sim.pose.rot)}°`); }
  else if(k==='naim'){ if(!sim.needle||sim.wire) return; pointNeedle(P3.swing(sim,q[0]+drag.o[0],q[1]+drag.o[1]).map(v=>-v)); tip(k,aimSay()); return; }
  else if(k==='nslide'){ const w=MAP.toWorld(...q); enterAt(w[0]+drag.e[0],w[1]+drag.e[1]); tip(k,entrySay()); return; }
  else if(k==='needle'){ const n=drag.n; if(sim.needle&&!sim.wire) moveNeedle(clamp(n.len+((q[0]-drag.q[0])*n.x+(q[1]-drag.q[1])*n.y)/n.l,0,+$('len').max)); tip(k,`Needle ${cm(sim.needle?.len||0)} in`); }
  else if(k==='press'){ const g=P3.grip,t=-((q[0]-drag.q[0])*g.dx+(q[1]-drag.q[1])*g.dy)/D; sim.press=clamp(drag.p0+t/55,0,1); tip(k,sim.press<.1?'Light pressure':sim.press<.6?'Moderate pressure':'Firm pressure'); }
  else if(k==='move'){ if(drag.f){ const[x,y]=P3.slide(sim,q[0]+drag.f[0],q[1]+drag.f[1]); setPose('x',x); setPose('y',y); } else { const w=MAP.toWorld(...q); setPose('x',w[0]+drag.dx); setPose('y',w[1]+drag.dy); } tip('body','Sliding'); } refresh(); }
const around=q=>{ if(MAP.three) return P3.spin(...q); const w=MAP.toWorld(...q); return Math.atan2(w[1]-sim.pose.y,w[0]-sim.pose.x)/RAD; };
const end=e=>{ ptrs.delete(e.pointerId); clearTimeout(lp); if(!drag?.k) return; pull(1); if(drag.k==='press'){ sim.press=drag.p0; refresh(); } drag=null; ptrs.clear(); P3.hold(false); MAP.on=null; map.style.cursor=''; tip(null); };
map.onpointerup=map.onpointercancel=map.onlostpointercapture=end; map.onpointerleave=()=>{ if(!drag){MAP.on=null;tip(null)} };
map.addEventListener('wheel',e=>{ const k=MAP.three&&!e.ctrlKey&&!drag?partAt(e):'view'; if(k==='view') return; e.preventDefault(); if(onNeedle(k)){ moveNeedle((sim.needle?.len||0)-clamp(e.deltaY||e.deltaX,-40,40)*.0025); tip('needle',`Needle ${cm(sim.needle?.len||0)} in`); return; } setPose('rot',sim.pose.rot+clamp(e.deltaY||e.deltaX,-40,40)*.15); tip('turn',`Turn ${Math.round(sim.pose.rot)}°`); refresh(); },{passive:false});
/* quick controls on the probe */
const menu=$('pmenu'),upright=()=>glide({tilt:0,rock:0},450),step1=(id,n)=>{ const i=$(id); if(i.disabled) return; i.value=+i.value+n*(+i.step||1); i.dispatchEvent(new Event('input')); };
const PM={freeze:()=>$('freeze').click(),color:()=>$('color').click(),tint:()=>$('tint').click(),flip:()=>$('flip').click(),up:upright,'press-lock':()=>{pressLocked=!pressLocked;sim.press=pressLocked?.85:0;refresh();toast(pressLocked?'Firm pressure held. Tap Freeze or Dual to compare.':'Pressure released.')},'depth-':()=>step1('depth',-1),'depth+':()=>step1('depth',1),'gain-':()=>step1('gain',-2),'gain+':()=>step1('gain',2)};
const NM={in:'fwd1',back:'back1',out:'out',wire:'wire'}; for(const k in NM) PM['n-'+k]=()=>$(NM[k]).click();
const gray=()=>{ for(const b of menu.querySelectorAll('[data-pm^=gain],[data-pm^=depth]')) b.disabled=sim.m.frozen; const pl=menu.querySelector('[data-pm="press-lock"]'); if(pl) pl.setAttribute('aria-pressed',pressLocked); for(const k in NM) menu.querySelector(`[data-pm=n-${k}]`).disabled=$(NM[k]).disabled||$(NM[k]).hidden; };
function openMenu(x,y,nd=false){ menu.hidden=false; menu.setAttribute('aria-label',nd?'Quick needle controls':'Quick probe controls'); for(const b of menu.children) b.hidden=b.hasAttribute('data-n')!==nd; gray(); for(const k of['freeze','color','tint']){ const b=menu.querySelector(`[data-pm=${k}]`); b.setAttribute('aria-pressed',$(k).getAttribute('aria-pressed')); b.disabled=$(k).disabled; if(k==='tint'&&exam) b.hidden=true; } const r=menu.getBoundingClientRect(); menu.style.left=clamp(x,6,innerWidth-r.width-6)+'px'; menu.style.top=clamp(y,6,innerHeight-r.height-6)+'px'; window.ANIM?.menu?.(menu); menu.querySelector('button:not([hidden]):not(:disabled)')?.focus({preventScroll:true}); }
function closeMenu(refocus=false){ menu.hidden=true; if(refocus) map.focus(); }
menu.addEventListener('click',e=>{ const k=e.target.closest('[data-pm]')?.dataset.pm; if(!k) return; PM[k](); if(k==='n-wire'||k==='n-out') closeMenu(true); else gray(); if('freeze color tint'.includes(k)) menu.querySelector(`[data-pm=${k}]`).setAttribute('aria-pressed',$(k).getAttribute('aria-pressed')); });
menu.addEventListener('keydown',e=>{ if(e.key==='Escape'){ closeMenu(true); return; } if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); const bs=[...menu.querySelectorAll('button:not([hidden]):not(:disabled)')],i=bs.indexOf(document.activeElement); bs[(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length]?.focus(); } });
document.addEventListener('pointerdown',e=>{ if(!menu.hidden&&!menu.contains(e.target)&&e.target!==map) closeMenu(); if(!$('tuning').hidden&&!$('tuning').contains(e.target)&&!$('tuneBtn').contains(e.target)) setTune(false); });
map.addEventListener('contextmenu',e=>{ e.preventDefault(); if(drag?.far) return; const r=map.getBoundingClientRect(),key=!e.clientX&&!e.clientY||e.button!==2; const k=key?'':partAt(e); if(k!=='view') openMenu(key?r.left+20:e.clientX,key?r.top+20:e.clientY,onNeedle(k)); });
map.ondblclick=e=>{ const k=partAt(e); if(k!=='view') openMenu(e.clientX,e.clientY,onNeedle(k)); };
$('bigger').onclick=()=>{ const b=document.body.classList.toggle('bigmap'); $('bigger').setAttribute('aria-pressed',b); };
const op=e=>{const r=ov.getBoundingClientRect();return[(e.clientX-r.left)*ov.width/r.width,(e.clientY-r.top)*ov.height/r.height]};
const gate=q=>{const[u,v]=sim.toUV(...q);sim.m.mline=clamp(u,.02,.98);sim.m.gateD=clamp(v,.05,.98)};
ov.onpointerdown=e=>{ if(!ready) return; ov.setPointerCapture(e.pointerId); const q=op(e),d=ov.width/ov.clientWidth; if(quiz){ if(quiz.find&&!quiz.pick){ const[u,v]=sim.toUV(...q); if(u>0&&u<1&&v>0&&v<1){ let n=''; for(const[a,b]of[[0,0],[.012,0],[-.012,0],[0,.008],[0,-.008]]){ const id=sim.eng.probe(u+a,v+b).id,w=PLAIN.has(id)?'':nameOf(id); if(!n||w===quiz.name) n=w||n; } mark(n); } } return; }
  if(!sim.m.frozen){ const start=sim.toPx(.5,0)[1],f=start+sim.depth*sim.m.focusFrac*sim.ppc,linR=sim.probeType==='linear'&&!sim.m.dual&&sim.m.mode==='b'?Math.min(ov.width-4*d,sim.toPx(1,0)[0]+34*d):ov.width-4*d; if(Math.abs(q[0]-linR)<24*d&&Math.abs(q[1]-f)<18*d){ drag={k2:'focus'}; return; } }
  if(sim.measure){drag={k2:'cal'};sim.cal=[...q,...q]} else if(sim.m.mode!=='b'&&q[1]<ov.height*.58){drag={k2:'gate'};gate(q)} else if(sim.m.color&&!sim.m.frozen){ const[u,v]=sim.toUV(...q),[a,t,r,bt]=sim.box; if(u>a&&u<r&&v>t&&v<bt) drag={k2:'box',du:u-(a+r)/2,dv:v-(t+bt)/2,w:r-a,h:bt-t}; } hover=q; };
ov.onpointermove=e=>{ const q=op(e),d=ov.width/ov.clientWidth; hover=q;
  if(!drag){ const start=sim.toPx(.5,0)[1],f=start+sim.depth*(sim.m.focusFrac??.5)*sim.ppc,linR=sim.probeType==='linear'&&!sim.m.dual?Math.min(ov.width-12*d,sim.toPx(1,0)[0]+26*d):ov.width-12*d;
    if(!sim.m.frozen&&Math.abs(q[0]-linR)<22*d&&Math.abs(q[1]-f)<16*d) ov.style.cursor='ns-resize';
    else if(sim.measure) ov.style.cursor='crosshair';
    else if(sim.m.mode!=='b'&&q[1]<ov.height*.58) ov.style.cursor='ew-resize';
    else if(sim.m.color&&!sim.m.frozen){ const[u,v]=sim.toUV(...q),[a,t,r,bt]=sim.box; ov.style.cursor=u>a&&u<r&&v>t&&v<bt?'move':'default'; }
    else ov.style.cursor='default'; }
  if(drag?.k2==='cal'){sim.cal[2]=q[0];sim.cal[3]=q[1]} else if(drag?.k2==='gate') gate(q); else if(drag?.k2==='focus'){ const start=sim.toPx(.5,0)[1]; sim.m.focusFrac=clamp((q[1]-start)/(sim.depth*sim.ppc),.15,.9); refresh(); } else if(drag?.k2==='box'){ const[u,v]=sim.toUV(...q),cx=clamp(u-drag.du,drag.w/2+.02,.98-drag.w/2),cy=clamp(v-drag.dv,drag.h/2+.04,.96-drag.h/2); sim.box=[cx-drag.w/2,cy-drag.h/2,cx+drag.w/2,cy+drag.h/2]; } };
ov.onpointerup=()=>{ if(drag?.k2==='cal'&&sim.cal){ const[a,y,q,z]=sim.cal; if(Math.hypot(q-a,z-y)>6){ const strip=sim.m.mode==='m'&&y>ov.height*.6,L=strip?Math.abs(z-y)/sim.vm[3]*sim.depth:sim.calCm();
    if(strip&&sim.key==='heart'){ sim.ivcCalc=[...(sim.ivcCalc||[]).slice(-1),L]; }
    else if(sim.m.mode==='b'){ sim.cals=[...(sim.cals||[]).slice(-2),{pts:[...sim.cal],L}]; }
    refresh(); } } drag=null; };
ov.onpointercancel=()=>{drag=null;hover=null};
ov.onpointerleave=e=>{if(e.pointerType!=='touch'||!sim.m.tint) hover=null};

/* ---------- overlay ---------- */
// Read the actual tissue buffer once per frozen frame. Keep callouts in the side margins.
function labelFrame(c,W,H,d,F){
  if(labelFrame.frame!==sim.eng.f){
    labelFrame.frame=sim.eng.f;
    const wanted=new Set([...POOL[sim.key],...sim.vs.map(v=>v.name),'Nerve','Aortic valve','Tricuspid valve','Inferior vena cava','Pericardial effusion','Thrombus','Renal sinus','Papillary muscle','Pleural effusion']);
    labelFrame.items=visible(2).filter(q=>wanted.has(q.name)||/ rib$/.test(q.name))
      .sort((a,b)=>b.c-a.c);
    ov.setAttribute('aria-label','Frozen ultrasound image. '+labelFrame.items.map(q=>q.name).join(', '));
  }
  c.save();
  const small=W<510*d,rows=[],gap=26*d;
  F(small?12:14); c.textBaseline='middle';
  for(const q of labelFrame.items){
    const [x,y]=sim.toPx(q.u,q.v*sim.depth),right=x>W/2;
    const width=Math.min(c.measureText(q.name).width+12*d,W*.39),left=right?W-width-32*d:8*d;
    const end=right?left:left+width;
    let y0;
    for(const offset of [0,-1,1,-2,2,-3,3]){
      const test=y+offset*gap;
      if(test<49*d||test>H-42*d||rows.some(r=>r.right===right&&Math.abs(test-r.y)<gap)) continue;
      if(!offset&&(right?end-x:x-end)<12*d) continue;
      y0=test; break;
    }
    if(y0==null) continue;
    rows.push({y:y0,right});
    const edge=clamp(x,left+5*d,left+width-5*d);
    const dotCol=/artery|aorta|left/i.test(q.name)?'#ff5b4d':/vein|vena|right/i.test(q.name)?'#4596ff':/fluid|effusion|bladder|cyst/i.test(q.name)?'#32efe0':/nerve|valve|pleura|diaphragm|tendon/i.test(q.name)?'#ffd24d':'#a8e6d5';
    c.beginPath(); c.moveTo(x,y); c.lineTo(edge,y0);
    c.lineWidth=3*d; c.strokeStyle='#000b'; c.stroke();
    c.lineWidth=1.1*d; c.strokeStyle='rgba(215,239,248,0.85)'; c.stroke();
    c.fillStyle=dotCol; c.beginPath(); c.arc(x,y,3*d,0,7); c.fill();
    c.fillStyle='rgba(7,17,22,0.92)'; c.beginPath(); c.roundRect(left,y0-11.5*d,width,23*d,5*d); c.fill();
    c.strokeStyle='rgba(148,206,232,0.34)'; c.lineWidth=1*d; c.stroke();
    c.textAlign='center'; c.fillStyle='#f3faff'; c.fillText(q.name,left+width/2,y0,width-10*d);
    if(rows.length===(small?4:6)) break;
  }
  c.restore();
}

function overlay(){ const c=ov.getContext('2d'),W=ov.width,H=ov.height,d=W/ov.clientWidth,m=sim.m,b=sim.basis; c.clearRect(0,0,W,H);
  const dual=!!m.dual&&m.mode==='b',xOff=dual?Math.floor(W/2):0;
  if(dual){ const dw=xOff,src=m.dual.cv,topY=sim.top,availH=sim.vp[3],availW=dw-28*d,sc=Math.min(availW/src.width,availH/src.height),rw=src.width*sc,rh=src.height*sc;
    c.fillStyle='#000'; c.fillRect(0,0,dw,H); c.drawImage(src,(dw-rw)/2,topY+(availH-rh)/2,rw,rh);
    c.strokeStyle='rgba(148,206,232,0.34)'; c.lineWidth=1.5*d; c.beginPath(); c.moveTo(dw,0); c.lineTo(dw,H); c.stroke(); }
  if(m.frozen&&m.mode==='b'&&!dual&&cine.length>1&&cineIdx>=0&&cineIdx<cine.length-1&&cine[cineIdx]) c.drawImage(cine[cineIdx],0,0,W,H);
  const F=(s,w=600)=>c.font=`${w} ${s*d}px Barlow,sans-serif`,FM=(s,w=500)=>c.font=`${w} ${s*d}px "JetBrains Mono",ui-monospace,monospace`; F(14); c.fillStyle='#d5e4ea'; c.textBaseline='alphabetic';
  // Semi-opaque top telemetry bar guarantees WCAG AA contrast over bright near-field echoes.
  c.fillStyle='rgba(4,10,14,0.72)'; c.fillRect(0,0,W,28*d);
  const probe={linear:'Linear',curved:'Curved',phased:'Phased'}[sim.probeType],heart=sim.key==='heart',compact=(W-xOff)<500*d;
  const preset={basics:'PHANTOM',line:'VASCULAR',dvt:'VASCULAR',views:'CARDIAC',fluid:'CARDIAC',lung:'LUNG',fast:'FAST',rush:'SHOCK',aorta:'AORTA',bladder:'PELVIS'}[mod.kind]||'BEDSIDE';
  const mi=(m.color||m.mode==='pw'?1.0:sim.probeType==='phased'?.9:.7).toFixed(1),tiLbl=sim.key==='heart'||sim.key==='lung'?'TIB':'TIS',ti=(m.mode==='pw'?.6:m.color?.4:.2).toFixed(1);
  const hz=Math.max(12,Math.round((m.color?24:46)*(10/(sim.depth+3.5))));
  if(dual){ c.textAlign='left'; F(12.5,700); c.fillStyle='#7dd3fc'; c.fillText('A · FROZEN',12*d,19.5*d); FM(11.5,500); c.fillStyle='#bdd7e4'; const tag=sim.vs.length?(m.dual.press>.5?'  Pressed':'  Relaxed'):''; c.fillText(cm(m.dual.depth)+tag,92*d,19.5*d,xOff-100*d); }
  c.textAlign='left'; F(13,700); c.fillStyle=m.frozen?'#7dd3fc':'#6ee7b7';
  if(!m.frozen){ c.fillStyle='rgba(110,231,183,0.22)'; c.beginPath(); c.arc(xOff+14*d,15*d,6*d,0,7); c.fill(); c.fillStyle='#6ee7b7'; }
  c.beginPath(); c.arc(xOff+14*d,15*d,3.2*d,0,7); c.fill();
  c.fillText((dual?'B · ':'')+(m.frozen?'FROZEN':'LIVE'),xOff+23*d,19.5*d);
  c.fillStyle='#d8eaf2'; FM(compact?11:12,500);
  const gStr=(m.gain>0?'+':'')+m.gain+'dB';
  const meta=(compact?'':preset+' · ')+probe+' '+sim.freq+'MHz'+(m.steer&&sim.probeType==='linear'?` ${m.steer>0?'+':''}${m.steer}°`:'')+(compact?'  '+gStr:`  ${gStr}  ${hz}Hz  DR ${m.dr}  MI ${mi} ${tiLbl} ${ti}`)+(heart?'  '+Math.round(sim.heart.hr)+'bpm':'');
  c.fillText(meta,xOff+(dual?104:78)*d,19.5*d,W-xOff-(dual?172:154)*d);
  c.textAlign='right'; c.fillStyle='#eef7fb'; FM(compact?12.5:13.5,600); c.fillText(cm(sim.depth),W-12*d,19.5*d);
  // Tighten linear-beam HUD framing so depth ruler and greyscale bar hug the active beam edge
  const linTight=sim.probeType==='linear'&&!dual&&m.mode==='b';
  const rEdge=linTight?Math.min(W-4*d,sim.toPx(1,0)[0]+34*d):W-4*d;
  const lEdge=linTight?Math.max(10*d,sim.toPx(0,0)[0]-20*d):10*d;
  const start=sim.toPx(.5,0)[1],miStep=sim.depth>10?1:sim.depth>3?.5:.1;
  const st=sim.depth>10?5:sim.depth>3?1:.5;
  c.fillStyle='#89a9b9';
  for(let z=0;z<=sim.depth+.01;z+=miStep) c.fillRect(rEdge-4*d,start+z*sim.ppc,4*d,d);
  FM(11.5,500); c.fillStyle='#dceef6'; c.textAlign='right';
  for(let z=st;z<=sim.depth+.01;z+=st){
    const y=start+z*sim.ppc;
    c.fillRect(rEdge-8*d,y,8*d,d); c.fillText(+z.toFixed(1),rEdge-11*d,Math.min(y+4*d,H-25*d)); // stay above the side labels
  }
  const f=start+sim.depth*(m.focusFrac??.5)*sim.ppc;
  c.fillStyle='#ff8447'; c.beginPath(); c.moveTo(rEdge-9*d,f); c.lineTo(rEdge,f-5*d); c.lineTo(rEdge,f+5*d); c.fill();
  // Predicted short-axis needle intersection depth marker on depth ruler (study mode)
  if(mod.kind==='line'&&mod.plane==='out'&&!exam&&!postCheck&&!sim.wire&&sim.needle&&sim.needle.len<.05&&m.mode==='b'){
    const predZ=nset.stand*Math.tan(nset.ang*RAD);
    if(predZ>0&&predZ<sim.depth){ const py=start+predZ*sim.ppc,zl=Math.round(predZ/st)*st,x0=zl>0&&zl<=sim.depth+.01&&Math.abs(zl-predZ)*sim.ppc<8*d?6:15; /* shorter beside a depth number, so the number stays readable */ c.save(); c.strokeStyle='#38bdf8'; c.lineWidth=1.8*d; c.beginPath(); c.moveTo(rEdge-(x0-1)*d,py); c.lineTo(rEdge-(x0>6?2:0)*d,py); c.stroke(); c.fillStyle='#38bdf8'; c.beginPath(); c.arc(rEdge-x0*d,py,2.8*d,0,7); c.fill(); c.restore(); }
  }
  // Translucent vertical TGC depth curve beside depth scale whenever TGC is non-zero
  if(m.tgc&&m.tgc.some(v=>v!==0)&&m.mode==='b'){
    const tx=rEdge-28*d; c.save(); c.strokeStyle='rgba(94,234,212,0.72)'; c.lineWidth=1.8*d; c.beginPath();
    m.tgc.forEach((v,i)=>{ const y=start+(i+.5)/6*sim.depth*sim.ppc,x=tx+(v/12)*10*d; i?c.lineTo(x,y):c.moveTo(x,y); });
    c.stroke(); c.strokeStyle='rgba(148,206,232,0.22)'; c.lineWidth=1*d; c.setLineDash([2*d,3*d]); c.beginPath(); c.moveTo(tx,start); c.lineTo(tx,start+sim.depth*sim.ppc); c.stroke(); c.setLineDash([]); c.restore();
  }
  if(!m.color&&m.mode==='b'&&!(m.tint&&m.frozen)&&!dual){
    const gy=sim.top+28*d,gh=Math.min(96*d,sim.vp[3]*.38),q=c.createLinearGradient(0,gy,0,gy+gh);
    q.addColorStop(0,'#fff'); q.addColorStop(1,'#000'); c.fillStyle=q; c.fillRect(lEdge,gy,6*d,gh);
    c.strokeStyle='#5a7a8a'; c.lineWidth=.8*d; c.strokeRect(lEdge,gy,6*d,gh);
  }
  const right=sim.sc.marker==='right',e0=sim.toPx(right?1:0,0);
  c.fillStyle='rgba(255,132,71,0.28)'; c.beginPath(); c.arc(e0[0]+(right?14:-14)*d,sim.top+7*d,8*d,0,7); c.fill();
  c.fillStyle='#ff8447'; c.beginPath(); c.arc(e0[0]+(right?14:-14)*d,sim.top+7*d,4.6*d,0,7); c.fill();
  if(heart&&right&&!exam&&!compact&&m.mode==='b'&&!refOn){ F(10.5,600); const lbl='Marker right (cardiac)',lw=c.measureText(lbl).width+10*d,lx=Math.min(W-lw-36*d,e0[0]+28*d); c.fillStyle='rgba(7,17,22,0.86)'; c.beginPath(); c.roundRect(lx,sim.top-1*d,lw,16*d,4*d); c.fill(); c.fillStyle='#ffb48c'; c.textAlign='left'; c.fillText(lbl,lx+5*d,sim.top+10.5*d); }
  F(13); c.fillStyle='#e2f2fa';
  // A frozen frame keeps the orientation and view it was acquired with.
  if(!m.frozen){ overlay.rotation=sim.pose.rot; overlay.view=null; }
  const r=((overlay.rotation%360)+360)%360,E=sim.sc.edges,longAxis=['lung','ruq','luq'].includes(sim.key);
  const angle=(r+(longAxis?90:0))%360,side=angle<40||angle>320?0:Math.abs(angle-180)<40?1:-1,
    turned=sim.sc.ends?Math.abs(angle-270)<40?0:Math.abs(angle-90)<40?1:-1:-1,L=side>=0?[E[side],E[1-side]]:turned>=0?[sim.sc.ends[turned],sim.sc.ends[1-turned]]:null;
  if(m.mode==='b'&&E[0]&&sim.key!=='phantom'&&L){
    const pill=(txt,x,align)=>{ const tw=c.measureText(txt).width+10*d,px=align==='left'?x:x-tw; c.fillStyle='rgba(4,10,14,0.72)'; c.beginPath(); c.roundRect(px,H-23*d,tw,18*d,4*d); c.fill(); c.fillStyle='#e2f2fa'; c.textAlign='left'; c.fillText(txt,px+5*d,H-10*d); };
    pill(L[0],xOff+10*d,'left'); pill(L[1],W-10*d,'right');
  }
  // Compact probe orientation body-marker icon in the lower-left HUD corner (also shown on heart)
  if(m.mode==='b'&&!compact&&!dual&&sim.key!=='phantom'){
    const bx=26*d,by=heart?H-58*d:H-46*d; c.save(); c.translate(bx,by);
    c.fillStyle='rgba(10,22,30,0.82)'; c.strokeStyle='rgba(148,206,232,0.36)'; c.lineWidth=1*d;
    c.beginPath(); c.arc(0,0,15*d,0,7); c.fill(); c.stroke();
    c.strokeStyle='rgba(210,235,246,0.35)'; c.beginPath(); c.moveTo(0,-10*d); c.lineTo(0,10*d); c.moveTo(-10*d,0); c.lineTo(10*d,0); c.stroke();
    c.rotate(-overlay.rotation*RAD);
    c.strokeStyle='#e6f6ff'; c.lineWidth=2.4*d; c.lineCap='round'; c.beginPath(); c.moveTo(-9*d,0); c.lineTo(9*d,0); c.stroke();
    const mk=right?1:-1; c.fillStyle='#ff8447'; c.beginPath(); c.arc(mk*9*d,0,2.8*d,0,7); c.fill();
    c.restore();
  }
  if(heart&&!kase&&!exam&&m.mode==='b'){
    if(!m.frozen) overlay.view=Object.keys(VIEWS).map(k=>[sim.match(k),k]).sort((a,b)=>b[0]-a[0])[0];
    const v=overlay.view;
    if(v?.[0]>.8){ c.textAlign='right'; F(13.5,600); const nm=VIEWS[v[1]].name,nw=Math.min((W-xOff)*.62,c.measureText(nm).width)+12*d; c.fillStyle='rgba(4,12,16,0.8)'; c.beginPath(); c.roundRect(W-10*d-nw,H-24*d,nw,20*d,4*d); c.fill(); c.fillStyle='#6ee7b7'; c.fillText(nm,W-16*d,H-10*d,(W-xOff)*.6); }
  }
  // colour / power doppler box
  if(m.color){ c.strokeStyle=m.power?'rgba(255,196,77,0.85)':'rgba(155,225,255,0.85)'; c.lineWidth=1.2*d; c.beginPath(); const[a,t,q,bt]=sim.box; for(let i=0;i<=12;i++) c.lineTo(...sim.toPx(a+(q-a)*i/12,t*sim.depth)); for(let i=12;i>=0;i--) c.lineTo(...sim.toPx(a+(q-a)*i/12,bt*sim.depth)); c.closePath(); c.stroke();
    const bx=xOff+12*d,g=c.createLinearGradient(0,64*d,0,142*d),db=clamp(m.dopBase||0,-.4,.4),zPos=clamp(.5-db*.5,.12,.88);
    if(m.power){ g.addColorStop(0,'#ffe660');g.addColorStop(.5,'#f05a05');g.addColorStop(1,'#3a0500'); }
    else { g.addColorStop(0,'#ffd63a');g.addColorStop(Math.max(.02,zPos-.05),'#7a0000');g.addColorStop(zPos,'#000');g.addColorStop(Math.min(.98,zPos+.05),'#001288');g.addColorStop(1,'#47e6ff'); }
    c.fillStyle='rgba(4,10,14,0.72)'; c.beginPath(); c.roundRect(bx-4*d,58*d,68*d,92*d,5*d); c.fill();
    c.fillStyle=g; c.fillRect(bx,64*d,8*d,78*d); c.strokeStyle='#5a7a8a'; c.lineWidth=.8*d; c.strokeRect(bx,64*d,8*d,78*d);
    c.fillStyle='#dceef6'; FM(10.5,500); c.textAlign='left';
    if(m.power){ c.fillText('PDI',bx+12*d,74*d); c.fillText('Flow',bx+12*d,141*d); }
    else { const topV=Math.round(m.vmax*(1-db)),botV=Math.round(m.vmax*(1+db)); c.fillText('↑ +'+topV,bx+12*d,74*d); c.fillText('↓ -'+botV,bx+12*d,141*d); } }
  // m-line and gate
  if(m.mode!=='b'){ c.strokeStyle='rgba(170,228,250,0.82)'; c.setLineDash([5*d,6*d]); c.lineWidth=1.3*d; c.beginPath(); c.moveTo(...sim.toPx(m.mline,0)); c.lineTo(...sim.toPx(m.mline,sim.depth)); c.stroke(); c.setLineDash([]); if(m.mode==='pw'){ const z=m.gateD*sim.depth; c.strokeStyle='#ff8447'; c.lineWidth=2.4*d; for(const o of[-.25,.25]){ const q=sim.toPx(m.mline,z+o); c.beginPath(); c.moveTo(q[0]-11*d,q[1]); c.lineTo(q[0]+11*d,q[1]); c.stroke(); } spectrum(c,W,H,d,F); } }
  if(sim.key==='heart'){
    if(m.mode==='b'){
      c.strokeStyle='#6ee7b7'; c.lineWidth=1.5*d; c.beginPath(); const y0=H-14*d,x0=xOff+12*d,w=Math.min(150*d,(W-xOff)*.25); for(let i=0;i<=80;i++){ const ph=((sim.ph.c-(80-i)/80*1.6)%1+2)%1; c.lineTo(x0+w*i/80,y0-sim.ph.ecg(ph)*22*d); } c.stroke(); { const y=y0-sim.ph.ecg(sim.ph.c)*22*d; c.fillStyle='rgba(110,231,183,0.32)'; c.beginPath(); c.arc(x0+w,y,6*d,0,7); c.fill(); c.fillStyle='#d6ffea'; c.beginPath(); c.arc(x0+w,y,2.6*d,0,7); c.fill(); }
    } else if(sim.ecgHist?.length>1){
      /* Time-synced ECG strip aligned directly to the M-mode / PW sweep cursor */
      const y0=H-14*d,E=sim.ecgHist,cur=sim.sweep; c.save(); c.fillStyle='rgba(0,0,0,0.48)'; c.fillRect(0,y0-24*d,W,28*d); c.strokeStyle='#6ee7b7'; c.lineWidth=1.7*d; c.beginPath(); let pen=false;
      for(let i=0;i<E.length;i++){ const s=E[i],gap=(s.x-cur+1)%1; if(gap>0&&gap<.028){ pen=false; continue; } const x=s.x*W,y=y0-s.y*19*d; if(!pen||(i>0&&s.x<E[i-1].x)){ c.moveTo(x,y); pen=true; } else c.lineTo(x,y); } c.stroke(); c.restore();
    }
  }
  if(m.tint&&m.frozen&&m.mode==='b'&&!sim.measure&&!quiz&&!exam&&(!kase||kase.pick)&&(cineIdx<0||cineIdx===cine.length-1)) labelFrame(c,W,H,d,F);
  if(sim.cals?.length&&m.mode==='b'){ const cols=['#38bdf8','#5eead4','#a78bfa'];
    sim.cals.forEach((item,idx)=>{ if(sim.cal&&idx===sim.cals.length-1&&!drag) return; const[a,y,q,z]=item.pts; c.save(); c.strokeStyle=cols[idx%3]; c.globalAlpha=.68; c.lineWidth=1.5*d; c.beginPath(); for(const[u,v]of[[a,y],[q,z]]){c.moveTo(u-4*d,v);c.lineTo(u+4*d,v);c.moveTo(u,v-4*d);c.lineTo(u,v+4*d)} c.stroke(); c.setLineDash([2*d,4*d]); c.beginPath(); c.moveTo(a,y); c.lineTo(q,z); c.stroke(); c.restore(); });
    if(sim.cals.length>=1){ const lines=sim.cals.map((it,i)=>`D${i+1}: ${it.L<1?(it.L*10).toFixed(1)+' mm':it.L.toFixed(2)+' cm'}`);
      if(mod.kind==='bladder'&&sim.cals.length===3){ const vMl=Math.round(.52*sim.cals[0].L*sim.cals[1].L*sim.cals[2].L); lines.push(`Vol ≈ ${vMl} mL`); }
      FM(11.5,600); const bw=Math.max(...lines.map(t=>c.measureText(t).width))+16*d,bh=lines.length*16*d+10*d,bx=xOff+10*d,by=H-(heart?106:82)*d-bh;
      c.save(); c.fillStyle='rgba(6,15,21,0.88)'; c.beginPath(); c.roundRect(bx,Math.max(36*d,by),bw,bh,5*d); c.fill(); c.strokeStyle='rgba(148,206,232,0.34)'; c.lineWidth=1*d; c.stroke();
      c.textAlign='left'; lines.forEach((ln,i)=>{ c.fillStyle=i===3?'#6ee7b7':'#e2f2fa'; c.fillText(ln,bx+8*d,Math.max(36*d,by)+14*d+i*16*d); }); c.restore(); } }
  if(sim.cal){ const[a,y,q,z]=sim.cal; c.strokeStyle='#ff8447'; c.lineWidth=2*d; c.beginPath(); for(const[u,v]of[[a,y],[q,z]]){c.moveTo(u-6*d,v);c.lineTo(u+6*d,v);c.moveTo(u,v-6*d);c.lineTo(u,v+6*d)} c.stroke(); c.setLineDash([2*d,4*d]); c.beginPath(); c.moveTo(a,y); c.lineTo(q,z); c.stroke(); c.setLineDash([]); const strip=m.mode==='m'&&y>H*.6; const L=strip?Math.abs(z-y)/sim.vm[3]*sim.depth:sim.calCm(); const t=L<1?(L*10).toFixed(1)+' mm':L.toFixed(2)+' cm'; FM(14.5,700); c.textAlign='left'; const tw=c.measureText(t).width,tx=clamp(Math.max(a,q)+10*d,4,W-tw-40*d); c.fillStyle='rgba(7,15,20,0.9)'; c.beginPath(); c.roundRect(tx-6*d,z-16*d,tw+12*d,23*d,4*d); c.fill(); c.strokeStyle='rgba(255,132,71,0.55)'; c.lineWidth=1*d; c.stroke(); c.fillStyle='#ffb48c'; c.fillText(t,tx,z); }
  // On-screen live tip-tracking pill on #ov (the tip label is for study mode only; a mistake always shows)
  if(mod.kind==='line'&&!postCheck&&!sim.wire&&sim.needle&&sim.needle.len>=.05&&m.mode==='b'&&!quiz){
    const g=needleGuide(),[pTxt,pCol,pBrd]=g.fault?[g.fault.short,'#ffb3a7','rgba(255,157,143,0.75)']:exam?['']:g.tip.state==='seen'?[g.tip.short,'#6ee7b7','rgba(110,231,183,0.5)']:g.tip.state==='shaft'?[g.tip.short,'#ffb48c','rgba(255,132,71,0.6)']:[g.tip.short,'#ffd27d','rgba(255,210,125,0.5)'];
    if(pTxt){ F(12,600); const tw=c.measureText(pTxt).width+16*d,px=xOff+((W-xOff)-tw)/2,py=H-30*d; c.save(); c.fillStyle='rgba(6,15,21,0.9)'; c.beginPath(); c.roundRect(px,py,tw,22*d,999); c.fill(); c.strokeStyle=pBrd; c.lineWidth=1.1*d; c.stroke(); c.fillStyle=pCol; c.textAlign='center'; c.fillText(pTxt,px+tw/2,py+15*d); c.restore(); }
  }
  if(quiz&&(!quiz.find||quiz.pick)){ const q=sim.toPx(quiz.u,quiz.v*sim.depth),r=13*d; for(const[l,s]of[[5,'#000a'],[2.4,'#ff8447']]){ c.lineWidth=l*d; c.strokeStyle=s; c.beginPath(); c.arc(q[0],q[1],r,0,7); c.stroke(); } }
  if(m.mode==='m'&&sim.key==='heart'&&sim.ivcCalc?.length===2){ const hi=Math.max(...sim.ivcCalc),lo=Math.min(...sim.ivcCalc),ci=hi>.05?Math.round((hi-lo)/hi*100):0,rap=hi<=2.1&&ci>=50?'~3 mmHg':hi>2.1&&ci<50?'~15 mmHg':'~8 mmHg';
    const txt=`IVC ${hi.toFixed(1)}→${lo.toFixed(1)} cm · CI ${ci}% (RAP ${rap})`; FM(12.5,600); const tw=c.measureText(txt).width,bx=W-tw-20*d,by=H*.62+6*d; c.fillStyle='rgba(7,17,22,0.9)'; c.beginPath(); c.roundRect(bx,by,tw+14*d,22*d,5*d); c.fill(); c.strokeStyle='rgba(110,231,183,0.45)'; c.lineWidth=1*d; c.stroke(); c.fillStyle='#6ee7b7'; c.textAlign='left'; c.fillText(txt,bx+7*d,by+15*d); }
  if(hover&&!drag&&!quiz&&!exam&&!(kase&&!kase.pick)&&!sim.measure){ const[u,v]=sim.toUV(...hover); if(u>0&&u<1&&v>0&&v<1&&(m.mode==='b'||hover[1]<H*.58)){ const now=performance.now(); if(hover!==overlay.point||now-hoverT>110){ overlay.point=hover; hoverT=now; hoverName=nameOf(sim.eng.probe(u,v).id); } if(hoverName){ F(14); c.textAlign='left'; const w=Math.min(W-28*d,c.measureText(hoverName).width),x=Math.min(hover[0]+14*d,W-w-14*d),y=Math.max(hover[1]-12*d,20*d); c.fillStyle='rgba(238,246,249,0.96)'; c.beginPath(); c.roundRect(x-8*d,y-17*d,w+16*d,24*d,6*d); c.fill(); c.fillStyle='#08202c'; c.fillText(hoverName,x,y,w); } } }
}
function sampleFlow(dt){ if(sim.key==='heart'&&sim.m.mode!=='b'&&!sim.m.frozen){ sim.ecgHist=sim.ecgHist||[]; sim.ecgHist.push({x:sim.sweep,y:sim.ph.ecg()}); if(sim.ecgHist.length>650) sim.ecgHist.shift(); }
  if(sim.m.mode!=='pw'||sim.m.frozen){ dopAudio.set(0,false); return; } const q=sim.eng.probe(sim.m.mline,sim.m.gateD); const isF=Math.abs(q.v)>.5; dopAudio.set(q.v,isF); sim.spec.push({x:sim.sweep,v:q.v,w:isF?1:0}); if(sim.spec.length>1200) sim.spec.shift();
  if(sim.key!=='heart') return; const c=sim.ph.c,B=sim.beatA; if(B&&c<B.c){ const lone=B.full; if(lone){ sim.vtis=[...(sim.vtis||[]).slice(-1),B.s]; const v=sim.vtis.reduce((a,b)=>a+b)/sim.vtis.length; sim.vti=v>1.5?v:null; } sim.beatA={c,s:0,full:true}; } else if(!B) sim.beatA={c,s:0,full:false}; const A=sim.beatA; A.c=c; if(c>.06&&c<.6&&q.v<0&&(q.id===15||q.id===20)) A.s+=-q.v*dt; }
function spectrum(c,W,H,d,F){ const y0=H*.62,h=H*.38,db=clamp(sim.m.dopBase||0,-.4,.4),span=Math.max(sim.m.vmax*1.75,45),mid=y0+h*(.5-db*.75),k=h*.44/span,topV=span*(1+db*1.5),botV=-span*(1-db*1.5),nyq=topV-botV;
  c.fillStyle='#000'; c.fillRect(0,y0,W,h); c.fillStyle='#fff5'; c.fillRect(0,mid,W,1*d); const S=sim.spec,w=Math.max(2*d,W*.0055); let i0=0; for(let i=S.length-1;i>0;i--) if(S[i].x<S[i-1].x){i0=i;break} const cur=sim.sweep; let j0=0; for(let i=i0-1;i>0;i--) if(S[i].x<S[i-1].x){j0=i;break}
  S.forEach((s,i)=>{ if(i<j0||(i<i0&&s.x<cur+.02)) return; const x=s.x*W,v=s.v; if(!s.w) return; const nx=S[i+1]&&S[i+1].x>s.x?Math.min(W*.05,(S[i+1].x-s.x)*W+1):w; for(let n=0;n<14;n++){ const f=1-Math.abs(((i*7919+n*104729)%997)/997)**2*.45,a=.15+.5*((i*31+n*17)%10)/10; let vf=v*f; if(vf>topV||vf<botV) vf=((vf-botV)%nyq+nyq)%nyq+botV; const py=mid-vf*k; if(py>=y0&&py<=y0+h-2*d){ c.fillStyle=`rgba(235,242,245,${a})`; c.fillRect(x,py,nx,2*d); } } });
  F(12.5,500); c.textAlign='right'; c.fillStyle='#a9bec7'; const stepV=span>110?100:span>60?50:25; for(const v of[stepV,-stepV]){ const py=mid-v*k; if(py>y0+12*d&&py<y0+h-8*d) c.fillText((v>0?'+':'')+v+' cm/s',W-6*d,py+4*d); } if(sim.key==='heart'){ F(W<500*d?14:17,700); c.fillStyle='#ffb48c'; c.textAlign='left'; c.fillText(sim.vti?'VTI '+sim.vti.toFixed(1)+' cm':'Place the gate in the outflow tract',10*d,y0+20*d,W-100*d); } }

/* ---------- frame loop ---------- */
function fit(){ const s=$('stage'),r=Math.min(devicePixelRatio||1,1.6),w=Math.max(2,Math.round(s.clientWidth*r)),h=Math.max(2,Math.round(s.clientHeight*r)); sim.displayScale=w/Math.max(1,s.clientWidth); if(gl.width!==w||gl.height!==h){gl.width=ov.width=w;gl.height=ov.height=h;sim.cal=null} const q=Math.min(devicePixelRatio||1,2),a=Math.round(map.clientWidth*q),b=Math.round(map.clientHeight*q); if(a&&(map.width!==a||map.height!==b)){map.width=a;map.height=b} }
function check(){ const s=mod.steps[step]; if(!s||!s.ok) return; let y=false; try{y=s.ok(sim)}catch(e){console.warn(e)} const n=performance.now(),nowLi=$('lessonBody')?.querySelector('.steps li.now'); if(!y){ hold=0; if(nowLi){ nowLi.style.removeProperty('--hold'); nowLi.classList.remove('locking'); } } else if(!hold){ hold=n; } else { const pct=clamp(Math.round((n-hold)/450*100),0,100); if(nowLi){ nowLi.style.setProperty('--hold',pct+'%'); nowLi.classList.add('locking'); } if(n-hold>450&&(!drag||drag.k==='press')) advance(); } }
let pulled=0;
/* while something is being moved, the 3D view is also redrawn between scan frames on machines that keep up */
function between(now){ if(!ready||!MAP.fast||!MAP.three||!(drag?.k&&drag.far||G)) return; try{ gliding(now); pull(1-Math.exp(-(now-pulled)/28)); pulled=now; sim.basis=basisOf(sim.pose,sim.sc.skin); if(mod.kind==='line'&&sim.needle&&sim.needle.len<.05) placeNeedle(); MAP.paint(map,sim,cutaway,sim.needle); drawGuide(); }catch(e){ console.error(e); } }
function frame(now){ requestAnimationFrame(frame); if(document.hidden) return; if(now-last<27){ between(now); return; } const gap=now-last; last=now;
  try{ if(!sim.eng.prepare(sim.key)) return; if(!ready){ready=true;refresh();$('wait').hidden=true;$('stage').classList.add('ready')}
    gliding(now); pull(1-Math.exp(-(now-pulled)/28)); pulled=now; fit(); if(mod.kind==='line'){ sim.basis=basisOf(sim.pose,sim.sc.skin); if(sim.needle&&sim.needle.len<.05) placeNeedle(); }
    const dt=Math.min(gap/1000,.12); sim.tick(dt); sampleFlow(dt);
    if(!sim.m.frozen&&sim.frames%3===0) captureCine();
    if(cinePlay&&sim.m.frozen&&cine.length>1&&now-cineLast>90){ cineLast=now; cineIdx=(cineIdx+1)%cine.length; syncCine(); }
    overlay(); if(map.width>2) { MAP.paint(map,sim,cutaway,sim.needle); locator(); drawGuide(); } if(snap||copySnap){ const doSave=snap,doCopy=copySnap; snap=copySnap=false; const s=document.createElement('canvas'); s.width=gl.width; s.height=gl.height; const x=s.getContext('2d'); x.drawImage(gl,0,0); x.drawImage(ov,0,0); s.toBlob(b=>{ if(doSave) keep(`ultrasound-${mod.id}.png`,b); if(doCopy){ if(navigator.clipboard?.write&&typeof ClipboardItem!=='undefined') navigator.clipboard.write([new ClipboardItem({'image/png':b})]).then(()=>toast('Image copied to clipboard.'),()=>toast('Copy was blocked. Use Save instead.',1)); else toast('Copy is not supported here. Use Save instead.',1); } },'image/png'); }
    if(sim.frames%5===0&&!postCheck){ check(); updateTour(); if($('vm')){ const t=mod.steps[step]?.view,v=t?sim.match(t):Math.max(...Object.keys(VIEWS).map(k=>sim.match(k))); $('vm').textContent=Math.round(v*100)+'%'; $('vmi').style.width=v*100+'%'; $('vmi').className=v>.8?'good':''; } }
    if(mod.kind==='line'&&!postCheck){ syringe(); updateDntt(); }
    ivl.push(gap); if(ivl.length>24){ const a=ivl.reduce((x,y)=>x+y)/ivl.length; ivl=[]; if(a<45) MAP.fast=true; else if(a>65) MAP.fast=false; if(a>75&&!resized&&!sim.m.frozen){resized=true;sim.eng.size(168,384);P3.low=1} }
  }catch(e){ console.error(e); $('wait').hidden=false; $('wait').textContent='The image could not start. '+e.message; ready=false; last=1e15; } }
function syringe(){ const v=sim.tipIn,e=$('syringe'),n=sim.needle,st=e.querySelector('.syr-txt'); const t=sim.wire?'Wire in place.':!n||n.len<.05?'Needle at the skin.':v?(v.art?'Bright red, pulsing blood in the syringe.':'Dark blood, steady flow in the syringe.'):sim.tent?'Vessel wall tenting under the tip.':'No blood return.'; if(st&&st.textContent!==t) st.textContent=t; const c=sim.wire?'ok':v?(v.target?'ok ':'bad ')+(v.art?'art':'ven'):sim.tent?'tent':''; if(e.className!==c) e.className=c; const fillPct=sim.wire?100:v?Math.max(18,Math.round((P3.fill||.25)*100)):sim.tent?28:0; e.style.setProperty('--fill',fillPct+'%'); const g=needleGuide(); for(const[id,k]of[['back1','back'],['fwd1','fwd'],['out','out'],['wire','wire'],['confirm','confirm']]) $(id).classList.toggle('hot',g.action===k);
  const say=(e,t)=>{ e.hidden=!t; if(e.textContent!==t) e.textContent=t; }; say($('fault'),g.fault?.text||''); say($('tally'),tally(sim.stats));
  const tc=$('tipCoach'),on=!exam&&!sim.wire&&!g.fault&&n&&n.len>=.05; tc.hidden=!on; if(on){ const cls={seen:'ok',shaft:'warn',off:'off'}[g.tip.state]; say(tc,g.tip.text); if(tc.className!==cls) tc.className=cls; if(g.tip.state!==srTipState){ srTipState=g.tip.state; $('srTip').textContent=g.tip.text; } } else srTipState='';
  syncMobDock(); }
Sim.prototype.preFrame=function(){ if(mod.kind==='line') needleState(); };
try{ sim=new Sim(gl);
  const parseParams=()=>{ const [rawId,hq='']=location.hash.slice(1).split('?'),sp=new URLSearchParams(location.search); for(const[k,v]of new URLSearchParams(hq)) sp.set(k,v); return{id:rawId,exam:sp.get('exam')==='1',kase:sp.get('case'),pt:sp.get('pt')}; };
  const start=(d)=>{ const P=parseParams(),id=d?.id||(MODULES.some(m=>m.id===P.id)?P.id:'basics');
    if(P.exam){ exam=true; document.body.classList.add('exam'); }
    load(id,d?.step||0);
    if(P.kase&&CASES[mod.id]?.opts?.[P.kase]) mystery(P.kase);
    else if(P.pt&&mod.kind==='line'&&PATIENTS[P.pt]) seat(build(P.pt));
    requestAnimationFrame(frame); };
  const hot=window.claude?.hot; hot?.snapshot?.(()=>({id:mod.id,step})); hot?.ready?hot.ready(start):start(hot?.data); window.__t={pull,get sim(){return sim},get mod(){return mod},get step(){return step},load,moveNeedle,nset,placeNeedle,refresh,get report(){return report},get guide(){return needleGuide()},get kase(){return kase},get quiz(){return quiz},seat,build,newPatient,kinds,goal,csv,shareUrl,renderRef};
  if(location.protocol.startsWith('http')&&'serviceWorker'in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
}catch(e){ $('wait').textContent=e.message+' Try a current version of Chrome, Edge, Safari or Firefox.'; }
}
