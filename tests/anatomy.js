// The neck, groin, collarbone, forearm, aorta and female pelvis: main structures in their mapped places, and the picture and the needle logic using the same shapes.
// The numbers come from docs/anatomy-audit.md.
const BASE=process.env.BASE||'http://localhost:8123',assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{ const p=await b.newPage({viewport:{width:760,height:700}}); p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto(BASE+'/t.html');
  await p.evaluate(()=>{ window.sim=new Sim(c); window.ready=async k=>{ while(!sim.eng.prepare(k)) await new Promise(r=>setTimeout(r,20)); sim.load(k); };
    window.sized=v=>({...v,rx:v.r[0],rz:v.r[1]}); window.T=(k,n)=>sized(SCENES[k].vessels.find(v=>v.name===n)); window.at=(k,...q)=>structureAt(k,q)?.[0]||''; window.column=(k,x,y)=>{ const A=ANAT[k],r=[]; for(let z=.02;z<A.o[2]+A.n[2]*A.g;z+=.05) r.push([z,at(k,x,y,z)]); return r; }; });
  const ok=(name,v)=>{ console.log(name,JSON.stringify(v)); return v; };

  await p.evaluate(()=>ready('femoral'));
  const fem=ok('groin',await p.evaluate(()=>{ const L=LIGAMENT,A=T('femoral','Common femoral artery'),x=vesselPoint(A,0)[0],cross=vesselPoint(L,(x-L.a[0])/L.d[0])[1],split=vesselPoint(A,A.t[1])[1];
    const nerve=[-2,-1,0,1,2].map(y=>{ const q=vesselPoint(NERVES.femoral[0],y); return column('femoral',q[0],y).find(r=>r[0]>q[2]&&r[1]&&!/connective/i.test(r[1]))?.[1]; }); return{cross,below:cross-split,nerve,names:ANAT.femoral.names.map(n=>n[0]).filter(n=>/calcaneal/i.test(n))}; }));
  assert.ok(Math.abs(fem.cross-1)<.3,'the inguinal ligament crosses the artery at its mapped level'); assert.ok(fem.below>2&&fem.below<4,'the artery divides about 3 cm below the ligament');
  assert.ok(fem.nerve.every(n=>/psoas|iliacus/i.test(n)),'iliopsoas lies under the femoral nerve'); assert.deepEqual(fem.names,[]);

  await p.evaluate(()=>ready('subclav'));
  const sub=ok('collarbone',await p.evaluate(()=>{ const V=T('subclav','Axillary-subclavian vein'),C=T('subclav','Cephalic vein'),over=[],deep=[]; for(const t of [-2,-1,0,1,2]){ const q=vesselPoint(V,t),col=column('subclav',q[0],q[1]); over.push(col.some(r=>r[0]<q[2]&&/pectoralis major/i.test(r[1]))); deep.push(col.some(r=>r[0]>q[2]&&/pectoralis/i.test(r[1]))); } return{over,deep,join:vesselDist(V,vesselPoint(C,C.t[1]))}; }));
  assert.ok(sub.over.every(Boolean)&&!sub.deep.some(Boolean),'the vein lies behind the pectoral muscles'); assert.ok(sub.join<.05,'the cephalic vein meets the axillary vein');

  await p.evaluate(()=>ready('piv'));
  const piv=ok('forearm',await p.evaluate(()=>{ const names=[...SCENES.piv.vessels.map(v=>v.name),...ANAT.piv.names.map(n=>n[0])],between=[-3,-1,1,3].map(y=>{ const M=NERVES.piv[0],q=vesselPoint(M,(y-M.a[1])/M.d[1]),near=(d)=>{ for(let e=.1;e<.5;e+=.05){ const n=at('piv',q[0],y,q[2]+d*e); if(/digitorum/.test(n)) return n.split(' ').pop(); } }; return near(-1)+'/'+near(1); }); return{bones:['Radius','Ulna'].map(n=>names.some(m=>m.toLowerCase()===n.toLowerCase())),brachial:names.filter(n=>/^brachial (artery|vein)/i.test(n)),apart:Math.abs(T('piv','Cephalic vein').a[0]-T('piv','Basilic vein').a[0]),between}; }));
  assert.deepEqual(piv.bones,[true,true]); assert.deepEqual(piv.brachial,[],'the brachial vessels end above this level'); assert.ok(piv.apart>5,'cephalic and basilic veins are on opposite sides'); assert.ok(piv.between.every(s=>s==='superficialis/profundus'),'the median nerve runs between the finger flexors');

  await p.evaluate(()=>ready('aorta'));
  const ao=ok('aorta',await p.evaluate(()=>Object.entries(AORTAS).map(([k,a])=>{ const V=aortaTubes(a).map(sized),A=V[0],W=.09,wide=Math.max(...Array.from({length:60},(_,i)=>{ const t=-3+i*.12,s=vesselSurface(A,t,0),q=vesselSurface(A,t,Math.PI); return Math.hypot(...V3.sub(s,q))+2*W; })),bone=Array.from({length:40},(_,i)=>vesselSurface(A,-4+i*.2,Math.PI/2)).filter(q=>/vertebra$/.test(at('aorta',...q))).length;
    return{k,wide:+wide.toFixed(2),want:a.r*2,bone,end:+vesselPoint(A,A.t[1])[1].toFixed(1),iliac:[3,4].every(i=>vesselDist(A,vesselPoint(V[i],V[i].t[0]+1))<.1||vesselDist(A,vesselPoint(V[i],V[i].t[0]))<.1),sma:[V[2].t[0],0].map(t=>+vesselDist(A,vesselPoint(V[2],t)).toFixed(2))}; })));
  for(const a of ao){ assert.ok(Math.abs(a.wide-a.want)<.12,`${a.k}: drawn ${a.wide} cm, named ${a.want} cm`); assert.equal(a.bone,0,a.k+': the aorta is not inside the spine'); assert.ok(Math.abs(a.end+4)<.6,'the aorta divides at the level of the navel'); assert.ok(a.iliac,'both iliac arteries leave the aorta'); assert.ok(a.sma[0]<0&&(a.sma[1]>.5||a.want>2),'the mesenteric artery leaves the aorta and runs away from it'); }

  await p.evaluate(()=>ready('ij'));
  const neck=ok('neck',await p.evaluate(()=>{ const V=T('ij','Internal jugular vein'),A=T('ij','Common carotid artery'),y=[-3,-2,-1,0,1,2],hit=(v,re)=>y.flatMap(t=>Array.from({length:24},(_,i)=>vesselSurface(v,(t-v.a[1])/v.d[1],i*Math.PI/12))).filter(q=>re.test(at('ij',...q))).length;
    const front=y.slice(1).map(t=>{ const q=vesselPoint(V,(t-V.a[1])/V.d[1]),c=column('ij',q[0],t).filter(r=>r[1]==='Sternocleidomastoid').map(r=>r[0]); return c.length&&Math.max(...c)<q[2]-V.rz; });
    const roots=NERVES.ij.slice(0,3).flatMap(n=>[-3,-2,-1].map(t=>{ const q=vesselPoint(n,(t-n.a[1])/n.d[1]),side=d=>{ for(let e=.1;e<.9;e+=.05){ const m=at('ij',q[0]+d*e,t,q[2]); if(/^Scalenus/.test(m)) return m.split(' ')[1]; } }; return side(-1)+'/'+side(1); }));
    const g=NERVES.ij[3],vagus=[-2,0,2].map(t=>{ const q=vesselPoint(g,t); return[vesselDist(V,q),vesselDist(A,q)].map(d=>+d.toFixed(2)); }); return{muscle:hit(V,/mastoid|hyoid|Sternothy|Scalenus/)+hit(A,/mastoid|hyoid|Sternothy|Scalenus/),front,roots,top:+(NERVES.ij[0].a[2]).toFixed(1),vagus}; }));
  assert.equal(neck.muscle,0,'no muscle touches the jugular vein or the carotid'); assert.ok(neck.front.every(Boolean),'sternocleidomastoid lies in front of the vein'); assert.ok(neck.roots.filter(r=>r==='anterior/medius').length>=8,'the nerve roots lie between the anterior and middle scalenes'); assert.ok(neck.vagus.flat().every(d=>d>0&&d<.35),'the vagus lies between the artery and the vein');

  await p.evaluate(()=>ready('pelvis'));
  for(const [ml,tr] of [[0,'pelvic'],[90,'neg'],[270,'neg'],[620,'neg']]){ const r=await p.evaluate(async([ml,tr])=>{ sim.female=true; sim.bladder=ml?{ml}:null; sim.trauma=TRAUMA[tr]; Object.assign(sim.pose,{x:0,y:ml>500?2:1,rot:-90,tilt:0,rock:0}); sim.depth=18; sim.press=0; for(let i=0;i<4;i++) sim.tick(.0001);
      const W=sim.eng.W,H=sim.eng.H,o=sim.eng.ids(),w=sim.ph.womb,b=bladderShape(ml||230),by={},bad={in:0,out:0}; for(let y=2;y<H;y+=4)for(let x=2;x<W;x+=4){ const id=Math.round(o[(y*W+x)*4+1]),q=sim.world((x+.5)/W,(y+.5)/H*sim.depth),n=id>=100?ANAT.pelvis.names[id-100]?.[0]:NAMES[id],d=wombDist(w,q); by[n]=(by[n]||0)+1; if(/Uterus|Cervix/.test(n)&&d>.3) bad.out++; if(d<-.3&&!/Uterus|Cervix|vertebra|Sacrum|disc|surface/i.test(n)&&n) bad.in++; }
      let bone=0,wet=0,all=0,L=0; const mid=[]; for(let x=-2;x<2.1;x+=.4)for(let y=-7;y<12;y+=.4)for(let z=2;z<17;z+=.4){ const q=[x,y,z]; if(wombDist(w,q)>0) continue; all++; if(structureAt('pelvis',q)?.[1]===4) bone++; if(q.reduce((a,v,i)=>a+((v-b.c[i])/b.r[i])**2,0)<1) wet++; if(Math.abs(x)<.1) mid.push(q); } for(const u of mid)for(const v of mid) L=Math.max(L,Math.hypot(u[1]-v[1],u[2]-v[2]));
      return{uterus:by.Uterus||0,cervix:by.Cervix||0,bladder:by.Bladder||0,fluid:by['Free fluid']||0,male:(by.Prostate||0)+(by['Seminal vesicle']||0),bad,bone:bone/all,wet,L:+L.toFixed(1)}; },[ml,tr]); ok('female pelvis '+(ml||'FAST'),r);
    assert.ok(r.uterus>60&&r.cervix>30&&r.bladder>300,'bladder, uterus and cervix are in view'); assert.equal(r.male,0,'no prostate in the female pelvis'); assert.deepEqual(r.bad,{in:0,out:0},'the image and the Cutaway use the same uterus'); assert.ok(r.bone<.03,'the uterus is clear of bone'); assert.equal(r.wet,0,'the uterus is outside the bladder'); assert.ok(r.L>6.3&&r.L<7.6,'the uterus has its published length'); if(!ml) assert.ok(r.fluid>20,'fluid collects behind the uterus'); }
  await p.evaluate(()=>{ sim.female=false; sim.bladder=null; sim.trauma=TRAUMA.neg; });

  // every vessel in the picture is where the needle logic says it is
  const jobs=[['ij',{x:.4,y:-1}],['ij',{x:.4,y:1,rot:-80}],['femoral',{x:-.3,y:-.6}],['femoral',{x:-.3,y:1.5}],['subclav',{x:.4,y:-.3,rot:-72}],['subclav',{x:-.6,y:-.6,rot:19}],['piv',{x:-3,y:.2}],['piv',{x:3,y:.2}],['aorta',{x:0,y:-2.5},'normal'],['aorta',{x:0,y:-2.5},'large'],['aorta',{x:.65,y:-.5,rot:-90},'aaa'],['aorta',{x:0,y:-5.5},'normal']];
  for(const [k,pose,pt] of jobs){ const r=await p.evaluate(async([k,pose,pt])=>{ await ready(k); Object.assign(sim.pose,{rot:0,tilt:0,rock:0},pose); sim.press=k==='aorta'?.65:0; if(pt) sim.aorta=AORTAS[pt]; sim.ph.c=sim.ph.r=0; for(let i=0;i<4;i++) sim.tick(.0001); const o=sim.eng.ids(),W=sim.eng.W,H=sim.eng.H,by={}; for(let y=2;y<H;y+=4)for(let x=2;x<W;x+=4){ const id=Math.round(o[(y*W+x)*4+1]),v=sim.vs[id-60]; if(!v) continue; const e=by[v.name]??={n:0,out:0}; e.n++; e.out=Math.max(e.out,vesselDist(v,sim.world((x+.5)/W,(y+.5)/H*sim.depth))); } return by; },[k,pose,pt]);
    const far=Object.entries(r).filter(([,e])=>e.out>.3); console.log(k,pt||'',Object.entries(r).map(([n,e])=>`${n} ${e.n} ${e.out.toFixed(2)}`).join(', ')); assert.ok(Object.keys(r).length,'no vessel in '+k); assert.deepEqual(far,[],'picture and needle logic differ in '+k); }
  console.log('anatomy ok');
}finally{ await b.close(); } })().catch(e=>{ console.log('FAIL',e.message); process.exit(1); });
