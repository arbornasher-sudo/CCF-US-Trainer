// Serves app/ on a free port, runs every check (3 at a time) and prints PASS or FAIL.
// Usage: node run-all.js [filter]     e.g. node run-all.js lesson
const {spawn}=require('child_process'),fs=require('fs'),server=require('../serve.js');
fs.mkdirSync('out',{recursive:true});
// [script, argument, text that must appear in the output]
const line=['END 7 of 7','"clean":true'];
const jobs=[
  ['coach.js','',['coach ok']],
  ['anatomy.js','',['anatomy ok']],
  ['viewer.js','',['Viewer checks passed']],
  ['lesson.js','basics',['END 9 of 9']],
  ['lesson.js','ij',line],['lesson.js','subclavian',line],['lesson.js','subclavianshort',line],
  ['lesson.js','femoralv',line],['lesson.js','femorala',line],['lesson.js','radial',line],['lesson.js','axillary',line],['lesson.js','piv',line],
  ['lesson.js','heart',['END 7 of 7']],['lesson.js','fluid',['END 8 of 8','tamp ']],['lesson.js','lung',['END 7 of 7','Correct.']],
  ['new-lessons.js','dvt',['END 5 of 5']],['new-lessons.js','bladder',['END 5 of 5']],['new-lessons.js','aorta',['END 5 of 5']],['new-lessons.js','rush',['END 6 of 6']],
  ['fast-lesson.js','',['end step 10','Correct.','done']],
  ['probe-drag.js','ij,heart',['press 0.','menu']],['probe-drag.js','fast',['press 0.','menu']],
  ['needle-drag.js','ij,radial',['menu Forward 2 mm','out ang']],
  ['probe-touch.js','',['hold menu open true']],['needle-touch.js','',['in vein Dark blood']],
  ['keyboard.js','',['keyboard ok']],
  ['frame.js','',['frame ok']],
  ['gown.js','needle',['gown ok']],['gown.js','arm',['gown ok']],['gown.js','torso',['gown ok']],['gown.js','rules',['gown ok']],
  ['progress.js','',['progress ok']],
  ['vitals.js','',['vitals ok']],
  ['needle-safety.js','',['needle safety ok']],
  ['layout.js','',['crossed the pleura','390 0,390']],
  ['animation.js','heart',['reset ']],['animation.js','pick',['picked radial,false']],['animation.js','anim',['anim ok']],['animation.js','calm',['calm ok']],
  ...['ij','fast'].flatMap(m=>['body','tail','turn'].map(k=>['drag-steadiness.js',m+' '+k,['0,-1 '+k+' held still: 0 ']])),
].filter(j=>!process.argv[2]||j.join(' ').includes(process.argv[2]));
let bad=0,i=0;
const run=([s,a,want])=>new Promise(res=>{
  const p=spawn(process.execPath,a?[s,...a.split(' ')]:[s],{env:process.env}); let o='';
  const t=setTimeout(()=>{o+='\nTIMEOUT';p.kill()},300000);
  p.stdout.on('data',d=>o+=d); p.stderr.on('data',d=>o+=d);
  p.on('close',c=>{ clearTimeout(t); const why=c?'exit '+c:/\bERR\b|FAIL|TIMEOUT/.test(o)?'error in output':want.filter(w=>!o.includes(w)).map(w=>`missing "${w}"`).join(', ');
    fs.writeFileSync(`out/${s}-${(a||'all').replace(/\W/g,'_')}.txt`,o); if(why) bad++; console.log(why?'FAIL':'PASS',s,a,why||''); res(); });
});
server.listen(0,'127.0.0.1',async()=>{
  process.env.BASE=`http://localhost:${server.address().port}`;
  await Promise.all([0,1,2].map(async()=>{ while(i<jobs.length) await run(jobs[i++]); }));
  server.close(); console.log(bad?`${bad} failed. Output is in tests/out/.`:'All passed.'); process.exit(bad?1:0);
});
