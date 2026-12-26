const BASE=process.env.BASE||'http://localhost:8123'; require('fs').mkdirSync('out',{recursive:true});
const {chromium}=require('playwright');
(async()=>{const jobs=JSON.parse(process.argv[2]);const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:760,height:700}});
p.on('console',m=>console.log(m.text().slice(0,900)));p.on('pageerror',e=>console.log('ERR',e.message.slice(0,1500)));
await p.goto(BASE+'/t.html');
for(const j of jobs){const t0=Date.now();const u=await p.evaluate(async j=>{try{window.sim??=new Sim(c);const S=sim;const t=performance.now();while(!S.eng.prepare(j.k))await new Promise(r=>setTimeout(r,20));S.load(j.k);const ct=performance.now()-t;if(j.view){S.pose={...VIEWS[j.view].pose};S.depth=VIEWS[j.view].depth}Object.assign(S.pose,j.pose||{});for(const k of['press','depth'])if(j[k]!=null)S[k]=j[k];Object.assign(S.m,j.m||{});if(j.heart)S.heart=HEARTS[j.heart];if(j.lung)S.lung=LUNGS[j.lung];if(j.js)eval(j.js);S.ph.c=j.c??.0;S.ph.r=j.r??0;const t2=performance.now();const n=j.n||4;for(let i=0;i<n;i++)S.tick(j.dt??.02);S.eng.gl.finish();const e=S.eng.gl.getError();return [c.toDataURL('image/jpeg',.9),ct,(performance.now()-t2)/n,e]}catch(e){return [null,e.message]}},j);
if(!u[0]){console.log(j.k,u[1].slice(0,1500));continue}require('fs').writeFileSync(`out/${j.o}.jpg`,Buffer.from(u[0].split(',')[1],'base64'));console.log(j.o,'compile',u[1]|0,'frame',u[2]|0,'err',u[3])}
await b.close()})()
