// "Finished" has to be earned, and the advice has to fit what the learner has done.
const BASE=process.env.BASE||'http://localhost:8123',assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
  const open=async(id,store,size={width:1300,height:800})=>{ const c=await b.newContext({viewport:size,reducedMotion:'reduce'}); if(store) await c.addInitScript(s=>{if(!localStorage.getItem('ust1'))localStorage.setItem('ust1',s)},JSON.stringify(store)); const p=await c.newPage(),errors=[]; p.errors=errors; p.on('pageerror',e=>errors.push(e.message)); await p.goto(BASE+'/#'+id,{waitUntil:'domcontentloaded'}); await p.waitForFunction(()=>window.__t&&__t.sim.frames>3,null,{timeout:60000}); return p; };
  const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ust1')||'{}'));
  const row=(p,id)=>p.evaluate(id=>[...document.querySelectorAll('#info tr')].find(r=>r.innerHTML.includes(`data-go="${id}"`)||r.dataset.go===id).innerText,id);
  const shut=p=>p.click('#shut');

  const idle=async(half)=>{ const p=await open('basics',{toured:1},{width:760,height:520}); const ids=await p.evaluate(()=>MODULES.map(m=>m.id));
    for(const id of ids.filter((_,i)=>i%2===half)){ const step=await p.evaluate(async id=>{ __t.load(id); const t=performance.now(); let f=__t.sim.frames; const s=f; while(__t.sim.frames<s+25||performance.now()-t<1300) await new Promise(r=>setTimeout(r,40)); return __t.step; },id); assert.equal(step,0,id+' completed step 1 with no input'); }
    assert.deepEqual(p.errors,[]); await p.context().close(); };

  const skipping=async()=>{ const p=await open('ij'); const n=await p.evaluate(()=>__t.mod.steps.length),q=await p.evaluate(()=>__t.mod.steps.at(-1).a);
    for(let i=0;i<n-1;i++) await p.click('#skip');
    await p.click(`[data-ans="${(q+1)%3}"]`); assert.equal(await p.locator('#next').count(),0,'a wrong answer does not go on'); assert.doesNotMatch(await p.innerText('#lessonBody .steps li.now'),new RegExp((await p.evaluate(()=>__t.mod.steps.at(-1).why.slice(0,25))).replace(/[^\w ]/g,'.')),'the explanation would give the answer away');
    await p.click('#retry'); await p.click(`[data-ans="${q}"]`); await p.click('#next');
    const s=await saved(p); assert.equal(s.done.ij,undefined); assert.equal(s.viewed.ij,1); assert.match(await p.innerText('#lessonBody'),/Lesson viewed/); assert.match(await p.innerText('#lessonBody'),new RegExp(`skipped ${n-1} steps`));
    await p.click('#prog'); assert.match(await row(p,'ij'),/Viewed/); assert.match(await p.evaluate(()=>__t.csv()),/Skipped steps\n[^\n]*Viewed[^\n]*,6$/m); await shut(p);
    // Clear record forgets everything that says how far a lesson got
    await p.click('#prog'); await p.click('#wipe'); await p.click('#wipe'); const w=await saved(p); assert.deepEqual([w.done,w.viewed,w.far],[{},{},{}]); await p.context().close(); };

  const finishing=async()=>{ const p=await open('lung'); const n=await p.evaluate(()=>__t.mod.steps.length); await p.evaluate(n=>__t.load('lung',n-1),n); const q=await p.evaluate(()=>__t.mod.steps.at(-1).a);
    await p.click(`[data-ans="${(q+1)%3}"]`); await p.click('#retry'); await p.click(`[data-ans="${q}"]`); await p.click('#next'); assert.equal((await saved(p)).done.lung,1,'a corrected answer still finishes the lesson'); assert.match(await p.innerText('#lessonBody'),/Lesson finished/); assert.doesNotMatch(await p.innerText('body'),/\bmodule\b/i);
    // a weaker run later does not take it away
    await p.click('#restart'); for(let i=0;i<n-1;i++) await p.click('#skip'); await p.click(`[data-ans="${q}"]`); await p.click('#next'); assert.equal((await saved(p)).done.lung,1); await p.context().close(); };

  const records=async()=>{ // a record from before this version
    const old=await open('ij',{done:{ij:1},streak:{},log:[]}); await old.click('#prog'); assert.match(await row(old,'ij'),/Yes/); assert.deepEqual(old.errors,[]); await old.context().close();
    const p=await open('ij',{toured:1,far:{heart:3,ij:3}}); await p.click('#prog'); const tip=await p.innerText('.focus-tip'); assert.match(tip,/Machine and probe basics/); assert.doesNotMatch(tip,/RUSH/); assert.doesNotMatch(await p.innerText('#info'),/readiness|mastered/i); await shut(p);
    await p.click('#pick'); assert.match(await p.innerText('[data-go=heart]'),/Reached step 4 of 7/); await p.click('[data-go=heart]'); await p.click('#resume'); assert.equal(await p.evaluate(()=>__t.step),3);
    await p.evaluate(()=>__t.load('ij')); assert.equal(await p.locator('#resume').count(),0,'needle lessons cannot pick up part-way');
    // Test mode asks before it throws work away, both ways
    await p.evaluate(()=>__t.load('ij',2)); await p.click('#exam'); assert.equal(await p.evaluate(()=>document.body.classList.contains('exam')),false); assert.match(await p.innerText('#exam'),/Restart in Test mode\?/);
    await p.click('#exam'); assert.equal(await p.evaluate(()=>document.body.classList.contains('exam')),true); await p.evaluate(()=>__t.load('ij',2)); await p.click('#exam'); assert.equal(await p.evaluate(()=>document.body.classList.contains('exam')),true); assert.match(await p.innerText('#exam'),/Leave and restart\?/); assert.equal(await p.evaluate(()=>__t.step),2);
    await p.click('#exam'); assert.equal(await p.evaluate(()=>document.body.classList.contains('exam')),false); assert.match(await p.innerText('#exam'),/^\s*Test mode\s*$/); assert.deepEqual(p.errors,[]); await p.context().close(); };

  await Promise.all([idle(0),idle(1),skipping().then(finishing).then(records)]); console.log('progress ok');
}finally{ await b.close(); } })().catch(e=>{console.error(e);process.exitCode=1});
