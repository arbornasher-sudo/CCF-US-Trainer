// Everything here is done with the keyboard. Focus must never drop to the top of the page, and names must match what is shown.
const BASE=process.env.BASE||'http://localhost:8123',assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
  const open=async(id,width=1300,height=800)=>{ const c=await b.newContext({viewport:{width,height},reducedMotion:'reduce'}),p=await c.newPage(); p.on('pageerror',e=>{throw e}); await p.goto(BASE+'/#'+id,{waitUntil:'domcontentloaded'}); await p.waitForFunction(()=>window.__t&&__t.sim.frames>3,null,{timeout:60000}); return p; };
  const where=p=>p.evaluate(()=>{const a=document.activeElement;return a===document.body?'body':!a.getClientRects().length?'hidden '+a.id:a.id||a.dataset.md||(a.closest('[data-ans],[data-case],[data-name]')?'option':a.className||a.tagName)});
  const press=async(p,sel,key='Enter')=>{ await p.focus(sel); await p.keyboard.press(key); return where(p); };

  const lessons=async()=>{ const p=await open('ij'),n=await p.evaluate(()=>__t.mod.steps.length),q=await p.evaluate(()=>__t.mod.steps.at(-1).a);
    assert.equal(await press(p,'#newpt'),'newpt'); assert.equal(await press(p,'#skip'),'skip'); for(let i=2;i<n;i++) await p.keyboard.press('Enter'); assert.equal(await p.evaluate(()=>__t.step),n-1); assert.equal(await where(p),'skip');
    assert.equal(await press(p,`[data-ans="${(q+1)%3}"]`),'retry'); assert.match(await p.evaluate(()=>document.getElementById(document.activeElement.getAttribute('aria-describedby')).textContent),/Not this one/);
    await p.keyboard.press('Enter'); assert.equal(await where(p),'option'); assert.equal(await press(p,`[data-ans="${q}"]`),'next'); await p.keyboard.press('Enter');
    assert.equal(await p.evaluate(()=>document.activeElement.matches('#lessonBody h2')),true,'after Continue on the last step');
    await p.evaluate(()=>__t.load('ij',__t.mod.steps.length-1)); await press(p,'#skip'); assert.equal(await p.evaluate(()=>document.activeElement.matches('#lessonBody h2')),true,'after the last Skip');
    // the needle buttons that replace one another
    await p.evaluate(()=>{ __t.load('ij',3); const S=__t.sim,t=S.targetV(),c=vesselPoint(t,(S.pose.y-t.a[1])/t.d[1]); S.pose.x=c[0]; S.basis=basisOf(S.pose,S.sc.skin); __t.nset.stand=c[2]; __t.placeNeedle(); let i=0; while(i++<500&&!S.tipIn?.target){ __t.moveNeedle(S.needle.len+.03); S.preFrame(); } });
    assert.equal(await press(p,'#wire'),'confirm'); assert.notEqual(await press(p,'#confirm'),'body'); assert.doesNotMatch(await where(p),/hidden/); await p.context().close(); };

  const mystery=async()=>{ const p=await open('lung'); assert.equal(await press(p,'#mystery'),'mystery'); assert.equal(await press(p,'[data-case]'),'why'); 
    await p.waitForFunction(()=>__t.sim.frames>6); let w=await press(p,'#quiz'); assert.equal(w,'quiz'); if(await p.locator('[data-name]').count()){ assert.equal(await press(p,'[data-name]'),'nextq'); assert.doesNotMatch(await press(p,'#nextq'),/body|hidden/); } if(await p.isVisible('#endq')) assert.equal(await press(p,'#endq'),'quiz'); await p.context().close(); };

  const steps=async()=>{ const p=await open('basics'); await p.focus('#map'); await p.evaluate(()=>{Object.assign(__t.sim.pose,SCENES.phantom.pose)}); const toast=p.waitForFunction(()=>{const e=document.querySelector('#toast');return e.textContent.startsWith('Step')&&[e.textContent,e.firstChild.textContent]},null,{timeout:20000}).then(h=>h.jsonValue()); await p.waitForFunction(()=>__t.step===1,null,{timeout:20000});
    assert.equal(await where(p),'map','a finished step does not take the focus'); const said=await toast; assert.equal(said[0],'Step done. Next: '+await p.evaluate(()=>__t.mod.steps[1].t)); assert.equal(said[1],'Step done.','the next step is said, not shown');
    for(const [id,d] of [['ov','ultrasound image'],['map','3D body map']]) assert.deepEqual(await p.$eval('#'+id,e=>[e.getAttribute('role'),e.getAttribute('aria-roledescription')]),['application',d]);
    await p.click('#tuneBtn'); for(const h of await p.$$eval('.tgc',l=>l.map(e=>e.getBoundingClientRect().height))) assert.ok(h>=24,'slider height '+h); await p.keyboard.press('Escape');
    const names=()=>p.$$eval('button[aria-label]',l=>l.filter(e=>e.getClientRects().length&&e.innerText.trim()&&/\w/.test(e.innerText)).map(e=>[e.getAttribute('aria-label').toLowerCase(),e.innerText.trim().toLowerCase().replace(/\s+/g,' ')]).filter(([a,t])=>!a.includes(t))); assert.deepEqual(await names(),[],'names contain the words shown');
    await p.click('#prog'); await p.$eval('#info',e=>{e.scrollTop=9999}); await p.keyboard.press('Escape'); await p.click('#pick'); assert.equal(await p.$eval('#info',e=>e.scrollTop),0,'the lesson list opens at its top'); await p.keyboard.press('Escape'); await p.click('#prog'); const ids=await p.evaluate(()=>MODULES.map(m=>m.id)),got=[]; for(let i=0;i<60;i++){ await p.keyboard.press('Tab'); const g=await p.evaluate(()=>document.activeElement.dataset.go||''); if(g){ got.push(g); if(got.length===ids.length) break; } } assert.deepEqual(got,ids,'every row can be reached with Tab');
    await p.focus('#info button[data-go=heart]'); await p.keyboard.press('Enter'); assert.equal(await p.evaluate(()=>__t.mod.id),'heart'); assert.equal(await p.evaluate(()=>document.querySelector('#info').open),false); assert.doesNotMatch(await where(p),/body|hidden/); await p.context().close(); };

  const phone=async()=>{ const p=await open('ij',390,844); await p.focus('#mobTabs [data-mtab=probe]'); const tab=()=>p.evaluate(()=>{const a=document.activeElement,c=document.getElementById(a.getAttribute('aria-controls'));return[a.dataset.mtab,a.getAttribute('aria-selected'),c?.getAttribute('role'),c?.getClientRects().length>0,document.getElementById(c?.getAttribute('aria-labelledby'))===a,document.querySelectorAll('#mobTabs [tabindex="0"]').length]});
    assert.deepEqual(await tab(),['probe','true','tabpanel',true,true,1]); for(const [k,t] of [['ArrowRight','scanner'],['ArrowRight','lesson'],['ArrowRight','probe'],['ArrowLeft','lesson'],['Home','probe'],['End','lesson']]){ await p.keyboard.press(k); assert.deepEqual(await tab(),[t,'true','tabpanel',true,true,1],k); }
    await p.evaluate(()=>__t.load('lung')); await p.waitForFunction(()=>document.querySelector('#wait').hidden); await p.click('[data-mtab=probe]'); assert.doesNotMatch(await press(p,'#mystery'),/body|hidden/); await p.evaluate(()=>__t.load('ij')); await p.click('[data-mtab=probe]'); assert.equal(await press(p,'[data-md=fwd]'),'fwd'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); assert.equal(await where(p),'fwd');
    await p.setViewportSize({width:1300,height:800}); await p.waitForTimeout(200); assert.equal(await p.locator('[role=tabpanel]').count(),0); assert.equal(await p.getByRole('region',{name:'Probe and needle'}).count(),1); await p.context().close(); };

  await Promise.all([lessons(),mystery().then(phone),steps()]); console.log('keyboard ok');
}finally{ await b.close(); } })().catch(e=>{console.error(e);process.exitCode=1});
