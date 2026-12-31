// The heart rate in a patient's story must be the one the scanner shows, in every window.
const BASE=process.env.BASE||'http://localhost:8123',assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
  const open=async id=>{ const p=await b.newPage({viewport:{width:1300,height:800},reducedMotion:'reduce'}); await p.goto(BASE+'/#'+id,{waitUntil:'domcontentloaded'}); await p.waitForFunction(()=>window.__t&&__t.sim.frames>3,null,{timeout:60000}); return p; };
  const hr=p=>p.evaluate(()=>__t.sim.heart.hr);
  await Promise.all(['fast','rush'].map(async id=>{ const p=await open(id);
    const stories=await p.evaluate(id=>Object.fromEntries(Object.entries({HEARTS,TRAUMA,SHOCKS}).map(([n,set])=>[n,Object.entries(set).map(([k,v])=>[k,+(v.vignette.match(/HR (\d+)/)||[])[1]||null,v.hr??null])])),id);
    for(const [n,list] of Object.entries(stories)) for(const [k,told,set] of list) assert.equal(set,told,`${n}.${k}: story ${told}, scanner ${set}`);
    const set=Object.fromEntries(stories[id==='fast'?'TRAUMA':'SHOCKS'].map(([k,told])=>[k,told]));
    for(const [k,told] of Object.entries(set)) if(told){ await p.selectOption('#pat',k); assert.equal(await hr(p),told,`${id} ${k}`); }
    // another window and back: the rate stays with the patient
    const [who,away]=id==='fast'?['liver','pelvis']:['sepsis','lung']; await p.selectOption('#pat',who); await p.click(`[data-win=${away}]`); await p.click('[data-win=heart]'); assert.equal(await hr(p),116,id+' after changing window');
    await p.evaluate(id=>__t.load(id),id); assert.equal(await hr(p),id==='fast'?82:122,id+' on opening'); await p.close(); }));
  // the heart lessons have their own patients, not a trauma patient
  const p=await open('heart'); for(const id of ['heart','fluid']){ await p.evaluate(id=>__t.load(id),id); assert.equal(await hr(p),70,id+' on opening'); assert.equal(await p.inputValue('#pat'),'normal'); } await p.close();
  console.log('vitals ok');
}finally{ await b.close(); } })().catch(e=>{console.error(e);process.exitCode=1});
