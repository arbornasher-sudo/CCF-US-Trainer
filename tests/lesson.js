const BASE=process.env.BASE||'http://localhost:8123'; require('fs').mkdirSync('out',{recursive:true});
const {chromium}=require('playwright');
const which=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1300,height:800}});p.on('console',m=>{if(!/Driver|ERR_|Failed to load/.test(m.text()))console.log(which,m.text().slice(0,400))});p.on('pageerror',e=>console.log(which,'ERR',e.stack.slice(0,600)));
await p.goto(BASE+'/#'+which.split('-')[0],{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>__t.sim.frames>3,null,{timeout:60000});
const W=ms=>p.waitForTimeout(ms),seen=[0],
 // wait for the lesson to move on (slow machines need longer), then print where it is
 st=async t=>{await p.waitForFunction(n=>__t.step>n,seen[0],{timeout:8000}).catch(()=>{});seen[0]=await p.evaluate(()=>__t.step);console.log(which,t,'step',seen[0])},shot=n=>p.screenshot({path:`out/f_${which}_${n}.png`});
const kind=await p.evaluate(()=>__t.mod.kind);
if(kind==='line'){
 await p.evaluate(()=>{const T=__t,S=T.sim,v=S.targetV();if(T.mod.plane==='in'){const a=Math.atan2(v.d[1],v.d[0])*180/Math.PI;S.pose.rot=a;S.pose.x=0;S.pose.y=v.a[1]}else{const c=S.targetV();S.pose.rot=T.mod.pose?Math.atan2(v.d[1],v.d[0])*180/Math.PI-90:0;S.pose.tilt=0;if(T.mod.pose){S.pose.x=.4;S.pose.y=v.a[1]+v.d[1]*.4/v.d[0];T.refresh();return}const y=S.pose.y;S.pose.x=vesselPoint(c,(y-c.a[1])/c.d[1])[0]}T.refresh()});
 await W(1500);await st('centred');await shot(1);
 await p.evaluate(()=>{__t.sim.press=.8});await W(1200);await st('pressed');await shot(2);await p.evaluate(()=>{__t.sim.press=0;const T=__t,S=T.sim,v=S.targetV(),z=vesselPoint(v,0)[2];if(T.mod.plane==='out')T.nset.stand=z/Math.tan(T.nset.ang*Math.PI/180);T.placeNeedle();T.moveNeedle(.3)});await W(1200);await st('skin');
 const r=await p.evaluate(()=>{const T=__t,S=T.sim;let i=0;while(i++<400){T.moveNeedle(S.needle.len+.05);const v=S.targetV();if(vesselDist(v,S.needle.tip)<-.88*v.rz)break}return [S.needle.len,S.needle.tip,JSON.stringify(S.stats)]});console.log(which,JSON.stringify(r));
 await W(1300);await st('flash '+await p.$eval('#syringe',e=>e.textContent));await shot(3);
 await p.click('#wire');await W(1200);await st('wire');
 await p.evaluate(()=>{const S=__t.sim,w=S.wire;if(__t.mod.plane==='out'){S.pose.y=w[7]*.4+w[10]*.6;S.pose.x=w[6]*.4+w[9]*.6}});await W(600);await shot(4);await p.click('#confirm');await W(1200);await st('confirm');console.log(which,JSON.stringify(await p.evaluate(()=>__t.report)));await shot(5);
}
if(which==='fluid'){
 await p.selectOption('#jump','ivc');await W(1500);await st('ivc');
 await p.evaluate(()=>{const S=__t.sim;const c=S.toPx(.5,8),k=S.ph.now.ivcMax*S.ppc;S.cal=[c[0],c[1],c[0],c[1]+k]});await W(400);await shot(1);await W(1000);await st('cal');
 await p.click('[data-mode=m]');await W(300);await p.click('#sniff');await W(1300);await st('sniff');await shot(2);await p.click('[data-ans="0"]');await p.click('#next');
 await p.click('[data-mode=b]');await p.selectOption('#jump','a5c');await p.waitForFunction(()=>__t.step===5);await st('a5c');await p.click('[data-mode=pw]');
 await p.evaluate(()=>{const S=__t.sim;S.basis=basisOf(S.pose,S.sc.skin);const q=S.project(LVOT);S.m.mline=q.u;S.m.gateD=q.d/S.depth});await p.waitForFunction(()=>__t.step===6);await st('vti '+await p.evaluate(()=>[__t.sim.vti,__t.sim.ph.now.vti]+''));await shot(3);
 await p.click('#legs');await p.waitForFunction(()=>__t.step===7);await st('legs');
 await p.evaluate(()=>{const S=__t.sim;const q=S.project(LVOT);S.m.mline=q.u;S.m.gateD=q.d/S.depth});for(const k of['dry','lvf','rvf','tamp']){await p.selectOption('#pat',k);await W(3500);console.log(k,await p.evaluate(()=>[__t.sim.vti,__t.sim.ph.now.vti,HEARTS.normal&&0]+''))}
}
if(which==='basics'){await shot(1);await p.evaluate(()=>{Object.assign(__t.sim.pose,SCENES[__t.mod.scene].pose)});
 // Wait for each held action before releasing it, even on a slow software renderer.
 await p.waitForFunction(()=>__t.step===1);
 await p.evaluate(()=>{__t.sim.m.gain=0});await p.waitForFunction(()=>__t.step===2);
 await p.evaluate(()=>{__t.sim.depth=4});await p.waitForFunction(()=>__t.step===3);
 await p.evaluate(()=>{__t.sim.press=.8});await p.waitForFunction(()=>__t.step===4);seen[0]=4;
 await p.evaluate(()=>{__t.sim.press=0;__t.sim.pose.rot=90});await W(1200);await st('long');await p.click('#color');await p.evaluate(()=>{__t.sim.pose.rock=25});await W(1200);await st('colour');await shot(2);
 await p.evaluate(()=>{const S=__t.sim;S.pose={x:.9,y:.3,rot:0,tilt:0,rock:0};S.m.color=false;S.cal=[200,200,200,200+.8*S.ppc]});await W(1000);await st('cal');await p.evaluate(()=>{__t.sim.pose={x:6,y:1,rot:0,tilt:0,rock:0}});await W(1200);await st('stone');await shot(3)}
if(which==='lung'){await p.evaluate(()=>{Object.assign(__t.sim.pose,SCENES[__t.mod.scene].pose)});await W(900);await st('ribs');await p.click('[data-mode=m]');await W(1500);await st('m');await shot(1);await p.click('[data-mode=b]');await p.click('[data-zone="0.2"]');await W(1300);await st('base');await p.selectOption('#pat','b');await p.click('[data-zone="8.6"]');await W(1300);await st('b');await p.selectOption('#pat','ptx');await p.evaluate(()=>__t.sim.pose.y=4.6);await W(1300);await st('ptx');await p.selectOption('#pat','eff');await p.click('[data-zone="0.2"]');await W(1300);await st('eff');await shot(2);await p.click('#mystery');await W(800);const k=await p.evaluate(()=>__t.kase.k);await p.click(`[data-case="${k}"]`);await W(500);console.log(await p.$eval('.why',e=>e.textContent));await shot(3)}
if(which==='heart'){for(const v of['plax','psax','a4c','a5c','sub','ivc']){await p.selectOption('#jump',v);await W(1300);await st(v)}await shot(1);await p.click('#about');await W(300);await shot(2);await p.keyboard.press('Escape')}
// every lesson closes with a question: answer it from the lesson's own key
const key=await p.evaluate(()=>{const s=__t.mod.steps[__t.step],q=s&&(s.quiz||s.q&&s);return q?q.a:null});if(key!=null){await p.click(`[data-ans="${key}"]`);await p.click('#next')}
await p.waitForTimeout(500);console.log(which,'END',await p.evaluate(()=>__t.step+' of '+__t.mod.steps.length));
await b.close()})().catch(e=>{console.log(which,'FAIL',e.message.slice(0,300));process.exit(1)})
