// The needle panel must never call an advance safe, and a mistake must stay on screen until it is corrected.
const BASE=process.env.BASE||'http://localhost:8123',assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
  const open=async(id,o={})=>{ const p=await b.newPage({viewport:{width:1300,height:800},reducedMotion:'reduce',...o}); p.on('pageerror',e=>{throw e}); await p.goto(BASE+'/#'+id,{waitUntil:'domcontentloaded'}); await p.waitForFunction(()=>window.__t&&__t.sim.frames>3,null,{timeout:60000}); return p; };
  const frames=(p,n=3)=>p.evaluate(async n=>{const f=__t.sim.frames+n;while(__t.sim.frames<f)await new Promise(r=>setTimeout(r,20))},n);
  const hot=p=>p.evaluate(()=>['back1','fwd1','out','wire','confirm'].filter(i=>{const e=document.getElementById(i);return e.classList.contains('hot')&&e.offsetParent}));
  const txt=(p,s)=>p.$eval(s,e=>e.innerText);

  const pleura=async()=>{ const p=await open('subclavianshort');
    assert.deepEqual(await hot(p),[],'nothing is highlighted while finding the vein');
    await p.evaluate(()=>{ const T=__t,S=T.sim; S.pose={x:.4,y:-.26,rot:-70,tilt:0,rock:0}; S.basis=basisOf(S.pose,S.sc.skin); T.nset.ang=60; T.moveNeedle(0); T.placeNeedle(); for(let i=0;i<110&&!S.stats.lung;i++) T.moveNeedle(S.needle.len+.05); });
    assert.equal(await p.evaluate(()=>__t.sim.stats.lung),1); await frames(p);
    assert.deepEqual(await hot(p),['out']); assert.match(await txt(p,'#fault'),/pleura/i); assert.doesNotMatch(await txt(p,'#needle'),/safe/i);
    await p.waitForTimeout(6000); // longer than the 5.2 s toast
    assert.equal(await p.isVisible('#fault'),true,'the mistake stays on screen'); await p.screenshot({path:'out/needle-fault.png'});
    await p.evaluate(()=>__t.moveNeedle(0)); await frames(p);
    assert.equal(await p.isVisible('#fault'),false); assert.match(await txt(p,'#tally'),/pleura punctured once/);
    await p.click('#newpt'); await frames(p); assert.equal(await p.isVisible('#tally'),false,'a new patient starts clean'); await p.close(); };

  const beam=async()=>{ const p=await open('ij');
    await p.evaluate(()=>{ const T=__t,S=T.sim; T.load('ij',3); T.moveNeedle(.9); const e=S.basis.e0; S.pose.x-=e[0]*1.7; S.pose.y-=e[1]*1.7; }); await frames(p);
    assert.equal(await p.evaluate(()=>__t.guide.tip.state),'shaft'); assert.deepEqual(await hot(p),[],'no advance while only the shaft is seen'); assert.match(await txt(p,'#tipCoach'),/deeper/);
    // out of the vein by the front wall and in again is not a back wall puncture; twice through the back wall is two
    const post=await p.evaluate(()=>{ const T=__t,S=T.sim,go=f=>{let i=0;while(i++<500&&!f())T.moveNeedle(S.needle.len+.03)},v=()=>vesselDist(S.targetV(),S.needle.tip);
      T.load('ij',3); const t=S.targetV(),c=vesselPoint(t,(S.pose.y-t.a[1])/t.d[1]); S.pose.x=c[0]; S.basis=basisOf(S.pose,S.sc.skin); T.nset.stand=c[2]; T.placeNeedle();
      const r=[],In=()=>S.needle.in[t.i]==='in'; go(In); const deep=S.needle.len; T.moveNeedle(deep-.6); r.push(S.needle.in[t.i]||'out'); go(In); r.push(S.stats.post);
      go(()=>S.stats.post); r.push(S.stats.post,T.sim.needle.faults.map(f=>f.kind)+''); T.moveNeedle(deep+.02); r.push(v()<0,S.needle.faults.length); go(()=>S.stats.post>1); r.push(S.stats.post); return r; });
    assert.deepEqual(post,['out',0,1,'post',true,0,2]);
    // Test mode gives no hints, but still shows the mistake
    await p.click('#exam'); if(!await p.evaluate(()=>document.body.classList.contains('exam'))) await p.click('#exam');
    await p.evaluate(()=>{ __t.load('ij',3); __t.moveNeedle(.5); }); await frames(p); assert.deepEqual(await hot(p),[]); assert.equal(await p.isVisible('#tipCoach'),false);
    await p.evaluate(()=>{ const S=__t.sim; const t=S.targetV(),c=vesselPoint(t,(S.pose.y-t.a[1])/t.d[1]); __t.moveNeedle(0); S.pose.x=c[0]; S.basis=basisOf(S.pose,S.sc.skin); __t.placeNeedle(); let i=0; while(i++<500&&!(S.needle.faults||[]).length) __t.moveNeedle(S.needle.len+.05); }); await frames(p); assert.equal(await p.isVisible('#fault'),true); assert.deepEqual(await hot(p),[]); await p.close(); };

  const nerve=async()=>{ const p=await open('piv');
    const r=await p.evaluate(()=>{ const T=__t,S=T.sim,[x,z]=T.mod.nerves[0],go=n=>{let i=0;while(i++<300&&S.stats.nerve<n)T.moveNeedle(S.needle.len+.03)}; S.pose.x=x; S.pose.rot=0; S.basis=basisOf(S.pose,S.sc.skin); T.nset.ang=60; T.placeNeedle();
      go(1); const a=S.needle.len,f=S.needle.faults.some(f=>f.kind==='nerve'); T.moveNeedle(a-.4); const g=S.needle.faults.some(f=>f.kind==='nerve'); go(2); return [f,g,S.stats.nerve]; });
    assert.deepEqual(r,[true,false,2],'the same nerve is reported again after pulling back'); await p.close(); };

  const phone=async()=>{ const p=await open('ij',{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    assert.equal(await p.locator('#mobDock .hot').count(),0);
    await p.evaluate(()=>{ const S=__t.sim; const t=S.targetV(),c=vesselPoint(t,(S.pose.y-t.a[1])/t.d[1]); __t.moveNeedle(0); S.pose.x=c[0]; S.basis=basisOf(S.pose,S.sc.skin); __t.placeNeedle(); let i=0; while(i++<500&&!(S.needle.faults||[]).length) __t.moveNeedle(S.needle.len+.05); }); await frames(p);
    assert.equal(await p.locator('#mobDock .hot').count(),1); await p.screenshot({path:'out/needle-fault-390.png'}); assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390); await p.close(); };

  await Promise.all([pleura(),beam(),nerve(),phone()]); console.log('needle safety ok');
}finally{ await b.close(); } })().catch(e=>{console.error(e);process.exitCode=1});
