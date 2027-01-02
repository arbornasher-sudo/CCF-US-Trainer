// Completes the DVT, bladder, aorta and shock lessons with the real buttons, lists and calipers. Only the probe position, depth and pressure are set directly.
// Usage: node new-lessons.js dvt|bladder|aorta|rush
const BASE=process.env.BASE||'http://localhost:8123',assert=require('node:assert/strict'); require('fs').mkdirSync('out',{recursive:true});
const {chromium}=require('playwright'),which=process.argv[2];
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
  const p=await b.newPage({viewport:{width:1300,height:800}}); p.on('pageerror',e=>{throw e});
  await p.goto(BASE+'/#'+which,{waitUntil:'domcontentloaded'}); await p.waitForFunction(()=>window.__t&&__t.sim.frames>3,null,{timeout:60000});
  const step=()=>p.evaluate(()=>__t.step),n=await p.evaluate(()=>__t.mod.steps.length);
  const settled=()=>p.waitForFunction(()=>__t.sim.frames>1&&document.getElementById('wait').hidden,null,{timeout:60000});
  // do one step. The lesson must be at step i before it, and move on because of it
  const does=async(i,what,act)=>{ assert.equal(await step(),i,'before: '+what); await act(); await p.waitForFunction(k=>__t.step>k,i,{timeout:45000}).catch(()=>{throw Error(`step ${i+1} did not finish: ${what}`)}); await p.screenshot({path:`out/n_${which}_${i+1}.png`}); console.log(which,'step',i+1,what); };
  const pose=(v,o={})=>p.evaluate(([v,o])=>{ const S=__t.sim; if(v) Object.assign(S.pose,v); Object.assign(S,o); S.eng.fresh=true; },[v,o]);
  const press=v=>pose(null,{press:v});
  const patient=async k=>{ await p.selectOption('#pat',k); await settled(); };
  // drag calipers over the widest part of a structure as it is drawn: across (w) or down (d) the screen. Returns the length in cm
  const measure=async(re,way)=>{ if(await p.getAttribute('#measure','aria-pressed')!=='true') await p.click('#measure'); await p.waitForTimeout(500);
    const q=await p.evaluate(([re,way])=>{ const S=__t.sim,o=S.eng.ids(),W=S.eng.W,H=S.eng.H,r=new RegExp(re),line=new Map(); for(let y=1;y<H;y+=3)for(let x=1;x<W;x+=3){ if(!r.test(nameOf(Math.round(o[(y*W+x)*4+1]))||'')) continue; const [a,c]=S.toPx((x+.5)/W,(y+.5)/H*S.depth),k=Math.round((way==='w'?c:a)/6),v=way==='w'?a:c,l=line.get(k)||[1e9,-1e9]; line.set(k,[Math.min(l[0],v),Math.max(l[1],v)]); }
      const top=[...line].sort((a,b)=>(b[1][1]-b[1][0])-(a[1][1]-a[1][0]))[0]; if(!top) return null; const [k,[lo,hi]]=top,e=document.getElementById('ov'),R=e.getBoundingClientRect(),s=R.width/e.width,P=v=>way==='w'?[R.x+v*s,R.y+k*6*s]:[R.x+k*6*s,R.y+v*s]; return [P(lo),P(hi)]; },[re,way]);
    assert.ok(q,'nothing to measure: '+re); await p.mouse.move(...q[0]); await p.mouse.down(); await p.mouse.move((q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2); await p.mouse.move(...q[1]); await p.mouse.up(); const cm=await p.evaluate(()=>__t.sim.calCm()); console.log(which,'measured',way,cm.toFixed(2),'cm'); return cm; };
  const mystery=async()=>{ await p.click('#mystery'); await settled(); await p.click(`[data-case="${await p.evaluate(()=>__t.kase.k)}"]`); };

  if(which==='dvt'){
    const groin=()=>p.evaluate(()=>{Object.assign(__t.sim.pose,__t.goal())});
    await does(0,'common femoral vein centred',groin);
    await does(1,'vein pressed flat',()=>press(.8));
    await press(0);
    await does(2,'femoral vein pressed below the split',async()=>{ await p.click('[data-dvt="-2.2"]'); await p.waitForTimeout(1200); assert.equal(await step(),2,'not before it is pressed'); await press(.8); });
    await press(0);
    await does(3,'clot does not flatten',async()=>{ await patient('cfv'); await groin(); await p.waitForTimeout(400); assert.equal(await step(),3,'not before it is pressed'); await press(.8); });
  } else if(which==='bladder'){
    const view=k=>p.evaluate(k=>{const v=FVIEWS[k];Object.assign(__t.sim.pose,v.pose);__t.sim.depth=v.depth;__t.sim.eng.fresh=true},k);
    await does(0,'bladder across',()=>view('pelt'));
    await does(1,'width logged',async()=>{ await measure('^Bladder$','w'); await p.click('[data-blog=w]'); }); await measure('^Bladder$','d'); await p.click('[data-blog=d]');
    await does(2,'length logged lengthwise',async()=>{ await view('pell'); await p.waitForTimeout(400); await measure('^Bladder$','w'); await p.click('[data-blog=l]'); });
    const [said,want]=await p.evaluate(()=>{const c=__t.sim.bCalc;return[document.querySelector('.bvol').textContent,Math.round(.52*c.w*c.d*c.l)]}); assert.equal(+said.match(/\d+/)[0],want);
    await does(3,'uterus behind the bladder',()=>p.click('#femalePelvis'));
    // every patient measures what the name says, in the views the lesson suggests, with the uterus still in the lengthwise view
    for(const k of ['low','mod','full']){ await patient(k); const go=async v=>{ await p.evaluate(v=>{const S=__t.sim;Object.assign(S.pose,bladderView(v,S.bladder.ml));S.depth=FVIEWS[v].depth;S.eng.fresh=true},v); await p.waitForTimeout(400); };
      await go('pelt'); const w=await measure('^Bladder$','w'),d=await measure('^Bladder$','d'); await p.screenshot({path:`out/bladder_${k}_across.png`}); await go('pell'); const l=await measure('^Bladder$','w'); await p.screenshot({path:`out/bladder_${k}_long.png`});
      const r=await p.evaluate(()=>{ const S=__t.sim,A=ANAT.pelvis,[nx,ny,nz]=A.n,g=A.g,q=bladderShape(S.bladder.ml); let n=0,bad=0; for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){ const t=[i,j,k].map((v,a)=>A.o[a]+(v+.5)*g); if(Math.hypot(...t.map((v,a)=>(v-q.c[a])/q.r[a]))>1) continue; n++; if([1,2,4,11].includes(A.names[A.L[(k*ny+j)*nx+i]][1])) bad++; } return {ml:S.bladder.ml,name:S.bladder.name,uterus:S.sees(/^Uterus$/,60),bad:bad/n}; }), v=.52*w*d*l;
      console.log(which,r.name,'measures',Math.round(v),'mL'); assert.ok(r.name.includes(`~${r.ml} mL`),r.name); assert.ok(Math.abs(v/r.ml-1)<.1,`${r.name} measures ${Math.round(v)} mL`); assert.ok(r.uterus,r.name+': uterus in view'); assert.ok(r.bad<.03,`${r.name}: ${Math.round(r.bad*100)}% lies in bone or muscle`); }
  } else if(which==='aorta'){
    const view=k=>p.evaluate(k=>{const v=AVIEWS[k];Object.assign(__t.sim.pose,v.pose);__t.sim.depth=v.depth;__t.sim.eng.fresh=true},k),wall='^Abdominal aorta|^Thrombus|^Aort';
    await view('trans'); await p.waitForTimeout(500); assert.equal(await step(),0,'bowel gas hides the aorta until the probe is pressed');
    await does(0,'gas pressed away',()=>press(.7));
    await does(1,'normal aorta measured',async()=>{ await p.click('#freeze'); await measure(wall,'w'); });
    await does(2,'aneurysm measured to its outer wall',async()=>{ await patient('aaa'); await press(.7); await p.waitForTimeout(500); if(await p.getAttribute('#freeze','aria-pressed')!=='true') await p.click('#freeze'); await measure(wall,'w'); });
    await does(3,'aneurysm lengthwise',async()=>{ await p.click('#freeze'); await view('long'); await press(.7); });
  } else if(which==='rush'){
    const jump=async k=>{ await p.selectOption('#jump',k); await settled(); },win=async k=>{ await p.click(`[data-win=${k}]`); await settled(); };
    await does(0,'pump',()=>jump('plax')); await does(1,'tank',()=>jump('ivc')); await does(2,'lung window',()=>win('lung')); await does(3,'right flank',()=>win('ruq'));
    await does(4,'mystery patient',mystery);
  } else throw Error('no such lesson: '+which);
  // the question ends every one of these lessons
  assert.equal(await step(),n-1); await p.click(`[data-ans="${await p.evaluate(()=>__t.mod.steps.at(-1).a)}"]`); await p.click('#next');
  console.log(which,'END',await step(),'of',n); assert.equal(await p.evaluate(id=>JSON.parse(localStorage.ust1).done[id]>0,which),true,'the lesson counts as finished');
  if(which!=='rush'&&await p.locator('#mystery').count()){ await mystery(); assert.match(await p.$eval('#caseBox .why',e=>e.textContent),/^Correct/); console.log(which,'mystery ok'); }
}finally{ await b.close(); } })().catch(e=>{console.error('FAIL',e.message);process.exitCode=1});
