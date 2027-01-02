// The gown and the whole-body view change only what the 3D view draws: never the probe, the needle or the scan.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const BASE=process.env.BASE||'http://localhost:8123',part=process.argv[2]||'all';
require('fs').mkdirSync('out',{recursive:true});
const SETS={needle:['ij','subclavian','femoralv','radial'],arm:['axillary','piv','dvt','dvt:knee'],torso:['heart','lung','bladder','aorta','fast:ruq','fast:luq']};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const errors=[];
  const open=async(id,o={})=>{ const c=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',...o}),p=await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror',e=>errors.push(e.message)); p.on('console',m=>{ if(/3D view off/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE+'/#'+id,{waitUntil:'domcontentloaded'}); await p.waitForFunction(()=>window.__t&&__t.sim.frames>4); await p.evaluate(()=>document.querySelector('#info').open&&document.querySelector('#info').close()); return p; };
  const ready=(p,key)=>p.waitForFunction(k=>document.querySelector('#wait').hidden&&__t.sim.key===k&&__t.sim.frames>4,key);
  // everything that belongs to the exam: pose, needle, vessels and the pixels of the frozen scan
  const exam=p=>p.evaluate(()=>{ const s=__t.sim,c=document.createElement('canvas'),g=document.querySelector('#gl'); c.width=g.width; c.height=g.height; const x=c.getContext('2d'); s.eng.cv&&x.drawImage(s.eng.cv,0,0); let h=0,sum=0; for(const v of x.getImageData(0,0,c.width,c.height).data){ h=(h*31+v)|0; sum+=v; }
    return JSON.stringify({pose:s.pose,press:s.press,needle:s.needle,depth:s.depth,vs:s.vs,step:__t.step,h,lit:sum>1e5}); });
  const shown=p=>p.evaluate(()=>{ const c=document.querySelector('#map'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let skin=0,n=0; for(let i=0;i<d.length;i+=16){ n++; if(d[i]>d[i+2]*1.2&&d[i]>60) skin++; } return skin/n; });
  const settle=p=>p.evaluate(()=>new Promise(r=>{ let n=0; const f=()=>++n>6?r():requestAnimationFrame(f); f(); }));
  try{
    const list=part==='all'?Object.values(SETS).flat():SETS[part]||[],p=list.length&&await open(list[0]);
    for(const id of list){
      const [les,win]=id.split(':'); if(id!==list[0]){ await p.evaluate(m=>__t.load(m),les); await p.waitForFunction(()=>document.querySelector('#wait').hidden&&__t.sim.frames>4); } if(await p.getAttribute('#gown','aria-pressed')==='false') await p.click('#gown'); if(win){ await p.evaluate(k=>document.querySelector(`[data-win=${k}],[data-dvt=${k}]`).click(),win); await ready(p,win); }
      if(!await p.evaluate(()=>__t.sim.m.frozen)) await p.click('#freeze'); await settle(p); const a=await exam(p); assert.match(a,/"lit":true/,id+': the frozen scan is not blank'); assert.equal(await p.getAttribute('#gown','aria-pressed'),'true',id+': the gown is on to begin with');
      const on=await shown(p); await p.click('#gown'); await settle(p); assert.equal(await p.getAttribute('#gown','aria-pressed'),'false'); assert.equal(await exam(p),a,id+': gown off'); const off=await shown(p);
      if(!SETS.torso.includes(id)) assert.ok(off>on+.08,`${id}: skin fills ${on.toFixed(2)} of the view with the gown on and ${off.toFixed(2)} with it off`);
      assert.match(await p.getAttribute('#loc','aria-label'),/^Where the probe is: /); await p.screenshot({path:`out/gown-${id.replace(':','-')}.png`});
      await p.click('[data-cam=whole]'); await settle(p); assert.equal(await p.getAttribute('[data-cam=whole]','aria-pressed'),'true'); assert.equal(await p.isVisible('#loc'),false); assert.equal(await p.evaluate(()=>P3.grip),null,'no probe handles this far away'); assert.equal(await exam(p),a,id+': whole body');
      await p.click('#gown'); await settle(p); assert.equal(await exam(p),a,id+': whole body, gown on'); await p.click('[data-cam=whole]'); await settle(p); assert.equal(await p.getAttribute('[data-cam=front]','aria-pressed'),'true',id+': back to the view before'); assert.ok(await p.evaluate(()=>P3.grip),'the handles are back'); assert.equal(await exam(p),a,id+': back again'); }
    if(p) await p.context().close();
    if(part==='all'||part==='rules'){
      // a drag lands in the same place with the gown on and off. On a slow machine the view drops to half size on its own, which moves the result a little, so only drags made at one size are compared
      const p=await open('femoralv'); const drag=async()=>{ await p.click('#reset'); await settle(p); const q=await p.evaluate(()=>{ const c=document.querySelector('#map'),r=c.getBoundingClientRect(),k=r.width/c.width,g=P3.grip; return[r.left+(g.F[0]*.55+g.T[0]*.45)*k,r.top+(g.F[1]*.55+g.T[1]*.45)*k]; }); await p.mouse.move(...q); await p.mouse.down(); for(let i=1;i<=10;i++){ await p.mouse.move(q[0]-4*i,q[1]+2*i); await settle(p); } for(let i=0;i<4;i++) await settle(p); await p.mouse.up(); await settle(p); return p.evaluate(()=>[__t.sim.pose.x,__t.sim.pose.y]); };
      const low=()=>p.evaluate(()=>P3.low),pair=async()=>{ for(let n=0;n<4;n++){ const a=await low(),d1=await drag(); await p.click('#gown'); const d2=await drag(); if(await low()===a) return[d1,d2]; await p.click('#gown'); } throw Error('the view kept changing size'); };
      const[d1,d2]=await pair(); assert.ok(Math.hypot(d1[0]+.9,d1[1]+.6)>.3,'the drag moved the probe'); assert.ok(Math.hypot(d1[0]-d2[0],d1[1]-d2[1])<.01,`drag lands at ${d1} and ${d2}`);
      // the choice is kept, the keys work, and the practice block has no gown
      await p.reload(); await p.waitForFunction(()=>window.__t&&__t.sim.frames>4); assert.equal(await p.getAttribute('#gown','aria-pressed'),'false','the choice is remembered'); await p.focus('#map'); await p.keyboard.press('g'); assert.equal(await p.getAttribute('#gown','aria-pressed'),'true'); await p.keyboard.press('b'); assert.equal(await p.getAttribute('[data-cam=whole]','aria-pressed'),'true'); await p.keyboard.press('b'); assert.equal(await p.getAttribute('[data-cam=whole]','aria-pressed'),'false');
      await p.evaluate(()=>__t.load('basics')); await ready(p,'phantom'); for(const q of['#gown','[data-cam=whole]','#loc']) assert.equal(await p.isVisible(q),false,q+' is hidden on the practice block'); await p.context().close();
      // Test mode: the gown comes off but no landmark is named
      const t=await open('bladder'),names=()=>t.evaluate(async()=>{ const P=CanvasRenderingContext2D.prototype,f=P.fillText,got=new Set(); P.fillText=function(s,...a){ got.add(String(s)); return f.call(this,s,...a); }; await new Promise(r=>{ let n=0; const g=()=>++n>4?r():requestAnimationFrame(g); g(); }); P.fillText=f; return[...got].filter(s=>MARKS.some(m=>m.name===s)); });
      await t.click('#gown'); assert.ok((await names()).length>=2,'landmarks are named in study mode'); await t.click('#exam'); await t.waitForFunction(()=>document.body.classList.contains('exam')&&document.querySelector('#wait').hidden); assert.deepEqual(await names(),[],'no landmark names in Test mode'); await t.click('[data-cam=whole]'); await settle(t); assert.deepEqual(await names(),[]); assert.equal(await t.getAttribute('#gown','aria-pressed'),'false'); await t.context().close();
      // phone: real touch targets, nothing wider than the screen
      const m=await open('ij',{viewport:{width:390,height:844},hasTouch:true}); await m.tap('#tab-probe'); for(const q of['#gown','[data-cam=whole]']){ const r=await m.$eval(q,e=>{ const r=e.getBoundingClientRect(); return[r.width,r.height,r.left,r.right]; }); assert.ok(r[0]>=44&&r[1]>=44,`${q} is ${r[0]}x${r[1]}`); assert.ok(r[2]>=0&&r[3]<=390,`${q} is off the screen`); } assert.equal(await m.$$eval('.cam-row button',l=>l.filter(e=>e.scrollWidth>e.clientWidth+1).length),0,'no camera label is cut off'); assert.equal(await m.evaluate(()=>document.documentElement.scrollWidth),390); await m.context().close(); }
    assert.deepEqual(errors,[]); console.log('gown ok');
  }finally{ await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
