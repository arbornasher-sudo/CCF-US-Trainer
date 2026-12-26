const BASE=process.env.BASE||'http://localhost:8123'; require('fs').mkdirSync('out',{recursive:true});
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
for(const m of process.argv[2].split(',')){await p.goto(BASE+'/?'+m+'#'+m,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__t&&MAP.three&&P3.grip?.n&&__t.sim.frames>3,null,{timeout:50000});await p.waitForTimeout(1500);
const st=()=>p.evaluate(()=>{const c=document.getElementById('map'),r=c.getBoundingClientRect(),k=r.width/c.width,q=a=>a&&[r.left+a[0]*k,r.top+a[1]*k],n=P3.grip.n,N=__t.sim.needle,s=__t.nset,S=__t.sim.stats;return{v:['ang',s.ang,'aim',s.aim,'gap',s.stand,'off',s.off,'len',N.len,'redir',S.redir].map(v=>typeof v==='number'?+v.toFixed(2):v).join(' '),aim:q(n.aim),at:q(n.at),sl:q(n.slide),x:n.x,y:n.y,l:n.l*k,e:N.entry}});
const mv=async(a,d)=>{await p.mouse.move(...a);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(a[0]+d[0]*i/6,a[1]+d[1]*i/6);await p.waitForTimeout(40)}await p.waitForTimeout(250);const r=await st();await p.mouse.up();await p.waitForTimeout(250);return r};
let s=await st();console.log(m,s.v,'grips',!!s.aim,!!s.at,!!s.sl);const box=await(await p.$('#map')).boundingBox();await p.screenshot({path:`out/n_${m}.png`,clip:box});
if(s.sl){const e=await mv(s.sl,[-8,8]);console.log('  entry',e.v)}
s=await st();if(s.aim){const e=await mv(s.aim,[12,-9]);console.log('  aim',e.v,'err',e.aim&&Math.hypot(e.aim[0]-s.aim[0]-12,e.aim[1]-s.aim[1]+9).toFixed(1))}
s=await st();if(s.at){const e=await mv(s.at,[s.x*s.l*.6,s.y*s.l*.6]);console.log('  advance .6',e.v)}
s=await st();if(s.at){await p.mouse.move(...s.at);await p.mouse.wheel(0,-100);await p.waitForTimeout(150);console.log('  wheel',(await st()).v);await p.mouse.click(...(await st()).at,{button:'right'});await p.waitForTimeout(150);console.log('  menu',await p.evaluate(()=>[...document.querySelectorAll('#pmenu>*')].filter(b=>b.offsetParent).map(b=>b.textContent).join('|')));if(m==='ij')await p.screenshot({path:'out/nm.png'});await p.click('[data-pm=n-in]');console.log('  fwd',(await st()).v);await p.keyboard.press('Escape')}
for(const k of['i','l','o'])await p.keyboard.press(k);console.log('  keys',(await st()).v);
s=await st();if(s.aim){const e=await mv(s.aim,[-60,30]);console.log('  deep sweep',e.v,await p.evaluate(()=>document.getElementById('toast')?.textContent))}
await p.evaluate(()=>__t.moveNeedle(0));console.log('  out',(await st()).v)}
await b.close()})()
