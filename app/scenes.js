/* Anatomy data and physiology. Clinical numbers live in content.js. */
const N=a=>V3.norm(a);
const ves=(name,art,a,d,r,o={})=>({name,art,a,d:N(d),r:Array.isArray(r)?r:[r,r],b:o.b||[0,0],t:o.t||[-30,30],comp:art?0:(o.comp??1),v:o.v??(art?55:14),clot:o.clot,target:o.target});
const flat=()=>0;
/* Nerves and the groin ligament are not in the mapped data. They are tubes like the vessels, defined once here: engine.js writes them into the image shader and patient.js draws them in the Cutaway. */
const tube1=(name,a,d,r,o)=>({...ves(name,1,a,d,r,o),rx:r[0],rz:r[1]});
const NERVES={
 ij:[...[1.5,1.9,2.3].map((z,i)=>tube1(['Upper','Middle','Lower'][i]+' nerve root',[3.65,-2,z],[.09,1,-.12],[.13,.13],{b:[-.04,0]})),tube1('Vagus nerve',[-.2,0,2.12],[0,1,0],[.095,.075])],
 subclav:[['Lateral cord',1.07,2.3],['Posterior cord',1.23,2.62],['Medial cord',1.05,2.88]].map(([n,y,z])=>tube1(n,[0,y,z],[.94,.3,0],[.15,.13],{b:[0,.015]})),
 femoral:[tube1('Femoral nerve',[-1.55,0,2.2],[.05,1,0],[.42,.16])],
 radial:[tube1('Median nerve',[1.55,0,.62],[0,1,0],[.21,.118])],
 axillary:[tube1('Median nerve',[-.42,0,1.22],[0,1,0],[.2,.14]),tube1('Ulnar nerve',[.42,0,1.86],[0,1,0],[.17,.13]),tube1('Radial nerve',[-.12,0,2.12],[0,1,0],[.27,.14]),tube1('Musculocutaneous nerve',[-.42,0,2.62],[.02,1,.04],[.17,.1],{b:[.009,0]})],
 piv:[tube1('Median nerve',[-.1,0,2.22],[-.05,1,.145],[.17,.11])],
 knee:[tube1('Tibial nerve',[.05,-1,1.98],[0,1,-.06],[.36,.2],{b:[0,.012]})]};
/* muscles the Cutaway draws, deepest first: name for the learner, mapped parts, how solid (0 to 1; low where the muscle covers the vessels). Their shape comes from ANAT, the same as in the image */
const MUSCLES={ij:[['Scalenes',/^Scalenus/,.7],['Sternocleidomastoid',/^Sternocleidomastoid/,.3]],subclav:[['Pectoralis minor',/^Pectoralis minor/,.4],['Pectoralis major',/pectoralis major/,.25]],femoral:[['Iliopsoas',/^(Iliacus|Psoas major)/,.8],['Adductor longus',/^Adductor longus/,.6],['Sartorius',/^Sartorius/,.5]],knee:[['Gastrocnemius',/gastrocnemius$/,.3],['Semimembranosus',/^Semimembranosus/,.55],['Biceps femoris',/biceps femoris$/,.55,1]]};
/* the right thyroid lobe: its middle and half-sizes */
const THYROID={c:[-1.75,-.6,1.95],r:[.72,2.5,.65]};
/* from the hip point (ASIS) to the pubic tubercle, both read off the mapped bone */
const LIGAMENT=tube1('Inguinal ligament',[0,.655,1.5],[1,-.885,.025],[.35,.09],{t:[-12.9,3.07]});
/* Pressure moves tissue toward the probe by up to c cm, mostly in the first L cm. warp is the size of the natural unevenness of layers. */
const TISSUE={phantom:{warp:0,wl:1,c:.25,L:1.5,thick:.6},ij:{warp:.045,wl:1.3,c:.5,L:1.1},subclav:{warp:.04,wl:1.4,c:.35,L:1.2},femoral:{warp:.055,wl:1.5,c:.6,L:1.3},radial:{warp:.011,wl:.5,c:.09,L:.25,thick:.35},axillary:{warp:.05,wl:1.4,c:.55,L:1.2},piv:{warp:.018,wl:.7,c:.18,L:.45,thick:.55},knee:{warp:.05,wl:1.4,c:.6,L:1.4},aorta:{warp:.035,wl:1.8,c:.45,L:2.2},lung:{warp:.03,wl:1.6,c:.2,L:1.5},ruq:{warp:.03,wl:1.7,c:.2,L:1.5},luq:{warp:.03,wl:1.7,c:.2,L:1.5},pelvis:{warp:.03,wl:1.7,c:.5,L:2.2},heart:{warp:.045,wl:1.7,c:.25,L:1.5}};
/* body.fat adds that many cm of fat under the skin: a thin slice of the scene just below the skin is stretched to hold it. */
const body={fat:0}, fatLayer=k=>k==='radial'?[body.fat,.08,.04]:k==='piv'?[body.fat,.1,.06]:[body.fat,.16,.1];
const squash=(k,press,z)=>{ const t=TISSUE[k],[f,a,h]=fatLayer(k); z+=press*t.c*(1-Math.exp(-z/t.L)); return f<=0||z<a?z:z<a+h+f?a+(z-a)*h/(h+f):z-f; };
const unsquash=(k,press,z)=>{ let lo=0,hi=z+body.fat; for(let i=0;i<24;i++){ const m=(lo+hi)/2; if(squash(k,press,m)<z) lo=m; else hi=m; } return (lo+hi)/2; };
/* Patients for the needle lessons. fat in cm; vein and art scale the vessels; move shifts a vessel; clot fills the target vein. */
function adapt(vessels,p,target){ return vessels.map(v=>{ const m=p.move?.[v.name]||[0,0,0],k=v.art?p.art||1:p.vein||1,j=p.shift||0,hit=target?v.name===target:v.target; return {...v,a:[v.a[0]+m[0]+j,v.a[1]+m[1],v.a[2]+m[2]],r:v.r.map(q=>q*k),v:v.v*(v.art&&p.weak?.45:1),weak:v.art&&p.weak,resp:p.resp,...(p.clot&&hit&&!v.art?{clot:true,comp:.12,v:2}:{})}; }); }
/* Top of the lung in the neck scene, which the mapped data does not hold: below y, to the side of lo, and deeper than z at x, curving away by k. Used by the image, the needle and the Cutaway. */
const APEX={x:1,lo:-1.2,y:3.6,z:3.2,k:.12};
/* How far a point lies inside the lung, in cm, or null where the scene has no such surface. The same surfaces as in the image, breathed out. Scenes with lung among their labels (heart, subclav) are read from ANAT instead. */
const lungIn=(key,p)=>{ if(key==='ij') return Math.min(p[1]-APEX.y,p[0]-APEX.lo,p[2]-APEX.z-APEX.k*(p[0]-APEX.x)**2); const A=typeof ANAT!=='undefined'&&ANAT[key],w=A?.wall; if(!w?.pl||key==='pelvis') return null; const c=[0,1,2].map(i=>(p[i]-A.o[i])/(A.n[i]*A.g)),pl=wallAt(w,w.pl,w.ny,c[0],c[1]),d=p[2]-pl,t=clamp(1-d/.9,0,1); return Math.min(d,p[1]-wallAt(w,w.dome,w.nz,c[0],(Math.max(p[2],pl+1)-A.o[2])/(A.n[2]*A.g))+.35*t*t*(3-2*t)); };
const hasLung=key=>['ij','subclav','heart','lung','ruq','luq'].includes(key);
/* Inferior vena cava and the hepatic vein that joins it, in the heart scene. The image and the Cutaway both draw it from here; its width and its movement come from sim.js. Across it is centred on x, plus dx further down between y[0] and y[1]; top is where it meets the right atrium; it rides rise cm down and drop cm back with a breath in. end is where the Cutaway stops drawing it. hv: start, direction, radius r plus k times the vein's, narrowing by taper per cm. */
const CAVA={x:-1.62,dx:.4,y:[-10,-18],z:9.5,top:-3.3,end:-16,rise:.9,drop:.25,hv:{o:[-1.7,-6.9,9],d:V3.norm([-.45,-.8,-.45]),r:.24,k:.28,taper:.03,len:5}};
/* What stops or endangers a needle at this point. */
const solidAt=(key,p)=>{ if(key==='ij'&&lungIn('ij',p)>0) return 'lung'; const s=structureAt(key,p); if(!s) return null; const k=s[1]; return k===4?/rib/i.test(s[0])?'rib':/clavicle/i.test(s[0])?'clavicle':'bone':k===3?/costal|rib/i.test(s[0])?'rib cartilage':key==='ij'?'trachea':null:k===5?'trachea':k===9?'lung':null; };
const SCENES={
 phantom:{probe:'linear',half:2.4,depth:4,maxD:9,range:[-7.5,8.5,-3,5],pose:{x:-1.2,y:.3,rot:0,tilt:0,rock:0},skin:flat,edges:['Left','Right'],
  vessels:[ves('Soft tube (vein)',0,[-1.2,0,1.8],[0,1,.03],[.5,.44],{target:1}),ves('Firm tube (artery)',1,[.9,0,2.1],[.04,-1,0],.4)]},
 ij:{probe:'linear',half:1.9,depth:4,maxD:7,range:[-3.5,3.2,-4,4],pose:{x:1.7,y:-1.2,rot:16,tilt:0,rock:0},skin:flat,edges:['Medial','Lateral'],
  vessels:[ves('Internal jugular vein',0,[.42,0,1.7],[.02,1,.03],[.76,.48],{target:1,comp:1}),ves('Common carotid artery',1,[-.66,0,2.08],[-.03,-1,-.02],.34,{v:70}),ves('External jugular vein',0,[1.95,0,.33],[-.05,1,0],[.13,.07],{comp:1.1})],
  solid:p=>solidAt('ij',p)},
 subclav:{probe:'linear',half:1.9,depth:4.5,maxD:7,range:[-4,4,-3,2],pose:{x:-.6,y:-.8,rot:0,tilt:0,rock:0},skin:flat,edges:['Lateral','Medial'],ends:['Head','Feet'],
  vessels:[ves('Axillary-subclavian vein',0,[0,-.4,2.1],[.93,.33,-.04],[.5,.43],{b:[0,.04],target:1,comp:.75}),ves('Axillary-subclavian artery',1,[0,.55,2.5],[-.94,-.3,.0],.33,{b:[0,.015],v:75}),ves('Cephalic vein',0,[-1.6,-2.4,1.52],[.85,.53,.065],[.2,.16],{b:[-.03,0],t:[-3.2,3.75],comp:1}),ves('Thoracoacromial branch',1,[-1.4,0,1.52],[.3,-1,0],.07,{v:30,t:[-2,1.35]})],
  solid:p=>solidAt('subclav',p)},
 femoral:{probe:'linear',half:1.9,depth:5,maxD:9,range:[-4,3.5,-4.5,4.5],pose:{x:-.9,y:-.6,rot:-10,tilt:0,rock:0},skin:flat,edges:['Lateral','Medial'],
  vessels:[ves('Common femoral artery',1,[-.45,0,2.2],[-.03,-1,-.03],.43,{b:[0,.03],t:[-9,2.1],v:80}),ves('Common femoral vein',0,[.74,0,2.42],[.0,1,.04],[.6,.5],{b:[0,.03],t:[-2.3,9],comp:1}),
   ves('Superficial femoral artery',1,[-.42,-1.9,2.2],[.08,-1,.1],.33,{t:[-.2,6],v:70}),ves('Deep femoral artery',1,[-.55,-1.9,2.3],[-.32,-1,.36],.26,{t:[-.2,6],v:50}),ves('Femoral vein',0,[.62,-2.1,2.55],[.2,1,-.24],[.42,.36],{t:[-6,.3],comp:1}),ves('Great saphenous vein',0,[.95,-1.2,1.95],[-.26,1,.32],[.24,.18],{t:[-6,.1],comp:1.05})],
  solid:p=>solidAt('femoral',p)},
 radial:{probe:'linear',half:1.25,depth:2,maxD:4,range:[-1.8,1.8,-2.5,5],pose:{x:.75,y:.3,rot:10,tilt:0,rock:0},skin:flat,edges:['Radial','Ulnar'],
  vessels:[ves('Radial artery',1,[0,0,.31],[-.02,-1,-.03],.125,{v:45,target:1}),ves('Vena comitans',0,[-.21,0,.33],[.0,1,.03],[.055,.045],{comp:1.2,v:5}),ves('Vena comitans',0,[.2,0,.36],[.02,1,.03],[.06,.045],{comp:1.2,v:5}),ves('Cephalic vein',0,[-1.37,0,.2],[-.09,1,0],[.135,.095],{t:[-2.3,30],comp:1.2,v:6})],
  solid:p=>solidAt('radial',p)},
 axillary:{probe:'linear',half:1.9,depth:4,maxD:7,range:[-3.2,3,-3,4],pose:{x:1.1,y:-.4,rot:-10,tilt:0,rock:0},skin:flat,edges:['Anterior','Posterior'],
  vessels:[ves('Axillary artery',1,[0,0,1.6],[-.03,-1,.0],.31,{v:70,target:1}),ves('Axillary vein',0,[.74,0,1.3],[-.03,1,.02],[.46,.36],{comp:1}),ves('Basilic vein',0,[1.55,0,.95],[-.1,1,.05],[.2,.15],{comp:1.05})],
  solid:p=>solidAt('axillary',p)},
 piv:{probe:'linear',half:1.6,depth:3,maxD:5,range:[-3.9,4.1,-3.5,4.5],pose:{x:-2.2,y:.2,rot:-6,tilt:0,rock:0},skin:flat,edges:['Radial','Ulnar'],
  vessels:[ves('Cephalic vein',0,[-3.14,0,.66],[.213,.977,.015],[.18,.15],{b:[-.011,.003],target:1,comp:1.1,v:8}),ves('Basilic vein',0,[3.77,0,.3],[.119,.993,-.01],[.11,.11],{b:[-.013,.006],comp:1.1,v:9}),ves('Median antebrachial vein',0,[-.42,0,.58],[.381,.924,.021],[.12,.1],{b:[.059,-.013],t:[-5.2,5.6],comp:1.1,v:6}),
   ves('Radial artery',1,[-4.42,0,1.7],[-.276,-.961,.006],.15,{b:[-.064,.021],t:[-5.6,5.4],v:45}),ves('Radial vein',0,[-3.01,0,2.27],[.35,.932,.089],[.14,.11],{b:[.021,-.018],comp:1.05,v:7}),ves('Ulnar artery',1,[1.31,-1,1.95],[.077,-.969,-.237],.15,{b:[-.039,.026],t:[-6,5.2],v:45}),ves('Ulnar vein',0,[.9,0,1.72],[-.207,.975,.085],[.15,.12],{b:[-.015,-.02],comp:1.05,v:7})],
  solid:p=>solidAt('piv',p)},
 /* back of the right knee, patient face down, seen from behind: x to the outer side, y toward the head. y=0 is 2 cm above the joint and the skin crease is near y=1. The probe starts turned round, so that its marker points to the patient's right, as in the groin. */
 knee:{probe:'linear',half:1.9,depth:5,maxD:8,range:[-3.2,3.2,-6,4.5],pose:{x:.12,y:1,rot:180,tilt:0,rock:0},skin:flat,edges:['Medial','Lateral'],
  vessels:[ves('Popliteal artery',1,[-.02,-1,3.35],[.11,-1,0],.28,{b:[0,.018],t:[-30,4.5],v:60}),ves('Popliteal vein',0,[.19,-1,2.62],[-.04,1,0],[.36,.33],{b:[0,.018],t:[-4.5,30],comp:1,target:1}),
   ves('Small saphenous vein',0,[.62,0,1.2],[.13,1,.186],[.2,.17],{b:[0,.02],t:[-30,1.95],comp:1.05,v:6}),ves('Small saphenous vein',0,[.746,2.856,2.29],[-.59,1.8,1.32],[.2,.17],{b:[-.135,0],t:[-1.155,1.155],comp:1.05,v:6}),
   ves('Tibioperoneal trunk',1,[.45,-5.4,3.68],[.05,-1,.1],.2,{t:[0,30],v:50}),ves('Anterior tibial artery',1,[.45,-5.4,3.72],[.45,-1,.9],.15,{t:[0,2.5],v:45}),ves('Tibioperoneal vein',0,[.36,-5.3,2.96],[.08,1,-.12],[.27,.23],{t:[-30,.2],comp:1}),ves('Anterior tibial vein',0,[.4,-5.3,3.02],[-.5,1,-.95],[.2,.17],{t:[-3,.1],comp:1})],
  solid:p=>solidAt('knee',p)},
 /* outer radius of the normal aorta is 1.0 cm: lumen .91 and a wall of .09 */
 aorta:{probe:'curved',half:.56,rad:5,depth:13,maxD:22,range:[-6,6,-6,6],pose:{x:.2,y:-2,rot:0,tilt:0,rock:0},skin:(x,y)=>skinAt(ANAT.aorta.skin,x,y),edges:['Right','Left'],
  vessels:[ves('Abdominal aorta',1,[.66,0,8.13],[-.035,-.996,-.077],.91,{b:[-.001,.019],t:[-9.5,4.3],v:70}),ves('Inferior vena cava',0,[-1.07,0,8.92],[-.032,.999,.009],[.85,.75],{b:[-.001,.007],t:[-4.7,9.5],comp:.35,v:18}),ves('Superior mesenteric artery',1,[-.65,1,6.27],[-.131,-.965,-.226],.26,{b:[-.037,.07],t:[-4.1,3.3],v:50}),
   ves('Left common iliac artery',1,[1.35,-6,9.27],[.375,-.828,.417],.5,{b:[-.014,.013],t:[-2.5,4.6],v:60}),ves('Right common iliac artery',1,[-.7,-6,8.63],[-.569,-.801,.186],.5,{b:[.017,.027],t:[-2.5,4.6],v:60}),ves('Left common iliac vein',0,[.24,-7,10.59],[-.43,.774,-.464],[.64,.6],{b:[.008,.014],t:[-4.5,3.3],comp:.3}),ves('Right common iliac vein',0,[-1.9,-7,10.01],[.292,.895,-.339],[.62,.58],{b:[-.02,.015],t:[-4.5,3],comp:.3})]},
 lung:{probe:'curved',half:.52,rad:5,depth:10,maxD:20,range:[-7,7,-7,11],pose:{x:2.4,y:8.6,rot:-90,tilt:0,rock:0},skin:(x,y)=>skinAt(ANAT.lung.skin,x,y),edges:['Head','Feet'],vessels:[]},
 ruq:{probe:'curved',half:.56,rad:5,depth:15,maxD:22,range:[-7,7,-10,9],pose:{x:-1.2,y:-1.2,rot:-90,tilt:0,rock:0},skin:(x,y)=>skinAt(ANAT.ruq.skin,x,y),edges:['Head','Feet'],vessels:[]},
 luq:{probe:'curved',half:.56,rad:5,depth:14,maxD:22,range:[-7,7,-10,9],pose:{x:.4,y:-1,rot:-90,tilt:0,rock:0},skin:(x,y)=>skinAt(ANAT.luq.skin,x,y),edges:['Head','Feet'],vessels:[]},
 pelvis:{probe:'curved',half:.56,rad:5,depth:14,maxD:22,range:[-7,7,-3.5,8],pose:{x:0,y:1.2,rot:0,tilt:0,rock:0},skin:(x,y)=>skinAt(ANAT.pelvis.skin,x,y),edges:['Right','Left'],vessels:[]},
 heart:{probe:'phased',half:.72,rad:1.1,depth:16,maxD:22,range:[-9,13.5,-13,8],marker:'right',edges:['',''],vessels:[],
  skin:(x,y)=>skinAt(ANAT.heart.skin,x,y)}};
/* Heart frame, the same as in the shader: HW runs from apex to base, HU to the front, HV to the patient's left. */
const HW=[-.5286,.5478,.6484],HU=[-.4503,.4666,-.7613],HV=[.7196,.6944,0],HC=[5.61,-2.24,7.74];
const hp=(w,u,v)=>V3.add(V3.add(V3.add(HC,HW,w),HU,u),HV,v), sk=SCENES.heart.skin, LVOT=[3.52,.13,7.69];
const lv=(w,u,v)=>N(V3.add(V3.add(V3.mul(HW,w),HU,u),HV,v));
const WIN1=[4.6,1.1],WIN2=[8.7,-6.7];
const VIEWS={
 plax:{name:'Parasternal long axis',short:'Parasternal long',pose:poseOf(...WIN1,hp(1.8,.6,-.2),lv(1,.15,0),sk),depth:17},
 psax:{name:'Parasternal short axis',short:'Parasternal short',pose:poseOf(...WIN1,hp(-1,.2,0),lv(0,0,1),sk),depth:14},
 a4c:{name:'Apical four chamber',short:'Apical 4 chamber',pose:poseOf(...WIN2,hp(3.,.9,-1.2),[.787,.031,.616],sk),depth:19},
 a5c:{name:'Apical five chamber',short:'Apical 5 chamber',pose:poseOf(8.5,-7.3,[2.5,1.4,8.45],[.68,-.42,.78],sk),depth:18},
 sub:{name:'Subcostal four chamber',short:'Subcostal 4 chamber',pose:poseOf(.2,-8.2,hp(1.8,1.,-1.2),lv(-.9,0,.45),sk),depth:20},
 ivc:{name:'Subcostal IVC, long axis',short:'IVC long axis',pose:poseOf(-1.4,-8.7,[-1.62,-6.2,9.5],[0,1,.1],sk),depth:16}};
SCENES.heart.pose={...VIEWS.plax.pose};
/* The FAST exam: which scene each window uses, and the views in it. */
const WINDOWS={heart:'Heart',ruq:'Right flank',luq:'Left flank',pelvis:'Pelvis',lung:'Right chest'};
const FVIEWS={
 sub:{on:'heart',short:'Heart, from below the ribs',pose:VIEWS.sub.pose,depth:20},
 ruqk:{on:'ruq',short:'Right flank, liver and kidney',pose:{x:-2.7,y:-5.6,rot:-80,tilt:0,rock:0},depth:14},
 ruqd:{on:'ruq',short:'Right flank, diaphragm',pose:{x:-1,y:3,rot:-90,tilt:0,rock:0},depth:16},
 luqk:{on:'luq',short:'Left flank, spleen and kidney',pose:{x:2,y:-4.5,rot:-140,tilt:-9,rock:0},depth:13},
 luqd:{on:'luq',short:'Left flank, diaphragm',pose:{x:.6,y:1.4,rot:-105,tilt:0,rock:0},depth:13},
 pelt:{on:'pelvis',short:'Pelvis, across',pose:{x:0,y:-1.6,rot:0,tilt:-6,rock:0},depth:15},
 pell:{on:'pelvis',short:'Pelvis, lengthwise',pose:{x:0,y:-1.5,rot:-90,tilt:0,rock:0},depth:15},
 chest:{on:'lung',short:'Right chest, upper front',pose:{x:2.4,y:8.6,rot:-90,tilt:0,rock:0},depth:10}};

/* Heart patients. ivc is maximum diameter in cm, col is collapse with a sniff, vti in cm, plr is the relative rise in VTI with leg raise. */
const HEARTS={
 normal:{name:'Normal heart',hr:70,ef:.6,r:2.35,th:.9,rv:1,ivc:1.7,col:.62,vti:20,plr:.05,mo:1,vignette:'42-year-old with mild dizziness after standing. BP 118/74, HR 70, SpO2 99%.'},
 dry:{name:'Hypovolaemia',hr:116,ef:.76,r:1.75,th:1.05,rv:.82,ivc:.95,col:.95,vti:12,plr:.28,mo:1,vignette:'54-year-old after 3 days of vomiting and diarrhoea. BP 84/52, HR 116, dry mucous membranes.'},
 lvf:{name:'Severe LV systolic failure',hr:98,ef:.2,r:3.05,th:.8,rv:1.08,ivc:2.6,col:.15,vti:9,plr:.02,mo:.42,la:1.2,vignette:'68-year-old with worsening orthopnoea and ankle oedema. BP 92/60, HR 98, SpO2 91%.'},
 rvf:{name:'Acute right heart strain',hr:112,ef:.66,r:1.95,th:.9,rv:1.42,ivc:2.5,col:.12,vti:11,plr:.02,mo:.9,flat:1,rvfn:.35,vignette:'61-year-old with sudden dyspnoea 10 days after hip surgery. BP 88/56, HR 112, SpO2 88%.'},
 tamp:{name:'Pericardial effusion with tamponade',hr:122,ef:.66,r:1.85,th:1,rv:.8,ivc:2.5,col:.08,vti:10,plr:.08,mo:.95,eff:1.5,vignette:'49-year-old with chest tightness and distended neck veins. BP 80/54, HR 122, muffled heart sounds.'},
 pleff:{name:'Left pleural effusion (PLAX)',hr:84,ef:.6,r:2.35,th:.9,rv:1,ivc:1.7,col:.55,vti:19,plr:.05,mo:1,pleff:1.15,vignette:'66-year-old with gradual breathlessness and dullness at the left base. BP 124/76, HR 84.'}};
/* Lung patients: slide in cm, b is the share of B-line bins filled. */
const LUNGS={
 normal:{name:'Normal aerated lung',slide:1,b:.05,ptx:-99,eff:0,con:0,vignette:'34-year-old with sharp chest-wall pain after lifting. BP 122/76, HR 78, SpO2 99%.'},
 ptx:{name:'Pneumothorax with lung point',slide:1,b:.05,ptx:4.6,eff:0,con:0,vignette:'29-year-old tall smoker with sudden right pleuritic pain. HR 108, SpO2 93%, reduced right breath sounds.'},
 b:{name:'Interstitial syndrome',slide:.9,b:.62,ptx:-99,eff:0,con:0,vignette:'74-year-old with acute breathlessness and bilateral crackles. BP 156/92, HR 102, SpO2 89%.'},
 eff:{name:'Pleural effusion',slide:.8,b:.12,ptx:-99,eff:.8,con:0,vignette:'63-year-old with progressive dyspnoea and stony dullness at the right base. SpO2 94%.'},
 effc:{name:'Complex effusion (plankton)',slide:.8,b:.14,ptx:-99,eff:.95,con:0,plank:1,vignette:'59-year-old with fever, cough and right chest pain for 6 days. Temp 38.6 °C, SpO2 92%.'},
 con:{name:'Consolidation',slide:.5,b:.25,ptx:-99,eff:0,con:1,vignette:'67-year-old with productive cough, rigors and bronchial breathing at the right base. Temp 39.0 °C.'},
 subq:{name:'Subcutaneous emphysema',slide:1,b:.05,ptx:-99,eff:0,con:0,subq:1,vignette:'44-year-old after blunt chest trauma with palpable crepitus over the right chest wall.'},
 apnea:{name:'No ventilation of this lung',slide:0,b:.05,ptx:-99,eff:0,con:0,pulse:1,vignette:'51-year-old immediately after emergency intubation. SpO2 drifting to 91%, check right-sided ventilation.'}};

/* Abdominal aorta patients (r = outer radius in cm). */
const AORTAS={
 normal:{name:'Normal aorta (2.0 cm)',r:1.0,clot:0,gas:.78,vignette:'67-year-old with epigastric discomfort after meals. BP 126/78, HR 74.'},
 ectasia:{name:'Aortic ectasia (2.8 cm)',r:1.4,clot:0,gas:.72,vignette:'72-year-old smoker for routine abdominal aortic screening. BP 138/82, HR 76.'},
 aaa:{name:'Abdominal aortic aneurysm (4.6 cm)',r:2.3,clot:.38,gas:.72,vignette:'76-year-old with aching back pain and a pulsatile midline mass. BP 112/68, HR 92.'},
 large:{name:'Large AAA with thrombus (6.2 cm)',r:3.1,clot:.52,gas:.65,vignette:'79-year-old with sudden severe flank pain and light-headedness. BP 86/54, HR 114.'}};
const AVIEWS={
 trans:{short:'Aorta, transverse (across)',pose:{x:0,y:-2.5,rot:0,tilt:0,rock:0},depth:13},
 long:{short:'Aorta, long axis (lengthwise)',pose:{x:.65,y:-.5,rot:-90,tilt:0,rock:0},depth:13}};
/* The great vessels of one patient. An aneurysm is a bulge in the mapped aorta between the renal arteries and the split: g is [its middle along y, half-length, share of the radius filled by clot], h is how much it adds to the vessel's half-width and half-depth, and how far it moves the centre to the side and down. The back wall stays on the spine, so the bulge grows forward. It lifts the mesenteric artery and pushes the vena cava to the right and flattens it. */
const aortaTubes=a=>SCENES.aorta.vessels.map((v,i)=>{ const e=a.r-1; return e<.01||i>2?v:{...v,g:[-1,2.2,i?0:a.clot],...[{h:[e,e,0,-e]},{h:[0,0,-.64*e,0],r:[v.r[0],v.r[1]*(1-.18*e)]},{h:[0,0,0,-1.72*e]}][i]}; });
/* Bladder volume patients. */
/* The drawn bladder is an ellipsoid that holds ml. It keeps its base behind the pubic bone and its front against the abdominal wall, so it rises out of the pelvis as it fills. c is the centre, r the half-axes, in cm; k scales the shape in shaders.js */
function bladderShape(ml){ const k=Math.cbrt(ml/(4/3*Math.PI*3.4*3.1*2.5)); return {k,c:[0,-3.9+3.1*k,3.6+2.5*k],r:[3.4*k,3.1*k,2.5*k]}; }
/* The uterus for one drawn bladder b. It leans over the back and top of the bladder, and a very full bladder pushes it back against the rectum. WOMB holds the half-width, half-length and half-thickness of the body and of the cervix. Each part is [middle y, middle z, long axis y, long axis z] in the midline. pod is the low space behind it where free fluid collects. engine.js writes WOMB into the image shader, and the Cutaway uses wombDist(). */
const WOMB={body:[2,2.45,1.6],neck:[1.25,1.7,1.1],pod:[2.4,1.9,1.25]};
function wombShape(b){ const [,cy,cz]=b.c,[,ry,rz]=b.r,at=(f,off)=>{ const s=Math.sin(f),c=Math.cos(f),l=Math.hypot(s/ry,c/rz),n=[s/ry/l,c/rz/l]; return [cy+ry*s+n[0]*off,cz+rz*c+n[1]*off,n[1],-n[0]]; };
 const along=s=>{ let f=-.5-.8*Math.max(b.k-1.35,0),q=at(f,1.6); for(let d=0;d<s;){ f+=.01; const p=at(f,1.6); d+=Math.hypot(p[0]-q[0],p[1]-q[1]); q=p; } return f; };
 return {body:at(along(4.85),.3+WOMB.body[2]),neck:at(along(1.7),.3+WOMB.neck[2]),pod:at(along(2.6),.3+2*WOMB.neck[2]+.5)}; }
/* the same tests as in GLSL.scene.pelvis: inside is negative. w comes from wombShape(). */
const ellDist=(p,f,r)=>{ const y=p[1]-f[0],z=p[2]-f[1],q=[p[0],y*f[2]+z*f[3],-y*f[3]+z*f[2]],a=Math.hypot(...q.map((v,i)=>v/r[i])),b=Math.hypot(...q.map((v,i)=>v/r[i]**2)); return a<1e-4?-Math.min(...r):a*(a-1)/b; };
const wombDist=(w,p)=>{ const a=ellDist(p,w.body,WOMB.body),b=ellDist(p,w.neck,WOMB.neck),h=Math.max(.9-Math.abs(a-b),0)/.9; return Math.min(a,b)-h*h*.225; };
/* The probe pose for a pelvic view ('pelt' or 'pell') that puts the middle of this bladder in the image */
function bladderView(view,ml){ const p={...FVIEWS[view].pose},c=bladderShape(ml).c; for(let i=0;i<8;i++){ const b=basisOf(p,SCENES.pelvis.skin),n=view==='pelt'?b.e:b.l; p.y+=V3.dot(V3.sub(c,b.o),n)/n[1]; } return p; }
const BLADDERS={
 low:{name:'Low volume (~90 mL)',ml:90,vignette:'62-year-old post-op patient who has not passed urine for 4 hours. Comfortable, non-tender.'},
 mod:{name:'Moderate volume (~270 mL)',ml:270,vignette:'70-year-old with mild suprapubic fullness after catheter removal 3 hours ago.'},
 full:{name:'Urinary retention (~620 mL)',ml:620,vignette:'78-year-old with painful suprapubic distension and inability to void for 9 hours.'}};
/* DVT two-point compression patients: the groin, and behind the knee. clotAt names the vein that is filled. */
const DVTS={
 normal:{name:'No clot (veins compress fully)',clotAt:null,vignette:'48-year-old with mild calf ache after a long flight. Minimal swelling, Wells score 1.'},
 cfv:{name:'Common femoral vein DVT',clotAt:'Common femoral vein',vignette:'63-year-old with unilateral whole-leg swelling and thigh tenderness 12 days after surgery.'},
 fv:{name:'Distal femoral vein DVT',clotAt:'Femoral vein',vignette:'57-year-old with swollen right calf and medial thigh ache. Groin looks reassuring — check distally.'},
 gsv:{name:'Saphenofemoral junction clot',clotAt:'Great saphenous vein',vignette:'52-year-old with a tender, firm cord along the upper inner thigh near the groin.'},
 pv:{name:'Popliteal vein DVT',clotAt:'Popliteal vein',vignette:'45-year-old with a swollen, tender calf 10 days into a below-knee plaster cast. The thigh looks normal.'}};
/* Integrated RUSH / Shock capstone patients. */
const SHOCKS={
 hypo:{name:'Hypovolaemic shock (bleeding)',hr:122,heart:'dry',lung:'normal',trauma:'liver',vignette:'58-year-old after a fall. BP 76/44, HR 122, cool skin, tender right abdomen.'},
 cardio:{name:'Cardiogenic shock (LV failure)',hr:104,heart:'lvf',lung:'b',trauma:'neg',vignette:'71-year-old with chest tightness and crackles. BP 82/54, HR 104, SpO2 89%.'},
 pe:{name:'Obstructive shock (massive PE)',hr:118,heart:'rvf',lung:'normal',trauma:'neg',vignette:'64-year-old after knee surgery with sudden breathlessness. BP 78/48, HR 118, SpO2 88%.'},
 tamp:{name:'Obstructive shock (tamponade)',hr:128,heart:'tamp',lung:'normal',trauma:'heart',vignette:'52-year-old with muffled heart sounds and raised neck veins. BP 74/52, HR 128.'},
 ptx:{name:'Obstructive shock (tension PTX)',hr:132,heart:'dry',lung:'ptx',trauma:'ptx',vignette:'36-year-old with sudden chest pain after a central line. BP 72/40, HR 132, quiet right chest.'},
 sepsis:{name:'Distributive shock (sepsis)',hr:116,heart:'normal',lung:'con',trauma:'neg',vignette:'69-year-old with fever 39.2 °C and cough. BP 78/42, HR 116, warm peripheries.'}};
const RWINDOWS={heart:'Heart (Pump)',lung:'Lung',ruq:'Right flank',pelvis:'Pelvis'};

/* The heart of a trauma or shock patient, beating at the rate in that patient's story (hr) when the story gives one. */
const patientHeart=(key,hr)=>({...HEARTS[key],hr:hr??HEARTS[key].hr});
/* Trauma patients. ruq, luq and pelvis are how much free fluid shows in each window (0 to 1), chest is blood above the right diaphragm. */
const TRAUMA={
 neg:{name:'No free fluid',hr:82,ruq:0,luq:0,pelvis:0,vignette:'31-year-old belted driver in a low-speed collision. BP 124/76, HR 82, mild abdominal bruising.'},
 liver:{name:'Blood around the liver',hr:116,ruq:.66,luq:0,pelvis:.7,vignette:'43-year-old motorcyclist with right upper abdominal tenderness. BP 92/58, HR 116.'},
 spleen:{name:'Blood around the spleen',hr:120,ruq:.3,luq:.52,pelvis:.8,vignette:'27-year-old cyclist struck on the left flank. BP 88/54, HR 120, left shoulder tip pain.'},
 pelvic:{name:'Blood low in the pelvis only',hr:110,ruq:0,luq:0,pelvis:1.1,vignette:'38-year-old after a fall from height with lower abdominal pain. BP 96/62, HR 110.'},
 heart:{name:'Blood around the heart',hr:128,ruq:0,luq:0,pelvis:0,heart:'tamp',vignette:'26-year-old with a central anterior chest wound. BP 78/50, HR 128, distended neck veins.'},
 chest:{name:'Blood in the right chest',ruq:0,luq:0,pelvis:0,chest:.8,lung:'eff',vignette:'47-year-old with blunt right rib fractures, SpO2 90%, dullness at the right base.'},
 ptx:{name:'Collapsed right lung',ruq:0,luq:0,pelvis:0,lung:'ptx',vignette:'33-year-old after chest trauma with absent right breath sounds and SpO2 89%.'}};
const FLANK={ruq:1,luq:1,pelvis:1};

const bump=(x,a,b)=>x<=a||x>=b?0:Math.sin(Math.PI*(x-a)/(b-a))**2, sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
/* Running physiology. Integrates phases so changing rate never jumps. */
class Phys{ constructor(){this.c=0;this.r=0;this.sn=0;this.val=0;this.flush=0;this.plr=0}
 step(dt,hr,rr,sniff,legs){ this.c=(this.c+dt*hr/60)%1; this.r=(this.r+dt*rr/60)%1; this.sn=Math.max(0,this.sn-dt/1.4); this.val=Math.max(0,this.val-dt/3.5); if(this.flush>0){this.flush+=dt;if(this.flush>5.5)this.flush=0;} this.plr+=clamp((legs?1:0)-this.plr,-dt/6,dt/6); }
 breath(){ const q=.5-.5*Math.cos(this.r*2*Math.PI); return this.sn>0?Math.max(q*.4,Math.sin(this.sn*Math.PI)):q; }
 pulse(){ const c=this.c; return c<.1?0:sm(.1,.2,c)*(1-sm(.24,.62,c))+.16*bump(c,.42,.66); }
 artPulse(periph){ const c=this.c; if(!periph) return .22+this.pulse(); return .04+1.12*bump(c,.09,.33)-.32*bump(c,.32,.48)+.24*bump(c,.46,.70); }
 ecg(c=this.c){ return .12*bump(c,.86,.98)+1*bump(c,.015,.055)-.22*bump(c,.05,.085)-.12*bump(c,0,.02)+.25*bump(c,.24,.44); }
 heart(h){ const rs=60/h.hr,ej=clamp(.413-.0017*h.hr,.18,.32)/rs,s0=.08,s1=s0+ej,c=this.c,ps=clamp((c-s0)/ej,0,1);
  const k=c<s1?sm(0,1,ps):1-sm(s1,s1+.16/rs,c), LS=.17*Math.min(1.1,h.ef/.6),FS=1-Math.sqrt((1-h.ef)/(1-LS)),R=h.r*(1-FS*k);
  const vol=(h.r+h.th)**2-h.r**2,th=Math.sqrt(R*R+vol*(1+.12*k))-R, e0=s1+.09/rs,e1=Math.min(e0+.2/rs,.84),mo=h.mo*Math.max(bump(c,e0,e1)**.6,.8*bump(c,.84,1.02)**.6,c>e0&&c<.98?.28:0);
  const lift=1+(h.plr||0)*this.plr, vpk=h.vti*lift/(ej*rs*.637), q=c>s0&&c<s1?Math.sin(Math.PI*ps):0, br=this.breath(), rvk=(h.rvfn??1)*k;
  const ivcMax=(h.ivc+(this.plr*.25))*.5, ivcR=ivcMax*(1-h.col*(this.sn>0?br:br*.55));
  const fRA=this.flush>0?sm(.05,.65,this.flush)*(1-sm(2.8,5.2,this.flush)):0, fRV=this.flush>0?sm(.45,1.2,this.flush)*(1-sm(3.2,5.4,this.flush)):0;
  const P=new Float32Array(32); P.set([k,R,th,4.1-(h.ef<.3?.5:1.3)*k,h.rv*(1-.16*rvk),(h.flat||0)*(1-.35*k),h.eff||0,mo,c>s0&&c<s1?1:0,mo>.2?Math.min(1,mo*1.1):0,4-(h.rvfn?.8:2.1)*k,Math.max(.05,ivcR),br,mo*70,vpk*q,(h.la||1)*(1+.07*k),h.eff?bump(c,e0-.04,e0+.32):0,h.r,Math.max(.25,ivcMax*1.15*(1-.3*h.col*br)),fRA,fRV,h.pleff||0]);
  this.now={ivcMax:ivcMax*2,vti:h.vti*lift,epss:1}; return P; }
 lung(l){ const b=this.breath(),P=new Float32Array(32); P.set([l.slide*(b-.5)*1.5+(l.pulse?.06*this.pulse():0),l.b,l.ptx<-90?-99:l.ptx+(b-.5)*1.4,l.eff,l.con,b*(l.slide?1:0),0,l.subq||0,l.plank||0]); return P; }
 fast(t,key,opts={}){ const b=key==='pelvis'?0:this.breath(),P=new Float32Array(32); /* the mapped bladder is a man's and fills the space in front of the rectum, so the female pelvis always has a drawn one, here 230 mL */ if(opts.female&&!opts.bladder) opts={...opts,bladder:bladderShape(230)}; this.womb=opts.female?wombShape(opts.bladder):null; P.set([(b-.5)*1.5,.05,-99,key==='ruq'?t.chest||0:0,0,b,0,0,0,t[key]||0,key==='ruq'?1:0,opts.bladder?.k||0,opts.female?1:0,opts.bladder?.c[1]||0,opts.bladder?.c[2]||0,...(this.womb?[...this.womb.body,...this.womb.neck,...this.womb.pod]:[])]); return P; }
 aorta(a){ const P=new Float32Array(32); P.set([0,0,0,this.breath(),a.gas??.75]); return P; }
 vessels(sc,press,big,key,opts={}){ const pu=this.pulse(),ap=this.artPulse(key!=='ij'&&key!=='phantom'),b=this.breath(),val=this.val>0?(.45+.55*sm(0,.12,1-this.val))*sm(0,.32,this.val):0;
  return sc.vessels.map((v,i)=>{ let[rx,rz]=v.r,vel=v.v,ax=v.a[0],ay=v.a[1],az=v.a[2];
   if(!v.art&&opts.headTurn&&key==='ij'&&v.name==='Internal jugular vein'){ ax-=.58; az-=.14; }
   if(v.art){const k=1+(v.weak?.025:key==='aorta'?.045:.07)*pu;rx*=k;rz*=k*(1-(key==='aorta'?0:.12)*press);vel*=ap}
   else { const f=(big?1.22:1)*(1+.22*val)*(1-(v.resp||.12)*b),k=clamp(1-v.comp*sm(.12,.72,press),.04,1); rx*=f*(1+.22*(1-k)); rz*=f*k; vel*=(.75+.5*b)*(1-.45*val)*k; }
   return{...v,a:[ax,ay,unsquash(key,press,az)],i,rx,rz,v:vel,id:60+i}; }); }
}
const nameOf=(id,sm=window.__sim)=>id>=100?ANAT[sm.key]?.names[id-100]?.[0]||'':id>=60?sm.vs[id-60]?.name||'':NAMES[id]||'';
const NAMES={1:'Skin',2:'Fat',3:'Muscle',4:'Fascia',5:'Bone surface',6:'Subcutaneous air',8:'Nerve',9:'Tendon',10:'Pleura and lung',11:'Thyroid',12:'Trachea',13:'Liver',14:'LV wall',15:'Left ventricle',16:'Right ventricle',17:'RV wall',18:'Left atrium',19:'Right atrium',20:'Aortic root',21:'Mitral valve',22:'Tricuspid valve',23:'Aortic valve',24:'Pericardial effusion',25:'Inferior vena cava',26:'Pleural effusion',27:'Consolidated or collapsed lung',28:'Diaphragm',29:'Kidney',30:'Fluid-filled cyst',31:'Stone',32:'Phantom gel',33:'Hepatic vessel',34:'Needle or wire',35:'Lymph node',36:'Papillary muscle',37:'Interventricular septum',38:'Descending aorta',39:'Thrombus',40:'Connective tissue',42:'Bowel or stomach gas',43:'Uterus',44:'Solid mass',45:'Wire target',46:'Clavicle',47:'Inguinal ligament',48:'Femoral head',49:'Fascia iliaca',50:'Humerus',51:'Rib',52:'Sternum',53:'Costal cartilage',54:'Pericardium',55:'Flexor carpi radialis tendon',56:'Pulmonary artery',57:'Pulmonary valve',58:'Free fluid',59:'Cervix'};
