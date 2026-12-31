// The ultrasound image and the current step stay in view on phones, tablets and short windows.
const BASE=process.env.BASE||'http://localhost:8123',assert=require('node:assert/strict'); require('fs').mkdirSync('out',{recursive:true});
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
  const open=async(id,width,height,touch)=>{ const c=await b.newContext({viewport:{width,height},hasTouch:!!touch,isMobile:!!touch,reducedMotion:'reduce'}),p=await c.newPage(); await p.goto(BASE+'/#'+id,{waitUntil:'domcontentloaded'}); await p.waitForFunction(()=>window.__t&&__t.sim.frames>3,null,{timeout:60000}); return p; };
  const box=(p,s)=>p.$eval(s,e=>{const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom,h:r.height}});
  const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth);

  const phone=async()=>{ const p=await open('ij',390,844,1);
    assert.equal(await p.getByRole('region',{name:'Ultrasound screen'}).count(),1,'the image keeps its name for screen readers');
    for(const t of ['probe','scanner','lesson']){ await p.click(`[data-mtab=${t}]`); await p.evaluate(()=>scrollTo(0,1e6)); await p.waitForTimeout(150);
      const s=await box(p,'#stage'); assert.ok(await p.evaluate(()=>scrollY)>0||t==='scanner',t+' tab scrolls'); assert.ok(Math.abs(s.top)<1&&s.bottom<=300&&s.h>=220,`${t}: image from ${s.top} to ${s.bottom}`); assert.equal(await wide(p),390); await p.screenshot({path:`out/frame-390-${t}.png`}); }
    await p.context().close(); };

  // moving to a control with the keyboard must not leave it under the image
  const focus=async()=>{ const p=await open('ij',390,844,1); await p.evaluate(()=>{scrollTo(0,1e6);document.querySelector('#bigger').focus()}); await p.waitForTimeout(300); const c=await box(p,'#bigger'),s=await box(p,'#stage'); assert.ok(c.top>=s.bottom-1,`focused control at ${c.top}, image ends at ${s.bottom}`); await p.context().close(); };

  const short=async(w,h)=>{ const p=await open('ij',w,h); const s=await p.$eval('#scan',e=>[e.scrollHeight,e.clientHeight]); assert.ok(s[0]<=s[1]+1,`${w}x${h}: the scanner has its own scroll bar (${s})`);
    const li=await box(p,'.steps li.now'); assert.ok(li.top<=900,`${w}x${h}: current step starts at ${li.top}`); const f=await box(p,'footer'); assert.ok(f.top>=h,`${w}x${h}: the footer takes no room from the image`); await p.evaluate(()=>scrollTo(0,1e6)); await p.waitForTimeout(150); const g=await box(p,'footer'),st=await box(p,'#stage'); assert.ok(g.bottom<=h+1&&g.h>20,`${w}x${h}: the whole footer can be read`); assert.ok(st.bottom>150,`${w}x${h}: image still in view at the end (${st.top} to ${st.bottom})`); await p.evaluate(()=>document.querySelector('#fwd1').scrollIntoView({block:'end'})); await p.waitForTimeout(150); const u=await box(p,'#stage'); assert.ok(Math.abs(u.top)<1,`${w}x${h}: image at the top while the needle moves (${u.top})`); assert.equal(await wide(p),w); await p.screenshot({path:`out/frame-${w}.png`}); await p.context().close(); };

  const tablet=async()=>{ const p=await open('ij',820,1180); const li=await box(p,'.steps li.now'); assert.ok(li.bottom<=1180,`820x1180: current step ends at ${li.bottom}`); const le=await box(p,'#lesson'); assert.ok(li.bottom<=le.bottom,`820x1180: current step is cut off (${li.bottom} of ${le.bottom})`); const map=await box(p,'#map'); assert.ok(map.top<700,`820x1180: probe view starts at ${map.top}`); assert.equal(await wide(p),820); await p.screenshot({path:'out/frame-820.png'}); await p.context().close(); };

  await Promise.all([phone().then(focus),short(844,390),short(720,450),tablet()]); console.log('frame ok');
}finally{ await b.close(); } })().catch(e=>{console.error(e);process.exitCode=1});
