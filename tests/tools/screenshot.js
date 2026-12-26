const BASE=process.env.BASE||'http://localhost:8123'; require('fs').mkdirSync('out',{recursive:true});
const {chromium}=require('playwright');
(async()=>{const[,,m,w,h,act,out]=process.argv;const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,400)));
await p.goto(BASE+'/#'+m,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__t&&__t.sim.frames>4,null,{timeout:50000});await p.waitForTimeout(1500);if(act&&act!=='-')await p.evaluate(act);await p.waitForTimeout(1500);await p.screenshot({path:`out/u_${out}.png`,fullPage:+w<700});await b.close()})()
