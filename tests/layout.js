const BASE=process.env.BASE||'http://localhost:8123'; require('fs').mkdirSync('out',{recursive:true});
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [w,h] of [[1440,900],[1510,800],[740,1000],[390,844]]){const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(BASE+'/#subclavianshort',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>__t.sim.frames>3);
console.log(w,await p.evaluate(()=>[(document.querySelectorAll('#nav button').forEach(b=>b.classList.add('done')),0),document.documentElement.scrollWidth,document.querySelector('#nav').scrollWidth,document.querySelector('#nav').clientWidth]+''));
if(w==1440){await p.screenshot({path:'out/s0.png'});
console.log(await p.evaluate(()=>{const T=__t,S=T.sim;S.pose={x:.4,y:-.26,rot:-70,tilt:0,rock:0};S.basis=basisOf(S.pose,S.sc.skin);T.nset.ang=60;T.moveNeedle(0);T.placeNeedle();for(let i=0;i<110&&!S.stats.lung;i++)T.moveNeedle(S.needle.len+.05);return JSON.stringify([S.needle.tip,S.stats.post,S.stats.lung])}),await p.$eval('#toast',e=>e.textContent));
await p.evaluate(()=>{const b=document.createElement('button');b.id='again';document.body.append(b);b.click();b.remove()});await p.waitForTimeout(500);console.log('again rot',await p.evaluate(()=>__t.sim.pose.rot))}
await p.screenshot({path:`out/s${w}.png`});await p.close()}
await b.close()})()
