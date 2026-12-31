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

  // laptops: how wide the scan itself is, in CSS pixels
  const laptop=async(w,h,least)=>{ const p=await open('ij',w,h); const got=await p.evaluate(()=>{const S=__t.sim,g=document.querySelector('#gl');return(S.toPx(1,0)[0]-S.toPx(0,0)[0])/(g.width/g.clientWidth)}); assert.ok(got>=least,`${w}x${h}: image ${Math.round(got)} px wide, needs ${least}`);
    const one=await p.$$eval('.keys>*',l=>new Set(l.map(e=>Math.round(e.getBoundingClientRect().top))).size); assert.equal(one,1,`${w}x${h}: scanner keys on one row`); assert.equal(await p.$$eval('.keys button',l=>l.filter(e=>e.scrollWidth>e.clientWidth).length),0,'no key label is cut off');
    // everything in the needle panel can be reached, and nothing sits on the camera buttons
    await p.click('#wire'); const cam=await box(p,'.cam-row'),map=await box(p,'#mapbox'); await p.evaluate(()=>document.querySelector('#probe').scrollTo(0,0)); assert.ok(cam.h>0&&Math.abs((await box(p,'.cam-row')).bottom-(await box(p,'#map')).bottom)<14,'camera buttons sit on the 3D view'); await p.screenshot({path:`out/frame-${w}.png`}); await p.context().close(); };
  const tuning=async()=>{ const p=await open('ij',1440,900); await p.click('#tuneBtn'); const r=s=>p.$eval(s,e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]}),t=await r('#tuning'),s=await r('#stage');
    assert.ok(t[2]-t[0]>250&&t[2]-t[0]<=398,`tuning is ${t[2]-t[0]} px wide`); assert.ok(t[0]>=s[2]||t[1]>=s[3],`tuning covers the image (${t} on ${s})`); assert.ok(t[3]<=900&&t[1]>=0,'tuning fits the window'); assert.equal(await p.evaluate(()=>{const r=document.querySelector('#tuning').getBoundingClientRect();return !!document.elementFromPoint(r.left+r.width/2,r.top+20)?.closest('#tuning')}),true,'tuning is on top'); await p.screenshot({path:'out/frame-tuning.png'});
    await p.click('#autogain'); assert.equal(await p.isVisible('#tuning'),true); await p.keyboard.press('Escape'); assert.equal(await p.isVisible('#tuning'),false); assert.equal(await p.evaluate(()=>document.activeElement.id),'tuneBtn');
    await p.click('#tuneBtn'); assert.equal(await p.isVisible('#tuning'),true); await p.click('#tuneBtn'); assert.equal(await p.isVisible('#tuning'),false); assert.equal(await p.evaluate(()=>document.activeElement.id),'tuneBtn');
    await p.click('#tuneBtn'); await p.setViewportSize({width:1000,height:800}); await p.waitForTimeout(300); assert.equal(await p.isVisible('#tuning'),true); const n=await r('#tuning'),st=await r('#scan'); assert.ok(n[0]>=st[0]&&n[2]<=st[2],'below 1181 px tuning stays in the scanner'); await p.context().close(); };
  // the texts must not say where a control is: it differs between phone, tablet and desktop
  const words=()=>{ const t=require('fs').readFileSync(__dirname+'/../app/content.js','utf8'); assert.doesNotMatch(t,/(below|under) the image/); assert.doesNotMatch(t,/Save [WD]\b/); };

  words(); await Promise.all([laptop(1280,720,380).then(()=>laptop(1366,768,425)),tuning()]);
  await Promise.all([phone().then(focus),short(844,390),short(720,450),tablet()]); console.log('frame ok');
}finally{ await b.close(); } })().catch(e=>{console.error(e);process.exitCode=1});
