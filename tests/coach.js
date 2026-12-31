// The decisions in app/coach.js, checked without a browser.
const assert=require('node:assert/strict'),vm=require('vm'),fs=require('fs'),path=require('path');
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../app/coach.js'),'utf8'));
const out=c=>tipState({plane:'out',crossing:c,seen:false}), inn=s=>tipState({plane:'in',crossing:null,seen:s});
assert.equal(out(null).state,'off'); assert.equal(out({inSeg:false,past:0}).state,'off');
assert.equal(out({inSeg:true,past:.16}).state,'seen'); assert.equal(out({inSeg:true,past:.17}).state,'shaft');
assert.match(out({inSeg:true,past:2.1}).text,/21 mm deeper/);
// the tip or the shaft can cross the beam beside the image, where it cannot be seen
assert.equal(out({inSeg:true,past:0,tipInBeam:false}).state,'off'); assert.equal(out({inSeg:true,past:1,shaftIn:false}).state,'off');
assert.equal(out({inSeg:true,past:2.1}).short,'Shaft in view. Tip 21 mm deeper');
assert.equal(inn(true).state,'seen'); assert.equal(inn(false).state,'off');
for(const t of[out(null),out({inSeg:true,past:0}),out({inSeg:true,past:1}),inn(true),inn(false)]) assert.doesNotMatch(t.text,/safe/i);

const base={exam:false,step:3,wire:false,confirmed:false,fault:null,inTarget:false,inVessel:false,len:1,press:0,tip:'seen',ahead:true},act=o=>primaryAction({...base,...o});
assert.equal(act({}),'fwd'); assert.equal(act({ahead:false}),null,'the needle has missed the vessel, or something else comes first');
assert.equal(act({tip:'shaft'}),null); assert.equal(act({tip:'off'}),null);
assert.equal(act({step:0,len:0}),null); assert.equal(act({step:1,len:0}),null);
assert.equal(act({step:2,len:0,tip:'off'}),'fwd'); assert.equal(act({step:2,len:0,press:.5}),null);
assert.equal(act({inTarget:true,inVessel:true}),'wire'); assert.equal(act({inVessel:true}),null);
assert.equal(act({wire:true}),'confirm'); assert.equal(act({wire:true,confirmed:true}),null);
for(const k of['lung','art']) assert.equal(act({fault:newFault(k,3,'Carotid artery')}),'out');
for(const k of['post','nerve','hard']) assert.equal(act({fault:newFault(k,3,'bone')}),'back');
assert.equal(act({exam:true}),null); assert.equal(act({exam:true,fault:newFault('lung',3)}),null);

const done=(k,len,inTarget=false)=>faultDone(newFault(k,3,'x'),{len,inTarget});
assert.equal(done('lung',.1),false); assert.equal(done('lung',.04),true); assert.equal(done('art',1),false); assert.equal(done('art',0),true);
assert.equal(done('nerve',2.8),false); assert.equal(done('nerve',2.7),true); assert.equal(done('hard',2.7),true);
assert.equal(done('post',2.5),false); assert.equal(done('post',2.5,true),true); assert.equal(done('post',0),true);
assert.equal(worstFault([newFault('post',2),newFault('lung',3)]).kind,'lung'); assert.equal(worstFault([]),null);
assert.equal(tally({lung:0,art:0,post:0,nerve:0,bone:0}),'');
assert.equal(tally({lung:1,art:2,post:0,nerve:0,bone:0}),'This attempt: pleura punctured once, artery punctured 2 times.');

assert.equal(lessonResult({skips:0}),'done'); assert.equal(lessonResult({skips:1}),'viewed');
const modules=[{id:'a',title:'First'},{id:'b',title:'Second'}],tip=(done,lines=[])=>nextAdvice({modules,done,lines});
assert.equal(tip({}),'Next: First.'); assert.equal(tip({a:1}),'Next: Second.'); assert.equal(tip({b:1}),'Next: First.');
assert.match(tip({a:1,b:1}),/^All lessons finished\./);
assert.match(tip({},[{art:1}]),/artery/i); assert.match(tip({},[{post:1}]),/back wall/i); assert.match(tip({},[{vis:64}]),/tip/i); assert.equal(tip({},[{vis:65}]),'Next: First.');

// one scale for text, control heights and colours
const css=require('fs').readFileSync(__dirname+'/../app/style.css','utf8').replace(/\/\*[\s\S]*?\*\//g,''),end=css.indexOf('}'),rules=css.slice(end);
assert.deepEqual([...rules.matchAll(/font-size:([^;}]+)/g)].map(m=>m[1]).filter(v=>!/^var\(--t-\w+\)$/.test(v)),[],'font sizes use --t-*');
assert.deepEqual([...rules.matchAll(/font:[^;}]*?([\d.]+px)/g)].map(m=>m[0]),[],'font shorthands use --t-*');
assert.deepEqual([...rules.matchAll(/min-height:([\d.]+)px/g)].map(m=>+m[1]).filter(v=>v>=24&&v<=56),[],'control heights use --h-*');
const hex=rules.match(/#[0-9a-f]{3,8}\b(?=[^{]*})/gi)||[]; assert.ok(hex.length<=40,hex.length+' colours outside :root, at most 40');
console.log('coach ok');
