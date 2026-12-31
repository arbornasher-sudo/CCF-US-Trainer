// Check the scan, the tissue buffer and the anatomy overlay against one another.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const BASE=process.env.BASE||'http://localhost:8123';
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(60000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(BASE+'/#ij',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.__t&&__t.sim.frames>4);
    await p.evaluate(()=>{
      const s=__t.sim;
      for(const [key,sc] of Object.entries(SCENES)){
        for(const pressure of [0,.8]) for(const v of s.ph.vessels(sc,pressure,false,key)){
          const t=clamp(1,v.t[0],v.t[1]);
          for(let i=0;i<16;i++){
            const d=vesselDist(v,vesselSurface(v,t,i*Math.PI/8));
            if(!(Math.abs(d)<1e-6)) throw Error(v.name+' surface error '+d);
          }
        }
      }
      Object.assign(s.pose,{x:0,y:0,rot:0});
      __t.refresh();
    });
    await p.waitForFunction(()=>__t.sim.eng.probe(.6,.42).id===60);
    await p.tap('[data-mtab=scanner]');
    await p.tap('#tint'); await p.tap('#freeze');
    await p.waitForFunction(()=>document.querySelector('#ov').getAttribute('aria-label').includes('Internal jugular vein'));
    assert.match(await p.getAttribute('#ov','aria-label'),/Common carotid artery/);
    assert.ok(await p.isDisabled('#depth'));
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
    await p.tap('#quiz');
    assert.equal(await p.getAttribute('#tint','aria-pressed'),'false');
    assert.equal(await p.getAttribute('#ov','aria-label'),'Frozen ultrasound image');
    await p.evaluate(()=>__t.load('lung'));
    await p.waitForFunction(()=>document.querySelector('#wait').hidden&&__t.sim.key==='lung');
    const out=await p.evaluate(()=>{
      const s=__t.sim,eng=s.eng;
      let pleura=false,shadow=false;
      for(let i=1;i<32;i++){
        const u=i/32,[x,y]=s.toPx(u,s.depth*.73),[a,b]=s.toUV(x,y);
        if(Math.hypot(a-u,b-.73)>1e-5) throw Error('Scan conversion mismatch');
        const q=eng.probe(u,.75);
        if(q.reflector===10&&q.id===0) pleura=true;
        if(q.reflector>100&&q.id===0&&/rib/.test(nameOf(q.reflector))) shadow=true;
      }
      return [pleura,shadow,eng.gl.getError()];
    });
    assert.deepEqual(out,[true,true,0]);
    assert.deepEqual(errors,[]);
    console.log('Viewer checks passed');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
