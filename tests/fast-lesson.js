const BASE=process.env.BASE||'http://localhost:8123'; require('fs').mkdirSync('out',{recursive:true});
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1300,height:800}});
p.on('console',m=>{if(!/Driver|ERR_|Failed to load/.test(m.text()))console.log(m.text().slice(0,400))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
await p.goto(BASE+'/#fast',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>__t.sim.frames>3,null,{timeout:60000});
const W=ms=>p.waitForTimeout(ms),up=()=>p.waitForFunction(()=>__t.sim.frames>0&&document.getElementById('wait').hidden,null,{timeout:60000}),st=async t=>console.log(t,'step',await p.evaluate(()=>__t.step),await p.evaluate(()=>JSON.stringify(Object.entries(__t.sim.seen?.c||{}).filter(q=>q[1]>40)))),shot=n=>p.screenshot({path:`out/ff_${n}.png`});
const jump=async(v,pat)=>{
  const before=await p.evaluate(()=>__t.step);
  if(pat) await p.selectOption('#pat',pat);
  await p.selectOption('#jump',v);
  await up();
  await p.waitForFunction(n=>__t.step>n,before,{timeout:45000});
  await st(v+' '+(pat||''));
};
await jump('sub');await jump('ruqk');await shot(1);await jump('ruqk','liver');await shot(2);await jump('ruqd','chest');await shot(3);await jump('luqk');await shot(4);await jump('luqk','spleen');await jump('pelt');await shot(5);await jump('pell','pelvic');await shot(6);
await p.click('#tint');await W(1500);await shot(7);await p.click('[data-win=luq]');await p.selectOption('#pat','spleen');await up();await W(2500);await shot(8);
await p.click('#tint');for(const a of[1,1]){await p.click(`[data-ans="${a}"]`);await p.click('#next')}await st('end');await p.click('#mystery');await W(500);const k=await p.evaluate(()=>__t.kase.k);await p.click(`[data-case="${k}"]`);console.log('mystery',k,await p.$eval('.why',e=>e.textContent));await p.click('[data-win=lung]');await up();await W(1500);await shot(9);await p.click('#quiz');await W(900);await p.click('#endq');console.log('done');
await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)})
